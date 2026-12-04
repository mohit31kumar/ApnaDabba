import dotenv from 'dotenv';
dotenv.config();

function required(name: string): string {
  const value = process.env[name]?.trim();
  if (!value) throw new Error('Missing required environment variable: ' + name);
  return value;
}
const nodeEnv = process.env.NODE_ENV || 'development';
const port = Number(process.env.PORT || '5000');
if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error('PORT must be a valid TCP port');
const secret = required('JWT_SECRET');
if (nodeEnv === 'production' && Buffer.byteLength(secret, 'utf8') < 32) {
  throw new Error('JWT_SECRET must contain at least 32 UTF-8 bytes in production');
}
const configuredOrigins = process.env.CORS_ORIGIN?.split(',').map(s => s.trim()).filter(Boolean);
if (nodeEnv === 'production' && !configuredOrigins?.length) {
  throw new Error('CORS_ORIGIN is required in production');
}
const origins = configuredOrigins?.length ? configuredOrigins : ['http://localhost:3000', 'http://localhost:5173'];
if (origins.some(origin => {
  try {
    const url = new URL(origin);
    return !['http:', 'https:'].includes(url.protocol) || url.origin !== origin || (nodeEnv === 'production' && url.protocol !== 'https:');
  } catch { return true; }
})) throw new Error('CORS_ORIGIN must contain exact HTTP(S) origins; production requires HTTPS');

const businessTimeZone = process.env.BUSINESS_TIME_ZONE?.trim() || 'Asia/Kolkata';
try { new Intl.DateTimeFormat('en-GB', { timeZone: businessTimeZone }); }
catch { throw new Error('BUSINESS_TIME_ZONE must be a valid IANA timezone'); }

export const env = {
  PORT: port,
  NODE_ENV: nodeEnv,
  JWT_SECRET: secret,
  JWT_ISSUER: process.env.JWT_ISSUER?.trim() || 'apnadabba-api',
  JWT_AUDIENCE: process.env.JWT_AUDIENCE?.trim() || 'apnadabba-clients',
  DATABASE_URL: required('DATABASE_URL'),
  CORS_ORIGINS: origins,
  TRUST_PROXY: nodeEnv === 'production' ? 1 : 0,
  BUSINESS_TIME_ZONE: businessTimeZone,
} as const;
