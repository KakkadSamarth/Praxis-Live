import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { evaluateEligibility, getMatchedSchemeIds } from '../src/shared/eligibility.js';
import { SCHEMES } from '../src/shared/schemes.js';

function byId(results, id) {
  return results.find((r) => r.schemeId === id);
}

describe('evaluateEligibility', () => {
  it('returns one result per scheme with status, statusLabel, and reason', () => {
    const results = evaluateEligibility({
      area: 'rural',
      incomeBand: 'below_2_5l',
      answers: {
        cultivableLand: true,
        taxOrGovt: false,
        homeType: 'kutcha',
        senior70Plus: false
      }
    });

    assert.equal(results.length, SCHEMES.length);
    for (const r of results) {
      assert.ok(['may_qualify', 'probably_not', 'check_portal'].includes(r.status));
      assert.ok(r.statusLabel.length > 0);
      assert.ok(r.reason.length > 0);
    }
  });

  it('PM-KISAN: may_qualify for landholding non-taxpayer/non-govt family', () => {
    const results = evaluateEligibility({
      area: 'rural',
      incomeBand: 'below_2_5l',
      answers: {
        cultivableLand: true,
        taxOrGovt: false,
        homeType: 'own_pucca_electricity',
        senior70Plus: false
      }
    });
    assert.equal(byId(results, 'pm-kisan').status, 'may_qualify');
  });

  it('PM-KISAN: probably_not if no cultivable land', () => {
    const results = evaluateEligibility({
      area: 'rural',
      incomeBand: 'below_2_5l',
      answers: {
        cultivableLand: false,
        taxOrGovt: false,
        homeType: 'kutcha',
        senior70Plus: false
      }
    });
    assert.equal(byId(results, 'pm-kisan').status, 'probably_not');
  });

  it('PM-KISAN: probably_not if taxOrGovt exclusion applies even with land', () => {
    const results = evaluateEligibility({
      area: 'rural',
      incomeBand: '5_to_8l',
      answers: {
        cultivableLand: true,
        taxOrGovt: true,
        homeType: 'own_pucca_electricity',
        senior70Plus: false
      }
    });
    assert.equal(byId(results, 'pm-kisan').status, 'probably_not');
  });

  it('Ayushman Bharat PM-JAY: may_qualify for any family with 70+ member even if above 8L/taxpayer', () => {
    const results = evaluateEligibility({
      area: 'urban',
      incomeBand: 'above_8l',
      answers: {
        cultivableLand: false,
        taxOrGovt: true,
        homeType: 'own_pucca_electricity',
        senior70Plus: true
      }
    });
    assert.equal(byId(results, 'ab-pmjay').status, 'may_qualify');
  });

  it('Ayushman Bharat PM-JAY: check_portal for lower/unspecified income without 70+ member', () => {
    const results = evaluateEligibility({
      area: 'rural',
      incomeBand: 'below_2_5l',
      answers: {
        cultivableLand: false,
        taxOrGovt: false,
        homeType: 'kutcha',
        senior70Plus: false
      }
    });
    assert.equal(byId(results, 'ab-pmjay').status, 'check_portal');
  });

  it('Ayushman Bharat PM-JAY: probably_not for taxpayer or >8L without 70+ member', () => {
    const results = evaluateEligibility({
      area: 'urban',
      incomeBand: 'above_8l',
      answers: {
        cultivableLand: false,
        taxOrGovt: false,
        homeType: 'own_pucca_electricity',
        senior70Plus: false
      }
    });
    assert.equal(byId(results, 'ab-pmjay').status, 'probably_not');
  });

  it('PM Surya Ghar: may_qualify with own pucca house + electricity; check_portal without electricity; probably_not otherwise', () => {
    const withElec = evaluateEligibility({
      area: 'urban',
      incomeBand: '5_to_8l',
      answers: {
        cultivableLand: false,
        taxOrGovt: false,
        homeType: 'own_pucca_electricity',
        senior70Plus: false
      }
    });
    assert.equal(byId(withElec, 'pmsgmb').status, 'may_qualify');

    const noElec = evaluateEligibility({
      area: 'rural',
      incomeBand: 'below_2_5l',
      answers: {
        cultivableLand: false,
        taxOrGovt: false,
        homeType: 'own_pucca_no_electricity',
        senior70Plus: false
      }
    });
    assert.equal(byId(noElec, 'pmsgmb').status, 'check_portal');

    const rented = evaluateEligibility({
      area: 'urban',
      incomeBand: '2_5_to_5l',
      answers: {
        cultivableLand: false,
        taxOrGovt: false,
        homeType: 'rented_or_none',
        senior70Plus: false
      }
    });
    assert.equal(byId(rented, 'pmsgmb').status, 'probably_not');
  });

  it('PMAY-Gramin: may_qualify only for rural kutcha/houseless without taxOrGovt exclusion', () => {
    const ruralKutcha = evaluateEligibility({
      area: 'rural',
      incomeBand: 'below_2_5l',
      answers: {
        cultivableLand: false,
        taxOrGovt: false,
        homeType: 'kutcha',
        senior70Plus: false
      }
    });
    assert.equal(byId(ruralKutcha, 'pmay-g').status, 'may_qualify');

    const urbanKutcha = evaluateEligibility({
      area: 'urban',
      incomeBand: 'below_2_5l',
      answers: {
        cultivableLand: false,
        taxOrGovt: false,
        homeType: 'kutcha',
        senior70Plus: false
      }
    });
    assert.equal(byId(urbanKutcha, 'pmay-g').status, 'probably_not');

    const ruralPucca = evaluateEligibility({
      area: 'rural',
      incomeBand: 'below_2_5l',
      answers: {
        cultivableLand: false,
        taxOrGovt: false,
        homeType: 'own_pucca_electricity',
        senior70Plus: false
      }
    });
    assert.equal(byId(ruralPucca, 'pmay-g').status, 'probably_not');
  });

  it('getMatchedSchemeIds returns only schemeIds with status may_qualify', () => {
    const results = evaluateEligibility({
      area: 'rural',
      incomeBand: 'below_2_5l',
      answers: {
        cultivableLand: true,
        taxOrGovt: false,
        homeType: 'kutcha',
        senior70Plus: true
      }
    });
    assert.deepEqual(getMatchedSchemeIds(results), ['ab-pmjay', 'pm-kisan', 'pmay-g']);
  });
});
