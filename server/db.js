import mysql from 'mysql2/promise';
import { SCHEME_IDS } from '../src/shared/schemes.js';
import { buildFeedItem } from './state/pollState.js';

let pool = null;
let schemaReady = false;

/**
 * Returns the singleton mysql2/promise connection pool, creating it on first call.
 */
export function getPool() {
  if (pool) return pool;
  const mysqlUrl = process.env.MYSQL_URL;
  if (!mysqlUrl) {
    throw new Error('MYSQL_URL environment variable is not set');
  }
  pool = mysql.createPool({
    uri: mysqlUrl,
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0,
    connectTimeout: 5000
  });
  return pool;
}

/**
 * Creates required MySQL tables if they do not exist yet.
 */
export async function initSchema() {
  const db = getPool();
  await db.query(`
    CREATE TABLE IF NOT EXISTS sessions (
      code VARCHAR(20) PRIMARY KEY,
      is_active BOOLEAN NOT NULL DEFAULT FALSE,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )
  `);
  await db.query(`
    CREATE TABLE IF NOT EXISTS responses (
      id INT AUTO_INCREMENT PRIMARY KEY,
      session_code VARCHAR(20) NOT NULL,
      state VARCHAR(40) NOT NULL,
      area ENUM('rural','urban') NOT NULL,
      occupation VARCHAR(20) NOT NULL,
      income_band VARCHAR(20) NOT NULL,
      answers JSON NOT NULL,
      matched_schemes JSON NOT NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      INDEX idx_responses_session (session_code),
      CONSTRAINT fk_responses_session
        FOREIGN KEY (session_code) REFERENCES sessions(code)
        ON DELETE CASCADE
    )
  `);
  schemaReady = true;
}

/**
 * Verifies MySQL connectivity and ensures schema is initialized.
 */
export async function checkDbHealth() {
  try {
    const db = getPool();
    await db.query('SELECT 1');
    if (!schemaReady) {
      await initSchema();
    }
    return { ok: true };
  } catch (err) {
    return { ok: false, error: err.message };
  }
}

/**
 * Returns the currently active session, or null if none is active.
 */
export async function getActiveSession() {
  const db = getPool();
  const [rows] = await db.query(
    'SELECT code, is_active, created_at FROM sessions WHERE is_active = TRUE ORDER BY created_at DESC LIMIT 1'
  );
  return rows.length ? rows[0] : null;
}

/**
 * Returns the active session, or falls back to the most recently created session.
 */
export async function getDisplaySession() {
  const active = await getActiveSession();
  if (active) return active;
  const db = getPool();
  const [rows] = await db.query(
    'SELECT code, is_active, created_at FROM sessions ORDER BY created_at DESC LIMIT 1'
  );
  return rows.length ? rows[0] : null;
}

/**
 * Deactivates any previous session and activates (or creates) the specified session code.
 */
export async function startSession(code) {
  const db = getPool();
  const conn = await db.getConnection();
  try {
    await conn.beginTransaction();
    await conn.query('UPDATE sessions SET is_active = FALSE WHERE is_active = TRUE');
    await conn.query(
      'INSERT INTO sessions (code, is_active) VALUES (?, TRUE) ON DUPLICATE KEY UPDATE is_active = TRUE',
      [code]
    );
    await conn.commit();
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
}

/**
 * Stops the currently active session, returning true if one was stopped.
 */
export async function stopActiveSession() {
  const db = getPool();
  const [result] = await db.query('UPDATE sessions SET is_active = FALSE WHERE is_active = TRUE');
  return result.affectedRows > 0;
}

/**
 * Deletes all responses for the specified session code and returns the number of deleted rows.
 */
export async function resetSessionResponses(code) {
  const db = getPool();
  const [exists] = await db.query('SELECT code FROM sessions WHERE code = ? LIMIT 1', [code]);
  if (!exists.length) {
    return null;
  }
  const [result] = await db.query('DELETE FROM responses WHERE session_code = ?', [code]);
  return result.affectedRows;
}

/**
 * Inserts one validated, PII-free response row into MySQL.
 */
export async function insertResponse({
  sessionCode,
  state,
  area,
  occupation,
  incomeBand,
  answers,
  matchedSchemes
}) {
  const db = getPool();
  await db.query(
    `INSERT INTO responses
      (session_code, state, area, occupation, income_band, answers, matched_schemes)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [
      sessionCode,
      state,
      area,
      occupation,
      incomeBand,
      JSON.stringify(answers),
      JSON.stringify(matchedSchemes)
    ]
  );
}

/**
 * Fetches all responses for CSV export (no PII columns exist in schema).
 */
export async function getSessionResponsesForExport(code) {
  const db = getPool();
  const [sessionRows] = await db.query('SELECT code FROM sessions WHERE code = ? LIMIT 1', [code]);
  if (!sessionRows.length) return null;
  const [rows] = await db.query(
    `SELECT id, session_code, state, area, occupation, income_band, answers, matched_schemes, created_at
     FROM responses
     WHERE session_code = ?
     ORDER BY id ASC`,
    [code]
  );
  return rows;
}

/**
 * Rebuilds live poll aggregates from MySQL using GROUP BY queries and recent feed seed.
 */
export async function loadSessionSnapshot(code) {
  const db = getPool();
  const [sessionRows] = await db.query(
    'SELECT code, is_active FROM sessions WHERE code = ? LIMIT 1',
    [code]
  );
  if (!sessionRows.length) return null;

  const session = sessionRows[0];
  const [totalRows] = await db.query(
    'SELECT COUNT(*) AS totalCount, MAX(created_at) AS lastUpdatedAt FROM responses WHERE session_code = ?',
    [code]
  );
  const [areaRows] = await db.query(
    'SELECT area, COUNT(*) AS cnt FROM responses WHERE session_code = ? GROUP BY area',
    [code]
  );
  const [occRows] = await db.query(
    'SELECT occupation, COUNT(*) AS cnt FROM responses WHERE session_code = ? GROUP BY occupation',
    [code]
  );
  const [matchedRows] = await db.query(
    'SELECT matched_schemes FROM responses WHERE session_code = ?',
    [code]
  );
  const [feedRows] = await db.query(
    'SELECT occupation, state, created_at FROM responses WHERE session_code = ? ORDER BY id DESC LIMIT 12',
    [code]
  );

  const areaCounts = { rural: 0, urban: 0 };
  for (const r of areaRows) {
    if (r.area === 'rural' || r.area === 'urban') {
      areaCounts[r.area] = Number(r.cnt);
    }
  }

  const occupationCounts = {};
  for (const r of occRows) {
    occupationCounts[r.occupation] = Number(r.cnt);
  }

  const schemeCounts = Object.fromEntries(SCHEME_IDS.map((id) => [id, 0]));
  for (const row of matchedRows) {
    const parsed =
      typeof row.matched_schemes === 'string'
        ? JSON.parse(row.matched_schemes)
        : row.matched_schemes || [];
    for (const id of parsed) {
      if (Object.hasOwn(schemeCounts, id)) {
        schemeCounts[id] += 1;
      }
    }
  }

  const recentFeed = feedRows.map((row) =>
    buildFeedItem({
      occupation: row.occupation,
      state: row.state,
      createdAt:
        row.created_at instanceof Date ? row.created_at.toISOString() : String(row.created_at)
    })
  );

  return {
    sessionCode: session.code,
    isActive: Boolean(session.is_active),
    totalCount: Number(totalRows[0]?.totalCount) || 0,
    schemeCounts,
    areaCounts,
    occupationCounts,
    recentFeed,
    lastUpdatedAt: totalRows[0]?.lastUpdatedAt
      ? new Date(totalRows[0].lastUpdatedAt).toISOString()
      : null
  };
}

/**
 * Rebuilds in-memory pollState from the active or latest MySQL session on boot.
 */
export async function rebuildPollState(pollState) {
  const displaySession = await getDisplaySession();
  if (!displaySession) {
    pollState.resetState(null, false);
    return null;
  }
  const snapshot = await loadSessionSnapshot(displaySession.code);
  if (snapshot) {
    pollState.hydrate(snapshot);
  }
  return snapshot;
}

/**
 * Closes the MySQL pool cleanly on shutdown.
 */
export async function closePool() {
  if (pool) {
    await pool.end();
    pool = null;
    schemaReady = false;
  }
}
