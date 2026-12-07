import rateLimit from 'express-rate-limit';

/**
 * Rate limiters calibrated for a college hall event (200-400 phones often behind 1-3 shared Wi-Fi NAT IPs).
 * In-memory only — never persists IP addresses.
 */
export function createRateLimiters() {
  const answersLimiter = rateLimit({
    windowMs: 60 * 1000,
    max: 300,
    standardHeaders: true,
    legacyHeaders: false,
    message: { error: 'Too many submissions right now. Please wait a few seconds and retry.' }
  });

  const readLimiter = rateLimit({
    windowMs: 60 * 1000,
    max: 180,
    standardHeaders: true,
    legacyHeaders: false,
    message: { error: 'Too many requests. Please try again shortly.' }
  });

  const streamLimiter = rateLimit({
    windowMs: 60 * 1000,
    max: 20,
    standardHeaders: true,
    legacyHeaders: false,
    message: { error: 'Too many stream connections.' }
  });

  const adminLoginLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 5,
    standardHeaders: true,
    legacyHeaders: false,
    message: { error: 'Too many failed login attempts. Try again in 15 minutes.' }
  });

  const adminActionLimiter = rateLimit({
    windowMs: 60 * 1000,
    max: 30,
    standardHeaders: true,
    legacyHeaders: false,
    message: { error: 'Too many admin requests.' }
  });

  return {
    answersLimiter,
    readLimiter,
    streamLimiter,
    adminLoginLimiter,
    adminActionLimiter
  };
}
