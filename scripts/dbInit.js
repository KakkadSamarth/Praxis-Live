import fs from 'node:fs';
import * as db from '../server/db.js';

if (typeof process.loadEnvFile === 'function' && fs.existsSync('.env')) {
  process.loadEnvFile('.env');
}

async function main() {
  if (!process.env.MYSQL_URL) {
    console.error(
      'MYSQL_URL is not set. Copy .env.example to .env and set MYSQL_URL before running db:init.'
    );
    process.exitCode = 1;
    return;
  }

  try {
    await db.initSchema();
    const health = await db.checkDbHealth();
    if (!health.ok) {
      throw new Error(health.error || 'Database health check failed.');
    }
    console.log('MySQL schema verified: sessions and responses tables are ready.');
  } finally {
    await db.closePool();
  }
}

main().catch((err) => {
  console.error(`Failed to initialize MySQL schema: ${err.message}`);
  process.exitCode = 1;
});
