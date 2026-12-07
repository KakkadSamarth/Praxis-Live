import { afterEach, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { createApp } from '../server/app.js';
import { PollState, buildFeedItem } from '../server/state/pollState.js';
import { SCHEME_IDS } from '../src/shared/schemes.js';

/**
 * In-memory mock implementing the exact db.js interface for fast integration tests.
 */
function createMockDb() {
  const sessions = new Map([['PRAXIS26', { code: 'PRAXIS26', is_active: true, created_at: new Date() }]]);
  const responses = [];
  let nextId = 1;

  return {
    async checkDbHealth() {
      return { ok: true };
    },
    async getActiveSession() {
      for (const s of sessions.values()) {
        if (s.is_active) return s;
      }
      return null;
    },
    async insertResponse(entry) {
      responses.push({
        id: nextId++,
        session_code: entry.sessionCode,
        state: entry.state,
        area: entry.area,
        occupation: entry.occupation,
        income_band: entry.incomeBand,
        answers: entry.answers,
        matched_schemes: entry.matchedSchemes,
        created_at: new Date()
      });
    },
    async loadSessionSnapshot(code) {
      const s = sessions.get(code);
      if (!s) return null;
      const rows = responses.filter((r) => r.session_code === code);
      const schemeCounts = Object.fromEntries(SCHEME_IDS.map((id) => [id, 0]));
      const areaCounts = { rural: 0, urban: 0 };
      const occupationCounts = {};
      for (const r of rows) {
        areaCounts[r.area] += 1;
        occupationCounts[r.occupation] = (occupationCounts[r.occupation] || 0) + 1;
        for (const id of r.matched_schemes) schemeCounts[id] += 1;
      }
      const recentFeed = [...rows]
        .reverse()
        .slice(0, 12)
        .map((r) =>
          buildFeedItem({
            occupation: r.occupation,
            state: r.state,
            createdAt: r.created_at.toISOString()
          })
        );
      return {
        sessionCode: s.code,
        isActive: s.is_active,
        totalCount: rows.length,
        schemeCounts,
        areaCounts,
        occupationCounts,
        recentFeed,
        lastUpdatedAt: rows.length ? rows[rows.length - 1].created_at.toISOString() : null
      };
    },
    async rebuildPollState(pollState) {
      const active = await this.getActiveSession();
      if (!active) {
        pollState.resetState(null, false);
        return null;
      }
      const snap = await this.loadSessionSnapshot(active.code);
      pollState.hydrate(snap);
      return snap;
    },
    _sessions: sessions,
    _responses: responses
  };
}

let activeServer = null;
afterEach(async () => {
  if (activeServer) {
    activeServer.closeAllConnections?.();
    await new Promise((resolve) => activeServer.close(resolve));
    activeServer = null;
  }
});

describe('Public API integration (mocked DB)', () => {
  it('checks session, submits answers, computes server-side matches, and rebuilds state cleanly', async () => {
    const db = createMockDb();
    const { app, pollState } = createApp({ db, distDir: null });

    await new Promise((resolve) => {
      activeServer = app.listen(0, '127.0.0.1', resolve);
    });
    const { port } = activeServer.address();
    const base = `http://127.0.0.1:${port}`;

    const sessionRes = await fetch(`${base}/api/session/current`);
    assert.equal(sessionRes.status, 200);
    assert.deepEqual(await sessionRes.json(), { active: true, code: 'PRAXIS26' });

    const submitRes = await fetch(`${base}/api/answers`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        sessionCode: 'PRAXIS26',
        state: 'Gujarat',
        area: 'rural',
        occupation: 'farmer',
        incomeBand: 'below_2_5l',
        answers: {
          cultivableLand: true,
          taxOrGovt: false,
          homeType: 'own_pucca_electricity',
          senior70Plus: false
        }
      })
    });
    assert.equal(submitRes.status, 201);
    const submitJson = await submitRes.json();
    assert.equal(submitJson.totalCount, 1);
    assert.deepEqual(submitJson.matchedSchemes, ['pmsgmb', 'pm-kisan']);

    const statsRes = await fetch(`${base}/api/stats`);
    assert.equal(statsRes.status, 200);
    const statsJson = await statsRes.json();
    assert.equal(statsJson.totalCount, 1);
    assert.equal(statsJson.schemeCounts['pm-kisan'], 1);
    assert.equal(statsJson.recentFeed[0].text, 'A farmer from Gujarat just joined');

    // Simulate server restart: fresh PollState rebuilt from DB
    const freshPollState = new PollState();
    await db.rebuildPollState(freshPollState);
    assert.equal(freshPollState.totalCount, 1);
    assert.equal(freshPollState.schemeCounts['pm-kisan'], 1);
    assert.equal(freshPollState.areaCounts.rural, 1);
    assert.equal(pollState.totalCount, 1);
  });

  it('rejects invalid payload with 400 and inactive session with 409', async () => {
    const db = createMockDb();
    const { app } = createApp({ db, distDir: null });

    await new Promise((resolve) => {
      activeServer = app.listen(0, '127.0.0.1', resolve);
    });
    const { port } = activeServer.address();
    const base = `http://127.0.0.1:${port}`;

    const badRes = await fetch(`${base}/api/answers`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ sessionCode: 'PRAXIS26', state: 'Mars' })
    });
    assert.equal(badRes.status, 400);

    db._sessions.get('PRAXIS26').is_active = false;
    const closedRes = await fetch(`${base}/api/answers`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        sessionCode: 'PRAXIS26',
        state: 'Delhi',
        area: 'urban',
        occupation: 'student',
        incomeBand: '2_5_to_5l',
        answers: {
          cultivableLand: false,
          taxOrGovt: false,
          homeType: 'rented_or_none',
          senior70Plus: false
        }
      })
    });
    assert.equal(closedRes.status, 409);
  });
});
