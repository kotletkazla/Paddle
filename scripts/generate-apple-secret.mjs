import fs from 'node:fs';
import path from 'node:path';
import process from 'node:process';
import jwt from 'jsonwebtoken';

const cwd = process.cwd();
const envPath = path.join(cwd, '.env.apple.local');

function parseEnvFile(filePath) {
  if (!fs.existsSync(filePath)) {
    return {};
  }

  const raw = fs.readFileSync(filePath, 'utf8');
  const out = {};

  for (const line of raw.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;

    const eq = trimmed.indexOf('=');
    if (eq === -1) continue;

    const key = trimmed.slice(0, eq).trim();
    const value = trimmed.slice(eq + 1).trim();
    out[key] = value;
  }

  return out;
}

const fileEnv = parseEnvFile(envPath);
const TEAM_ID = process.env.APPLE_TEAM_ID || fileEnv.APPLE_TEAM_ID;
const KEY_ID = process.env.APPLE_KEY_ID || fileEnv.APPLE_KEY_ID;
const CLIENT_ID = process.env.APPLE_CLIENT_ID || fileEnv.APPLE_CLIENT_ID || 'com.padelsocial.app';
const P8_PATH = process.env.APPLE_P8_PATH || fileEnv.APPLE_P8_PATH;

const missing = [];
if (!TEAM_ID) missing.push('APPLE_TEAM_ID');
if (!KEY_ID) missing.push('APPLE_KEY_ID');
if (!CLIENT_ID) missing.push('APPLE_CLIENT_ID');
if (!P8_PATH) missing.push('APPLE_P8_PATH');

if (missing.length) {
  console.error('Missing required values: ' + missing.join(', '));
  console.error('Create .env.apple.local from .env.apple.example and fill it.');
  process.exit(1);
}

const keyPath = path.isAbsolute(P8_PATH) ? P8_PATH : path.join(cwd, P8_PATH);
if (!fs.existsSync(keyPath)) {
  console.error('Apple key file not found at: ' + keyPath);
  process.exit(1);
}

const privateKey = fs.readFileSync(keyPath, 'utf8');
const now = Math.floor(Date.now() / 1000);

const token = jwt.sign(
  {
    iss: TEAM_ID,
    iat: now,
    exp: now + 60 * 60 * 24 * 180,
    aud: 'https://appleid.apple.com',
    sub: CLIENT_ID,
  },
  privateKey,
  {
    algorithm: 'ES256',
    header: { alg: 'ES256', kid: KEY_ID },
  }
);

console.log('APPLE CLIENT SECRET (paste into Supabase Secret Key):');
console.log(token);
