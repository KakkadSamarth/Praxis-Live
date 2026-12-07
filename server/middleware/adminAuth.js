import crypto from 'node:crypto';

const EPHEMERAL_BOOT_SALT = crypto.randomBytes(32).toString('hex');
const TOKEN_TTL_MS = 12 * 60 * 60 * 1000;
export const ADMIN_COOKIE_NAME = 'admin_token';

function getSigningKey() {
  if (process.env.ADMIN_SESSION_SECRET && process.env.ADMIN_SESSION_SECRET.length >= 16) {
    return process.env.ADMIN_SESSION_SECRET;
  }
  const pin = process.env.ADMIN_PIN || '';
  return crypto
    .createHmac('sha256', EPHEMERAL_BOOT_SALT)
    .update(pin)
    .digest('hex');
}

/**
 * Timing-safe PIN comparison against ADMIN_PIN. Fails closed if ADMIN_PIN is unset.
 */
export function verifyAdminPin(candidatePin) {
  const configured = process.env.ADMIN_PIN;
  if (!configured || typeof candidatePin !== 'string' || candidatePin.length === 0) {
    return false;
  }
  const a = crypto.createHash('sha256').update(candidatePin).digest();
  const b = crypto.createHash('sha256').update(configured).digest();
  return crypto.timingSafeEqual(a, b);
}

/**
 * Creates an HMAC-signed bearer token for the HttpOnly admin cookie.
 */
export function signAdminToken() {
  const exp = Date.now() + TOKEN_TTL_MS;
  const payload = Buffer.from(JSON.stringify({ role: 'admin', exp })).toString('base64url');
  const sig = crypto.createHmac('sha256', getSigningKey()).update(payload).digest('base64url');
  return `${payload}.${sig}`;
}

/**
 * Verifies an HMAC-signed admin token and checks expiration.
 */
export function verifyAdminToken(token) {
  if (typeof token !== 'string' || !token.includes('.')) return false;
  const [payload, sig] = token.split('.');
  if (!payload || !sig) return false;
  const expectedSig = crypto
    .createHmac('sha256', getSigningKey())
    .update(payload)
    .digest('base64url');

  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return false;
  }

  try {
    const parsed = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
    return parsed.role === 'admin' && typeof parsed.exp === 'number' && parsed.exp > Date.now();
  } catch {
    return false;
  }
}

export function parseCookies(cookieHeader) {
  const out = {};
  if (!cookieHeader || typeof cookieHeader !== 'string') return out;
  for (const part of cookieHeader.split(';')) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    const key = part.slice(0, idx).trim();
    const val = part.slice(idx + 1).trim();
    if (key) out[key] = decodeURIComponent(val);
  }
  return out;
}

/**
 * Express middleware protecting /api/admin/* endpoints.
 */
export function requireAdminAuth(req, res, next) {
  const cookies = parseCookies(req.headers.cookie);
  const token = cookies[ADMIN_COOKIE_NAME];
  if (!verifyAdminToken(token)) {
    return res.status(401).json({ error: 'Organiser authentication required.' });
  }
  return next();
}
