import express from 'express';
import { evaluateEligibility, getMatchedSchemeIds } from '../../src/shared/eligibility.js';
import { validateAnswerPayload, validateSessionCode } from '../utils/validate.js';

/**
 * Creates public API routes (/api/health, /session/current, /answers, /stats, /stream).
 */
export function createPublicRouter({ db, pollState, limiters }) {
  const router = express.Router();

  router.get('/health', async (_req, res) => {
    const health = await db.checkDbHealth();
    if (!health.ok) {
      return res.status(503).json({
        ok: false,
        db: 'down',
        activeSession: null
      });
    }
    try {
      const active = await db.getActiveSession();
      return res.json({
        ok: true,
        db: 'up',
        activeSession: active ? active.code : null
      });
    } catch {
      return res.status(503).json({
        ok: false,
        db: 'down',
        activeSession: null
      });
    }
  });

  router.get('/session/current', limiters.readLimiter, async (_req, res) => {
    try {
      const active = await db.getActiveSession();
      if (!active) {
        return res.json({ active: false, code: null });
      }
      return res.json({ active: true, code: active.code });
    } catch {
      return res.status(500).json({ error: 'Unable to check current session.' });
    }
  });

  router.post('/answers', limiters.answersLimiter, async (req, res) => {
    const validation = validateAnswerPayload(req.body);
    if (!validation.ok) {
      return res.status(400).json({ error: validation.error });
    }

    const payload = validation.data;
    try {
      const active = await db.getActiveSession();
      if (!active || active.code !== payload.sessionCode) {
        return res.status(409).json({
          error: active
            ? 'The active session has changed. Please refresh to join the current session.'
            : 'No poll session is currently open.'
        });
      }

      if (pollState.sessionCode !== active.code || !pollState.isActive) {
        await db.rebuildPollState(pollState);
      }

      const results = evaluateEligibility(payload);
      const matchedSchemes = getMatchedSchemeIds(results);
      const createdAt = new Date().toISOString();

      await db.insertResponse({
        ...payload,
        matchedSchemes
      });

      pollState.recordAnswer({
        state: payload.state,
        area: payload.area,
        occupation: payload.occupation,
        matchedSchemes,
        createdAt
      });

      return res.status(201).json({
        ok: true,
        sessionCode: active.code,
        results,
        matchedSchemes,
        totalCount: pollState.totalCount
      });
    } catch {
      return res.status(500).json({ error: 'Failed to save your response. Please retry.' });
    }
  });

  router.get('/stats', limiters.readLimiter, async (req, res) => {
    try {
      if (req.query.session) {
        const codeCheck = validateSessionCode(String(req.query.session));
        if (!codeCheck.ok) {
          return res.status(400).json({ error: codeCheck.error });
        }
        if (pollState.sessionCode === codeCheck.code) {
          return res.json(pollState.getSnapshot());
        }
        const snapshot = await db.loadSessionSnapshot(codeCheck.code);
        if (!snapshot) {
          return res.status(404).json({ error: 'Session not found.' });
        }
        return res.json(snapshot);
      }

      if (!pollState.sessionCode) {
        await db.rebuildPollState(pollState);
      }
      if (!pollState.sessionCode) {
        return res.status(404).json({ error: 'No sessions found yet.' });
      }
      return res.json(pollState.getSnapshot());
    } catch {
      return res.status(500).json({ error: 'Unable to fetch room stats.' });
    }
  });

  router.get('/stream', limiters.streamLimiter, async (req, res) => {
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('Connection', 'keep-alive');
    res.setHeader('X-Accel-Buffering', 'no');

    if (!pollState.sessionCode) {
      try {
        await db.rebuildPollState(pollState);
      } catch {
        // Proceed with empty state; client fallback polling will reconcile once DB is up
      }
    }

    const accepted = pollState.addSseClient(res);
    if (!accepted) {
      return res.status(503).json({ error: 'Maximum projector stream connections reached.' });
    }

    res.flushHeaders?.();
    res.write(`event: snapshot\ndata: ${JSON.stringify(pollState.getSnapshot())}\n\n`);

    req.on('close', () => {
      pollState.removeSseClient(res);
    });
  });

  return router;
}
