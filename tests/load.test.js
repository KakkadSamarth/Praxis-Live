import { afterEach, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { createApp } from '../server/app.js';
import { buildFeedItem } from '../server/state/pollState.js';
import { runLoadTest } from '../scripts/loadTest.js';
import { SCHEME_IDS } from '../src/shared/schemes.js';

function createLoadMockDb() {
  const sessions = new Map([['TESTLOAD', { code: 'TESTLOAD', is_active: true, created_at: new Date() }]]);
  const responses = [];
  let nextId = 1;

  return {
    async checkDbHealth() {
      return { ok: true };
    },
    async getActiveSession() {
      return sessions.get('TESTLOAD');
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
      const snap = await this.loadSessionSnapshot('TESTLOAD');
      pollState.hydrate(snap);
      return snap;
    }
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

describe('300-phone concurrent burst load test', () => {
  it('handles 300 simultaneous submissions while streaming live SSE updates with 0 failures', async () => {
    const db = createLoadMockDb();
    const { app } = createApp({ db, distDir: null });

    await new Promise((resolve) => {
      activeServer = app.listen(0, '127.0.0.1', resolve);
    });
    const { port } = activeServer.address();
    const baseUrl = `http://127.0.0.1:${port}`;

    const summary = await runLoadTest({ baseUrl, sessionCode: 'TESTLOAD', count: 300 });
    assert.equal(summary.okCount, 300);
    assert.equal(summary.failedCount, 0);
    assert.equal(summary.serverTotalCount, 300);
    assert.equal(summary.sseUpdates, 300);
  });
});
