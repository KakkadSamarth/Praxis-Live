import fs from 'node:fs';
import * as db from './server/db.js';
import { createApp } from './server/app.js';

if (typeof process.loadEnvFile === 'function' && fs.existsSync('.env')) {
  process.loadEnvFile('.env');
}

const PORT = Number(process.env.PORT) || 3000;
const { app, pollState } = createApp({ db });

async function start() {
  try {
    await db.initSchema();
    await db.rebuildPollState(pollState);
    console.log(
      `MySQL connected. Active/display session: ${pollState.sessionCode ?? 'none'} (${pollState.totalCount} responses).`
    );
  } catch (err) {
    console.warn(
      `MySQL unavailable at boot (${err.message}). /api/health will report db: down until MySQL is ready.`
    );
  }

  const heartbeatTimer = setInterval(() => {
    pollState.sendHeartbeat();
  }, 15_000);
  heartbeatTimer.unref();

  const server = app.listen(PORT, () => {
    console.log(`Subsidy360 Live @ Praxis server listening on http://localhost:${PORT}`);
  });

  const shutdown = async () => {
    clearInterval(heartbeatTimer);
    server.close();
    await db.closePool();
    process.exit(0);
  };
  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

start();
