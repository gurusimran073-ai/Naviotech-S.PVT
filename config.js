const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const dataDir = path.resolve(__dirname, 'data');
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

function loadJwtSecret() {
  if (process.env.JWT_SECRET && process.env.JWT_SECRET.trim().length >= 16) {
    return process.env.JWT_SECRET.trim();
  }
  const secretFile = path.join(dataDir, '.jwt-secret');
  if (fs.existsSync(secretFile)) {
    const existing = fs.readFileSync(secretFile, 'utf8').trim();
    if (existing.length >= 32) return existing;
  }
  const generated = crypto.randomBytes(48).toString('hex');
  fs.writeFileSync(secretFile, generated, { mode: 0o600 });
  return generated;
}

module.exports = {
  PORT: Number(process.env.PORT) || 5000,
  JWT_SECRET: loadJwtSecret(),
  JWT_EXPIRES_IN_SECONDS: 60 * 60 * 24 * 7, // 7 days
  DB_PATH: process.env.DB_PATH
    ? path.resolve(__dirname, process.env.DB_PATH)
    : path.join(dataDir, 'taskmanager.db'),
  CLIENT_ORIGIN: process.env.CLIENT_ORIGIN || 'http://localhost:5173',
  CLIENT_DIST: path.resolve(__dirname, '..', 'client', 'dist'),
};

