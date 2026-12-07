import { SCHEMES } from './schemes.js';

export const STATUS_LABELS = {
  may_qualify: 'You may qualify',
  probably_not: 'Probably not',
  check_portal: 'Check on the portal'
};

/**
 * Evaluates a single validated response against the 4 scheme rules.
 * Deterministic and shared identically between server and client.
 */
export function evaluateEligibility(input) {
  const { area, incomeBand, answers } = input;
  const { cultivableLand, taxOrGovt, homeType, senior70Plus } = answers;

  const evaluators = {
    pmsgmb: () => {
      if (homeType === 'own_pucca_electricity') {
        return {
          status: 'may_qualify',
          reason: 'Your family owns a pucca house with a roof and an electricity connection.'
        };
      }
      if (homeType === 'own_pucca_no_electricity') {
        return {
          status: 'check_portal',
          reason: 'You own a pucca roof, though an active electricity connection is needed to apply.'
        };
      }
      return {
        status: 'probably_not',
        reason: 'Requires owning a house with a suitable roof and an electricity connection.'
      };
    },

    'ab-pmjay': () => {
      if (senior70Plus) {
        return {
          status: 'may_qualify',
          reason: 'Your family includes a member aged 70 or above, covered under the 70+ expansion.'
        };
      }
      if (taxOrGovt || incomeBand === 'above_8l') {
        return {
          status: 'probably_not',
          reason:
            'Without a 70+ member, eligibility depends on government deprivation lists aimed at lower-income families.'
        };
      }
      return {
        status: 'check_portal',
        reason:
          'Eligibility depends on government deprivation lists — verify your family ID or ration card on the official portal.'
      };
    },

    'pm-kisan': () => {
      if (!cultivableLand) {
        return {
          status: 'probably_not',
          reason: 'PM-KISAN supports families that own cultivable agricultural land.'
        };
      }
      if (taxOrGovt) {
        return {
          status: 'probably_not',
          reason: 'Families with an income-tax payer or regular government employee are generally excluded.'
        };
      }
      return {
        status: 'may_qualify',
        reason:
          'Your family owns cultivable land and has no income-tax payer or government employee exclusion flagged.'
      };
    },

    'pmay-g': () => {
      if (area !== 'rural') {
        return {
          status: 'probably_not',
          reason: 'PMAY-Gramin is for rural households; urban households can explore PMAY-Urban on Subsidy360.'
        };
      }
      if (homeType === 'own_pucca_electricity' || homeType === 'own_pucca_no_electricity') {
        return {
          status: 'probably_not',
          reason: 'PMAY-Gramin focuses on rural families who are houseless or live in kutcha or dilapidated houses.'
        };
      }
      if (taxOrGovt) {
        return {
          status: 'probably_not',
          reason: 'Income-tax payers and regular government employees are generally excluded from PMAY-Gramin.'
        };
      }
      return {
        status: 'may_qualify',
        reason:
          'Your rural household is houseless or lives in a kutcha house and may qualify under beneficiary lists.'
      };
    }
  };

  return SCHEMES.map((scheme) => {
    const outcome = evaluators[scheme.id]();
    return {
      schemeId: scheme.id,
      status: outcome.status,
      statusLabel: STATUS_LABELS[outcome.status],
      reason: outcome.reason
    };
  });
}

/**
 * Extracts only the scheme IDs with status === 'may_qualify' for room-level live statistics.
 */
export function getMatchedSchemeIds(results) {
  return results.filter((r) => r.status === 'may_qualify').map((r) => r.schemeId);
}
