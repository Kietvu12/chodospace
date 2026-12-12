'use strict';

const app = require('./app');
const config = require('./config');
const { pool } = require('./db');

async function main() {
  const conn = await pool.getConnection();
  await conn.ping();
  conn.release();

  app.listen(config.port, config.host, () => {
    console.log(`chōdo loyalty API listening on http://${config.host}:${config.port}`);
  });
}

main().catch((err) => {
  console.error('Failed to start API', err);
  process.exit(1);
});
