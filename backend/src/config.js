'use strict';

require('dotenv').config();

function required(name) {
  const value = process.env[name];
  if (!value) throw new Error(`Missing env ${name}`);
  return value;
}

const config = {
  port: Number(process.env.PORT || 3040),
  host: process.env.HOST || '127.0.0.1',
  jwtSecret: required('JWT_SECRET'),
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  scanCooldownSeconds: Number(process.env.SCAN_COOLDOWN_SECONDS ?? 15),
  db: {
    host: process.env.DB_HOST || '127.0.0.1',
    port: Number(process.env.DB_PORT || 3306),
    user: required('DB_USER'),
    password: process.env.DB_PASSWORD ?? '',
    database: required('DB_NAME'),
    waitForConnections: true,
    connectionLimit: 10,
    namedPlaceholders: true,
    // Local MySQL often uses caching_sha2_password without TLS.
    allowPublicKeyRetrieval: true,
  },
};

module.exports = config;
