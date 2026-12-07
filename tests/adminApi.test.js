import { afterEach, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { createApp } from '../server/app.js';
import { buildFeedItem } from '../server/state/pollState.js';
import { SCHEME_IDS } from '../src/shared/schemes.js';

function createAdminMockDb() {
  const sessions = new Map();
  let responses = [];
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
    async getDisplaySession() {
      const active = await this.getActiveSession();
      if (active) return active;
      const all = Array.from(sessions.values());
      return all.length ? all[all.length - 1] : null;
    },
    async startSession(code) {
      for (const s of sessions.values()) s.is_active = false;
      sessions.set(code, { code, is_active: true, created_at: new Date() });
    },
    async stopActiveSession() {
      let stopped = false;
      for (const s of sessions.values()) {
        if (s.is_active) {
          s.is_active = false;
          stopped = true;
        }
      }
      return stopped;
    },
    async resetSessionResponses(code) {
      if (!sessions.has(code)) return null;
      const before = responses.length;
      responses = responses.filter((r) => r.session_code !== code);
      return before - responses.length;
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
    async getSessionResponsesForExport(code) {
      if (!sessions.has(code)) return null;
      return responses.filter((r) => r.session_code === code);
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
      const display = await this.getDisplaySession();
      if (!display) {
        pollState.resetState(null, false);
        return null;
      }
      const snap = await this.loadSessionSnapshot(display.code);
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

describe('Admin API & SSE live stream', () => {
  it('enforces PIN auth, manages session lifecycle, streams SSE updates, and exports CSV', async () => {
    process.env.ADMIN_PIN = 'praxis-secret-26';
    const db = createAdminMockDb();
    const { app } = createApp({ db, distDir: null });

    await new Promise((resolve) => {
      activeServer = app.listen(0, '127.0.0.1', resolve);
    });
    const { port } = activeServer.address();
    const base = `http://127.0.0.1:${port}`;

    // Unauthenticated status fails
    const unauth = await fetch(`${base}/api/admin/status`);
    assert.equal(unauth.status, 401);

    // Wrong PIN fails
    const badLogin = await fetch(`${base}/api/admin/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ pin: 'wrong' })
    });
    assert.equal(badLogin.status, 401);

    // Correct PIN sets cookie
    const goodLogin = await fetch(`${base}/api/admin/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ pin: 'praxis-secret-26' })
    });
    assert.equal(goodLogin.status, 200);
    const setCookie = goodLogin.headers.get('set-cookie');
    assert.ok(setCookie && setCookie.includes('admin_token='));
    const cookieHeader = setCookie.split(';')[0];

    // Start session PRAXIS26
    const startRes = await fetch(`${base}/api/admin/session/start`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: cookieHeader },
      body: JSON.stringify({ code: 'praxis26' })
    });
    assert.equal(startRes.status, 200);
    const startJson = await startRes.json();
    assert.equal(startJson.code, 'PRAXIS26');
    assert.equal(startJson.isActive, true);

    // Open SSE stream and verify snapshot + live update on answer submission
    const sseController = new AbortController();
    const sseRes = await fetch(`${base}/api/stream`, { signal: sseController.signal });
    assert.equal(sseRes.status, 200);
    const reader = sseRes.body.getReader();
    const decoder = new TextDecoder();

    const firstChunk = decoder.decode((await reader.read()).value);
    assert.match(firstChunk, /event: snapshot/);

    const postRes = await fetch(`${base}/api/answers`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        sessionCode: 'PRAXIS26',
        state: 'Maharashtra',
        area: 'urban',
        occupation: 'student',
        incomeBand: '2_5_to_5l',
        answers: {
          cultivableLand: false,
          taxOrGovt: false,
          homeType: 'own_pucca_electricity',
          senior70Plus: true
        }
      })
    });
    assert.equal(postRes.status, 201);

    const updateChunk = decoder.decode((await reader.read()).value);
    assert.match(updateChunk, /event: update/);
    assert.match(updateChunk, /A student from Maharashtra just joined/);
    sseController.abort();

    // Export CSV
    const csvRes = await fetch(`${base}/api/admin/export.csv?code=PRAXIS26`, {
      headers: { Cookie: cookieHeader }
    });
    assert.equal(csvRes.status, 200);
    const csvText = await csvRes.text();
    assert.match(csvText, /"PRAXIS26","Maharashtra","urban","student","2_5_to_5l"/);

    // Reset & Stop
    const resetRes = await fetch(`${base}/api/admin/session/reset`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: cookieHeader },
      body: JSON.stringify({ code: 'PRAXIS26' })
    });
    assert.equal(resetRes.status, 200);
    assert.equal((await resetRes.json()).deletedCount, 1);

    const stopRes = await fetch(`${base}/api/admin/session/stop`, {
      method: 'POST',
      headers: { Cookie: cookieHeader }
    });
    assert.equal(stopRes.status, 200);
    assert.equal((await stopRes.json()).isActive, false);
  });
});
