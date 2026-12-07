import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateSuryaGharSubsidy,
  evaluateEligibility,
  getMatchedSchemeIds,
  getPmaygAssistance
} from '../src/shared/eligibility.js';
import { CHECKED_ON_DATE, SCHEMES, SCHEMES_BY_ID } from '../src/shared/schemes.js';

function byId(results, id) {
  return results.find((r) => r.schemeId === id);
}

describe('SCHEMES data integrity & provenance', () => {
  it('stores sourceUrl, sourceType, checkedOn, and verified on every fact', () => {
    for (const scheme of SCHEMES) {
      assert.ok(scheme.sourceUrl.startsWith('https://'));
      assert.equal(scheme.checkedOn, CHECKED_ON_DATE);
      assert.ok(Array.isArray(scheme.facts) && scheme.facts.length > 0);
      for (const fact of scheme.facts) {
        assert.ok(fact.sourceUrl.startsWith('https://'), `${scheme.id}.${fact.key} sourceUrl`);
        assert.ok(['official', 'secondary'].includes(fact.sourceType));
        assert.equal(fact.checkedOn, CHECKED_ON_DATE);
        assert.equal(typeof fact.verified, 'boolean');
        if (fact.verified) {
          assert.equal(fact.sourceType, 'official');
        }
      }
    }
    assert.equal(SCHEMES_BY_ID['ab-pmjay'].amountType, 'cover');
  });
});

describe('PM Surya Ghar subsidy calculation', () => {
  it('calculates exact subsidy for 1 kW, 2 kW, 2.5 kW, 3 kW, and 5 kW (capped at ₹78,000)', () => {
    assert.equal(calculateSuryaGharSubsidy(0), 0);
    assert.equal(calculateSuryaGharSubsidy(1), 30000);
    assert.equal(calculateSuryaGharSubsidy(2), 60000);
    assert.equal(calculateSuryaGharSubsidy(2.5), 69000);
    assert.equal(calculateSuryaGharSubsidy(3), 78000);
    assert.equal(calculateSuryaGharSubsidy(5), 78000);
  });
});

describe('evaluateEligibility', () => {
  it('returns one result per scheme with status, statusLabel, and reason', () => {
    const results = evaluateEligibility({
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
    });

    assert.equal(results.length, SCHEMES.length);
    for (const r of results) {
      assert.ok(['may_qualify', 'probably_not', 'check_portal'].includes(r.status));
      assert.ok(r.statusLabel.length > 0);
      assert.ok(r.reason.length > 0);
    }
  });

  it('PM Surya Ghar: may_qualify with own house + electricity; probably_not without house or electricity; check_portal for kutcha', () => {
    const withElec = evaluateEligibility({
      state: 'Maharashtra',
      area: 'urban',
      occupation: 'salaried',
      incomeBand: '5_to_8l',
      answers: {
        cultivableLand: false,
        taxOrGovt: false,
        homeType: 'own_pucca_electricity',
        senior70Plus: false
      }
    });
    assert.equal(byId(withElec, 'pmsgmb').status, 'may_qualify');
    assert.equal(byId(withElec, 'pmsgmb').amountInr, 78000);

    const noElec = evaluateEligibility({
      state: 'Bihar',
      area: 'rural',
      occupation: 'farmer',
      incomeBand: 'below_2_5l',
      answers: {
        cultivableLand: false,
        taxOrGovt: false,
        homeType: 'own_pucca_no_electricity',
        senior70Plus: false
      }
    });
    assert.equal(byId(noElec, 'pmsgmb').status, 'probably_not');

    const rented = evaluateEligibility({
      state: 'Delhi',
      area: 'urban',
      occupation: 'student',
      incomeBand: '2_5_to_5l',
      answers: {
        cultivableLand: false,
        taxOrGovt: false,
        homeType: 'rented_or_none',
        senior70Plus: false
      }
    });
    assert.equal(byId(rented, 'pmsgmb').status, 'probably_not');

    const kutcha = evaluateEligibility({
      state: 'Odisha',
      area: 'rural',
      occupation: 'worker',
      incomeBand: 'below_2_5l',
      answers: {
        cultivableLand: false,
        taxOrGovt: false,
        homeType: 'kutcha',
        senior70Plus: false
      }
    });
    assert.equal(byId(kutcha, 'pmsgmb').status, 'check_portal');
  });

  it('Ayushman Bharat PM-JAY: may_qualify for age 70+ (Vay Vandana) regardless of income or taxOrGovt', () => {
    const results = evaluateEligibility({
      state: 'Delhi',
      area: 'urban',
      occupation: 'salaried',
      incomeBand: 'above_8l',
      answers: {
        cultivableLand: false,
        taxOrGovt: true,
        homeType: 'own_pucca_electricity',
        senior70Plus: true
      }
    });
    const ab = byId(results, 'ab-pmjay');
    assert.equal(ab.status, 'may_qualify');
    assert.match(ab.reason, /Vay Vandana card/);
  });

  it('Ayushman Bharat PM-JAY: may_qualify for low-income + vulnerable occupation (worker)', () => {
    const results = evaluateEligibility({
      state: 'Uttar Pradesh',
      area: 'rural',
      occupation: 'worker',
      incomeBand: 'below_2_5l',
      answers: {
        cultivableLand: false,
        taxOrGovt: false,
        homeType: 'kutcha',
        senior70Plus: false
      }
    });
    assert.equal(byId(results, 'ab-pmjay').status, 'may_qualify');
  });

  it('Ayushman Bharat PM-JAY: never returns probably_not even for high income/taxOrGovt without 70+', () => {
    const highIncome = evaluateEligibility({
      state: 'Karnataka',
      area: 'urban',
      occupation: 'business',
      incomeBand: 'above_8l',
      answers: {
        cultivableLand: false,
        taxOrGovt: true,
        homeType: 'own_pucca_electricity',
        senior70Plus: false
      }
    });
    const abHigh = byId(highIncome, 'ab-pmjay');
    assert.equal(abHigh.status, 'check_portal');
    assert.match(abHigh.reason, /pmjay\.gov\.in/);

    const lowIncomeStudent = evaluateEligibility({
      state: 'Tamil Nadu',
      area: 'urban',
      occupation: 'student',
      incomeBand: 'below_2_5l',
      answers: {
        cultivableLand: false,
        taxOrGovt: false,
        homeType: 'rented_or_none',
        senior70Plus: false
      }
    });
    assert.equal(byId(lowIncomeStudent, 'ab-pmjay').status, 'check_portal');
  });

  it('PM-KISAN: may_qualify with cultivable land and no exclusion; probably_not without land or with taxpayer/govt exclusion', () => {
    const qualifying = evaluateEligibility({
      state: 'Punjab',
      area: 'rural',
      occupation: 'farmer',
      incomeBand: 'below_2_5l',
      answers: {
        cultivableLand: true,
        taxOrGovt: false,
        homeType: 'own_pucca_electricity',
        senior70Plus: false
      }
    });
    assert.equal(byId(qualifying, 'pm-kisan').status, 'may_qualify');
    assert.equal(byId(qualifying, 'pm-kisan').amountInr, 6000);

    const noLand = evaluateEligibility({
      state: 'Punjab',
      area: 'rural',
      occupation: 'worker',
      incomeBand: 'below_2_5l',
      answers: {
        cultivableLand: false,
        taxOrGovt: false,
        homeType: 'kutcha',
        senior70Plus: false
      }
    });
    assert.equal(byId(noLand, 'pm-kisan').status, 'probably_not');

    const excluded = evaluateEligibility({
      state: 'Punjab',
      area: 'rural',
      occupation: 'farmer',
      incomeBand: '5_to_8l',
      answers: {
        cultivableLand: true,
        taxOrGovt: true,
        homeType: 'own_pucca_electricity',
        senior70Plus: false
      }
    });
    assert.equal(byId(excluded, 'pm-kisan').status, 'probably_not');
  });

  it('PMAY-Gramin: handles rural/urban, pucca/kutcha/houseless, taxpayer exclusion, and ₹1.20L vs ₹1.30L state rates', () => {
    const ruralKutchaPlain = evaluateEligibility({
      state: 'Bihar',
      area: 'rural',
      occupation: 'worker',
      incomeBand: 'below_2_5l',
      answers: {
        cultivableLand: false,
        taxOrGovt: false,
        homeType: 'kutcha',
        senior70Plus: false
      }
    });
    assert.equal(byId(ruralKutchaPlain, 'pmay-g').status, 'may_qualify');
    assert.equal(byId(ruralKutchaPlain, 'pmay-g').amountInr, 120000);
    assert.match(byId(ruralKutchaPlain, 'pmay-g').amountLabel, /higher in hilly\/difficult areas/i);

    const ruralHouselessHilly = evaluateEligibility({
      state: 'Himachal Pradesh',
      area: 'rural',
      occupation: 'farmer',
      incomeBand: 'below_2_5l',
      answers: {
        cultivableLand: true,
        taxOrGovt: false,
        homeType: 'rented_or_none',
        senior70Plus: false
      }
    });
    assert.equal(byId(ruralHouselessHilly, 'pmay-g').status, 'may_qualify');
    assert.equal(byId(ruralHouselessHilly, 'pmay-g').amountInr, 130000);

    for (const specialState of ['Assam', 'Sikkim', 'Uttarakhand', 'Jammu and Kashmir', 'Ladakh']) {
      assert.equal(getPmaygAssistance(specialState).amountInr, 130000);
    }

    const urbanKutcha = evaluateEligibility({
      state: 'Maharashtra',
      area: 'urban',
      occupation: 'worker',
      incomeBand: 'below_2_5l',
      answers: {
        cultivableLand: false,
        taxOrGovt: false,
        homeType: 'kutcha',
        senior70Plus: false
      }
    });
    assert.equal(byId(urbanKutcha, 'pmay-g').status, 'probably_not');
    assert.match(byId(urbanKutcha, 'pmay-g').reason, /PMAY-Urban/);

    const ruralPucca = evaluateEligibility({
      state: 'Gujarat',
      area: 'rural',
      occupation: 'farmer',
      incomeBand: 'below_2_5l',
      answers: {
        cultivableLand: true,
        taxOrGovt: false,
        homeType: 'own_pucca_electricity',
        senior70Plus: false
      }
    });
    assert.equal(byId(ruralPucca, 'pmay-g').status, 'probably_not');

    const ruralKutchaTaxpayer = evaluateEligibility({
      state: 'Gujarat',
      area: 'rural',
      occupation: 'salaried',
      incomeBand: '5_to_8l',
      answers: {
        cultivableLand: false,
        taxOrGovt: true,
        homeType: 'kutcha',
        senior70Plus: false
      }
    });
    assert.equal(byId(ruralKutchaTaxpayer, 'pmay-g').status, 'check_portal');
  });

  it('getMatchedSchemeIds returns only schemeIds with status may_qualify', () => {
    const results = evaluateEligibility({
      state: 'Assam',
      area: 'rural',
      occupation: 'farmer',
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
