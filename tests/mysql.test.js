import fs from 'node:fs';
import { after, before, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import * as db from '../server/db.js';
import { createApp } from '../server/app.js';
import { PollState } from '../server/state/pollState.js';

if (typeof process.loadEnvFile === 'function' && fs.existsSync('.env')) {
  process.loadEnvFile('.env');
}

const hasMysqlUrl = Boolean(process.env.MYSQL_URL);
if (!hasMysqlUrl) {
  console.log(
    '[test:mysql] Skipping real MySQL integration tests: MYSQL_URL is not set. Set MYSQL_URL in .env or environment to run.'
  );
}

describe(
  'Real MySQL integration (runs when MYSQL_URL is set)',
  { skip: hasMysqlUrl ? false : 'MYSQL_URL is not set' },
  () => {
    const testSessionCode = `MYSQLTEST_${Date.now().toString(36).toUpperCase().slice(-8)}`;
    let activeServer = null;
    let previousActiveCode = null;
    let previousAdminPin;

    before(async () => {
      previousAdminPin = process.env.ADMIN_PIN;
      if (!process.env.ADMIN_PIN) {
        process.env.ADMIN_PIN = 'mysql-test-pin-26';
      }
      await db.initSchema();
      const prev = await db.getActiveSession();
      previousActiveCode = prev ? prev.code : null;
    });

    after(async () => {
      if (activeServer) {
        activeServer.closeAllConnections?.();
        await new Promise((resolve) => activeServer.close(resolve));
        activeServer = null;
      }
      try {
        const pool = db.getPool();
        await pool.query('DELETE FROM sessions WHERE code = ?', [testSessionCode]);
        if (previousActiveCode) {
          await db.startSession(previousActiveCode);
        }
      } finally {
        if (previousAdminPin === undefined) {
          delete process.env.ADMIN_PIN;
        } else {
          process.env.ADMIN_PIN = previousAdminPin;
        }
        await db.closePool();
      }
    });

    it('runs initSchema idempotently and verifies full API round-trip against MySQL', async () => {
      // Safe to run twice
      await db.initSchema();
      await db.initSchema();

      const { app } = createApp({ db, distDir: null });
      await new Promise((resolve) => {
        activeServer = app.listen(0, '127.0.0.1', resolve);
      });
      const { port } = activeServer.address();
      const base = `http://127.0.0.1:${port}`;

      const healthRes = await fetch(`${base}/api/health`);
      assert.equal(healthRes.status, 200);
      const healthJson = await healthRes.json();
      assert.equal(healthJson.ok, true);
      assert.equal(healthJson.db, 'up');

      const loginRes = await fetch(`${base}/api/admin/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ pin: process.env.ADMIN_PIN })
      });
      assert.equal(loginRes.status, 200);
      const cookieHeader = loginRes.headers.get('set-cookie').split(';')[0];

      const startRes = await fetch(`${base}/api/admin/session/start`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Cookie: cookieHeader },
        body: JSON.stringify({ code: testSessionCode })
      });
      assert.equal(startRes.status, 200);

      const currentRes = await fetch(`${base}/api/session/current`);
      assert.equal(currentRes.status, 200);
      assert.deepEqual(await currentRes.json(), { active: true, code: testSessionCode });

      const answerRes = await fetch(`${base}/api/answers`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sessionCode: testSessionCode,
          state: 'Himachal Pradesh',
          area: 'rural',
          occupation: 'farmer',
          incomeBand: 'below_2_5l',
          answers: {
            cultivableLand: true,
            taxOrGovt: false,
            homeType: 'kutcha',
            senior70Plus: true
          }
        })
      });
      assert.equal(answerRes.status, 201);
      const answerJson = await answerRes.json();
      assert.equal(answerJson.totalCount, 1);
      assert.deepEqual(answerJson.matchedSchemes, ['ab-pmjay', 'pm-kisan', 'pmay-g']);

      const statsRes = await fetch(`${base}/api/stats?session=${encodeURIComponent(testSessionCode)}`);
      assert.equal(statsRes.status, 200);
      const statsJson = await statsRes.json();
      assert.equal(statsJson.totalCount, 1);
      assert.equal(statsJson.schemeCounts['pmay-g'], 1);

      const rebuilt = new PollState();
      await db.rebuildPollState(rebuilt);
      assert.equal(rebuilt.sessionCode, testSessionCode);
      assert.equal(rebuilt.totalCount, 1);

      const csvRes = await fetch(
        `${base}/api/admin/export.csv?code=${encodeURIComponent(testSessionCode)}`,
        { headers: { Cookie: cookieHeader } }
      );
      assert.equal(csvRes.status, 200);
      const csvText = await csvRes.text();
      assert.match(csvText, new RegExp(`"${testSessionCode}","Himachal Pradesh","rural","farmer"`));

      const resetRes = await fetch(`${base}/api/admin/session/reset`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Cookie: cookieHeader },
        body: JSON.stringify({ code: testSessionCode })
      });
      assert.equal(resetRes.status, 200);
      assert.equal((await resetRes.json()).deletedCount, 1);

      const stopRes = await fetch(`${base}/api/admin/session/stop`, {
        method: 'POST',
        headers: { Cookie: cookieHeader }
      });
      assert.equal(stopRes.status, 200);
    });
  }
);
