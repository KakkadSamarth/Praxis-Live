import {
  ALLOWED_AREA_IDS,
  ALLOWED_HOME_TYPE_IDS,
  ALLOWED_INCOME_BAND_IDS,
  ALLOWED_OCCUPATION_IDS,
  STATES_AND_UTS
} from '../../src/shared/questions.js';

const STATE_SET = new Set(STATES_AND_UTS);
const AREA_SET = new Set(ALLOWED_AREA_IDS);
const OCCUPATION_SET = new Set(ALLOWED_OCCUPATION_IDS);
const INCOME_SET = new Set(ALLOWED_INCOME_BAND_IDS);
const HOME_SET = new Set(ALLOWED_HOME_TYPE_IDS);

const SESSION_CODE_RE = /^[A-Z0-9_-]{3,20}$/;

/**
 * Validates and normalizes an organiser session code (3-20 uppercase alphanumeric, _ or -).
 */
export function validateSessionCode(raw) {
  if (typeof raw !== 'string') {
    return { ok: false, error: 'Session code must be a string.' };
  }
  const code = raw.trim().toUpperCase();
  if (!SESSION_CODE_RE.test(code)) {
    return {
      ok: false,
      error: 'Session code must be 3–20 characters using A-Z, 0-9, - or _.'
    };
  }
  return { ok: true, code };
}

/**
 * Strictly validates an incoming POST /api/answers payload against exact allow-lists.
 * Ignores unexpected extra fields and rejects malformed types.
 */
export function validateAnswerPayload(body) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return { ok: false, error: 'Request body must be a JSON object.' };
  }

  const codeCheck = validateSessionCode(body.sessionCode);
  if (!codeCheck.ok) {
    return { ok: false, error: codeCheck.error };
  }

  if (typeof body.state !== 'string' || !STATE_SET.has(body.state)) {
    return { ok: false, error: 'Invalid state or union territory.' };
  }
  if (typeof body.area !== 'string' || !AREA_SET.has(body.area)) {
    return { ok: false, error: 'Invalid area selection.' };
  }
  if (typeof body.occupation !== 'string' || !OCCUPATION_SET.has(body.occupation)) {
    return { ok: false, error: 'Invalid occupation selection.' };
  }
  if (typeof body.incomeBand !== 'string' || !INCOME_SET.has(body.incomeBand)) {
    return { ok: false, error: 'Invalid income band selection.' };
  }

  const ans = body.answers;
  if (!ans || typeof ans !== 'object' || Array.isArray(ans)) {
    return { ok: false, error: 'Answers object is required.' };
  }
  if (typeof ans.cultivableLand !== 'boolean') {
    return { ok: false, error: 'cultivableLand must be true or false.' };
  }
  if (typeof ans.taxOrGovt !== 'boolean') {
    return { ok: false, error: 'taxOrGovt must be true or false.' };
  }
  if (typeof ans.homeType !== 'string' || !HOME_SET.has(ans.homeType)) {
    return { ok: false, error: 'Invalid home type selection.' };
  }
  if (typeof ans.senior70Plus !== 'boolean') {
    return { ok: false, error: 'senior70Plus must be true or false.' };
  }

  return {
    ok: true,
    data: {
      sessionCode: codeCheck.code,
      state: body.state,
      area: body.area,
      occupation: body.occupation,
      incomeBand: body.incomeBand,
      answers: {
        cultivableLand: ans.cultivableLand,
        taxOrGovt: ans.taxOrGovt,
        homeType: ans.homeType,
        senior70Plus: ans.senior70Plus
      }
    }
  };
}
