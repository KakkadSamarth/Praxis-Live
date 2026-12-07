/**
 * Standalone load-test script simulating 300 concurrent phones posting answers
 * against any running instance while an SSE projector stream listens.
 *
 * Usage: node scripts/loadTest.js http://127.0.0.1:3000 PRAXIS26 300
 */
import {
  ALLOWED_AREA_IDS,
  ALLOWED_HOME_TYPE_IDS,
  ALLOWED_INCOME_BAND_IDS,
  ALLOWED_OCCUPATION_IDS,
  STATES_AND_UTS
} from '../src/shared/questions.js';

function pick(arr, idx) {
  return arr[idx % arr.length];
}

export async function runLoadTest({ baseUrl, sessionCode, count = 300, concurrency = 60 }) {
  const sseController = new AbortController();
  let sseUpdates = 0;

  const ssePromise = fetch(`${baseUrl}/api/stream`, { signal: sseController.signal })
    .then(async (res) => {
      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        const text = decoder.decode(value);
        const matches = text.match(/event: update/g);
        if (matches) sseUpdates += matches.length;
      }
    })
    .catch(() => {});

  // Give SSE a brief moment to establish
  await new Promise((r) => setTimeout(r, 100));

  const startedAt = performance.now();
  const statuses = new Array(count);
  let nextIdx = 0;

  async function worker() {
    while (nextIdx < count) {
      const i = nextIdx++;
      const res = await fetch(`${baseUrl}/api/answers`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sessionCode,
          state: pick(STATES_AND_UTS, i),
          area: pick(ALLOWED_AREA_IDS, i),
          occupation: pick(ALLOWED_OCCUPATION_IDS, i),
          incomeBand: pick(ALLOWED_INCOME_BAND_IDS, i),
          answers: {
            cultivableLand: i % 2 === 0,
            taxOrGovt: i % 5 === 0,
            homeType: pick(ALLOWED_HOME_TYPE_IDS, i),
            senior70Plus: i % 4 === 0
          }
        })
      });
      statuses[i] = res.status;
    }
  }

  await Promise.all(
    Array.from({ length: Math.min(concurrency, count) }, () => worker())
  );
  const elapsedMs = Math.round(performance.now() - startedAt);
  await new Promise((r) => setTimeout(r, 150));
  sseController.abort();
  await ssePromise;

  const statsRes = await fetch(`${baseUrl}/api/stats?session=${encodeURIComponent(sessionCode)}`);
  const stats = await statsRes.json();

  const okCount = statuses.filter((s) => s === 201).length;
  const failedCount = statuses.length - okCount;

  return {
    count,
    okCount,
    failedCount,
    elapsedMs,
    sseUpdates,
    serverTotalCount: stats.totalCount
  };
}

if (import.meta.url === `file:///${process.argv[1].replace(/\\/g, '/')}`) {
  const baseUrl = process.argv[2] || 'http://127.0.0.1:3000';
  const sessionCode = process.argv[3] || 'PRAXIS26';
  const count = Number(process.argv[4]) || 300;
  const result = await runLoadTest({ baseUrl, sessionCode, count });
  console.log(JSON.stringify(result, null, 2));
  if (result.failedCount > 0 || result.serverTotalCount < result.okCount) {
    process.exit(1);
  }
}
