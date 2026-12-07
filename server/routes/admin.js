import express from 'express';
import {
  ADMIN_COOKIE_NAME,
  requireAdminAuth,
  signAdminToken,
  verifyAdminPin
} from '../middleware/adminAuth.js';
import { rowsToCsv } from '../utils/csv.js';
import { validateSessionCode } from '../utils/validate.js';

function setAdminCookie(res, token) {
  const isProd = process.env.NODE_ENV === 'production';
  const parts = [
    `${ADMIN_COOKIE_NAME}=${encodeURIComponent(token)}`,
    'HttpOnly',
    'SameSite=Strict',
    'Path=/api/admin',
    `Max-Age=${12 * 60 * 60}`
  ];
  if (isProd) parts.push('Secure');
  res.setHeader('Set-Cookie', parts.join('; '));
}

function clearAdminCookie(res) {
  res.setHeader(
    'Set-Cookie',
    `${ADMIN_COOKIE_NAME}=; HttpOnly; SameSite=Strict; Path=/api/admin; Max-Age=0`
  );
}

/**
 * Creates organiser-only admin API routes.
 */
export function createAdminRouter({ db, pollState, limiters }) {
  const router = express.Router();

  router.post('/login', limiters.adminLoginLimiter, (req, res) => {
    const pin = req.body?.pin;
    if (!verifyAdminPin(pin)) {
      return res.status(401).json({ error: 'Invalid organiser PIN.' });
    }
    setAdminCookie(res, signAdminToken());
    return res.json({ ok: true });
  });

  router.post('/logout', (_req, res) => {
    clearAdminCookie(res);
    return res.json({ ok: true });
  });

  router.get('/status', requireAdminAuth, limiters.adminActionLimiter, async (_req, res) => {
    try {
      await db.rebuildPollState(pollState);
      return res.json({
        ok: true,
        sessionCode: pollState.sessionCode,
        isActive: pollState.isActive,
        totalCount: pollState.totalCount
      });
    } catch {
      return res.status(500).json({ error: 'Unable to load session status.' });
    }
  });

  router.post('/session/start', requireAdminAuth, limiters.adminActionLimiter, async (req, res) => {
    const codeCheck = validateSessionCode(req.body?.code);
    if (!codeCheck.ok) {
      return res.status(400).json({ error: codeCheck.error });
    }
    try {
      await db.startSession(codeCheck.code);
      await db.rebuildPollState(pollState);
      pollState.broadcastSnapshot();
      return res.json({
        ok: true,
        code: pollState.sessionCode,
        isActive: pollState.isActive,
        totalCount: pollState.totalCount
      });
    } catch {
      return res.status(500).json({ error: 'Failed to start session.' });
    }
  });

  router.post('/session/stop', requireAdminAuth, limiters.adminActionLimiter, async (_req, res) => {
    try {
      const stopped = await db.stopActiveSession();
      if (!stopped) {
        return res.status(404).json({ error: 'No active session to stop.' });
      }
      await db.rebuildPollState(pollState);
      pollState.broadcastSnapshot();
      return res.json({
        ok: true,
        code: pollState.sessionCode,
        isActive: false,
        totalCount: pollState.totalCount
      });
    } catch {
      return res.status(500).json({ error: 'Failed to stop session.' });
    }
  });

  router.post('/session/reset', requireAdminAuth, limiters.adminActionLimiter, async (req, res) => {
    let targetCode = pollState.sessionCode;
    if (req.body?.code) {
      const codeCheck = validateSessionCode(req.body.code);
      if (!codeCheck.ok) {
        return res.status(400).json({ error: codeCheck.error });
      }
      targetCode = codeCheck.code;
    }

    if (!targetCode) {
      return res.status(404).json({ error: 'No session available to reset.' });
    }

    try {
      const deletedCount = await db.resetSessionResponses(targetCode);
      if (deletedCount === null) {
        return res.status(404).json({ error: 'Session not found.' });
      }
      await db.rebuildPollState(pollState);
      pollState.broadcastSnapshot();
      return res.json({
        ok: true,
        code: targetCode,
        deletedCount,
        totalCount: pollState.totalCount
      });
    } catch {
      return res.status(500).json({ error: 'Failed to reset session data.' });
    }
  });

  router.get('/export.csv', requireAdminAuth, limiters.adminActionLimiter, async (req, res) => {
    let targetCode = pollState.sessionCode;
    if (req.query.code) {
      const codeCheck = validateSessionCode(String(req.query.code));
      if (!codeCheck.ok) {
        return res.status(400).json({ error: codeCheck.error });
      }
      targetCode = codeCheck.code;
    }

    if (!targetCode) {
      const display = await db.getDisplaySession();
      targetCode = display?.code || null;
    }

    if (!targetCode) {
      return res.status(404).json({ error: 'No session available to export.' });
    }

    try {
      const rows = await db.getSessionResponsesForExport(targetCode);
      if (rows === null) {
        return res.status(404).json({ error: 'Session not found.' });
      }
      const csv = rowsToCsv(rows);
      res.setHeader('Content-Type', 'text/csv; charset=utf-8');
      res.setHeader('Content-Disposition', `attachment; filename="subsidy360-${targetCode}.csv"`);
      return res.send(csv);
    } catch {
      return res.status(500).json({ error: 'Failed to generate CSV export.' });
    }
  });

  return router;
}
