import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { validateAnswerPayload, validateSessionCode } from '../server/utils/validate.js';
import { escapeCsvCell, rowsToCsv } from '../server/utils/csv.js';
import { STATES_AND_UTS } from '../src/shared/questions.js';

const validPayload = {
  sessionCode: 'praxis26',
  state: 'Gujarat',
  area: 'rural',
  occupation: 'farmer',
  incomeBand: 'below_2_5l',
  answers: {
    cultivableLand: true,
    taxOrGovt: false,
    homeType: 'kutcha',
    senior70Plus: false
  }
};

describe('validateSessionCode & validateAnswerPayload', () => {
  it('contains all 36 Indian States and UTs', () => {
    assert.equal(STATES_AND_UTS.length, 36);
  });

  it('normalizes valid session codes to uppercase', () => {
    const res = validateSessionCode('  praxis_26 ');
    assert.equal(res.ok, true);
    assert.equal(res.code, 'PRAXIS_26');
  });

  it('rejects malformed session codes', () => {
    assert.equal(validateSessionCode('ab').ok, false);
    assert.equal(validateSessionCode('bad code!').ok, false);
    assert.equal(validateSessionCode(123).ok, false);
  });

  it('accepts valid answer payload and strips unexpected keys', () => {
    const res = validateAnswerPayload({
      ...validPayload,
      name: 'ShouldBeIgnored',
      matchedSchemes: ['pmsgmb', 'pm-kisan']
    });
    assert.equal(res.ok, true);
    assert.equal(res.data.sessionCode, 'PRAXIS26');
    assert.equal(Object.hasOwn(res.data, 'name'), false);
    assert.equal(Object.hasOwn(res.data, 'matchedSchemes'), false);
  });

  it('rejects unknown state, area, occupation, incomeBand, and non-boolean answers', () => {
    assert.equal(validateAnswerPayload({ ...validPayload, state: 'Atlantis' }).ok, false);
    assert.equal(validateAnswerPayload({ ...validPayload, area: 'metro' }).ok, false);
    assert.equal(validateAnswerPayload({ ...validPayload, occupation: 'astronaut' }).ok, false);
    assert.equal(validateAnswerPayload({ ...validPayload, incomeBand: 'rich' }).ok, false);
    assert.equal(
      validateAnswerPayload({
        ...validPayload,
        answers: { ...validPayload.answers, cultivableLand: 'yes' }
      }).ok,
      false
    );
  });
});

describe('CSV escaping', () => {
  it('neutralizes formula injection prefixes', () => {
    assert.equal(escapeCsvCell('=CMD()'), `"'=CMD()"`);
    assert.equal(escapeCsvCell('+1+1'), `"'+1+1"`);
    assert.equal(escapeCsvCell('-1'), `"'-1"`);
    assert.equal(escapeCsvCell('@SUM(A1)'), `"'@SUM(A1)"`);
  });

  it('serializes rows without PII columns', () => {
    const csv = rowsToCsv([
      {
        id: 1,
        session_code: 'PRAXIS26',
        state: 'Bihar',
        area: 'rural',
        occupation: 'student',
        income_band: 'below_2_5l',
        answers: {
          cultivableLand: false,
          taxOrGovt: false,
          homeType: 'rented_or_none',
          senior70Plus: true
        },
        matched_schemes: ['ab-pmjay', 'pmay-g'],
        created_at: new Date('2026-12-07T10:00:00.000Z')
      }
    ]);
    assert.match(csv, /^id,session_code,state,area,occupation,income_band/);
    assert.match(csv, /"PRAXIS26","Bihar","rural","student","below_2_5l"/);
    assert.match(csv, /"ab-pmjay\|pmay-g"/);
  });
});
