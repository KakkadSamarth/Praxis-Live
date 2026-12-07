import { SCHEMES, calculateSuryaGharSubsidy, getPmaygAssistance } from './schemes.js';

export const STATUS_LABELS = {
  may_qualify: 'You may qualify',
  probably_not: 'Probably not',
  check_portal: 'Check on the portal'
};

export { calculateSuryaGharSubsidy, getPmaygAssistance };

/**
 * Evaluates a single validated response against the 4 scheme rules.
 * Deterministic and shared identically between server and client.
 */
export function evaluateEligibility(input) {
  const { state, area, occupation, incomeBand, answers } = input;
  const { cultivableLand, taxOrGovt, homeType, senior70Plus } = answers;

  const pmaygAmount = getPmaygAssistance(state);

  const evaluators = {
    pmsgmb: () => {
      if (homeType === 'own_pucca_electricity') {
        return {
          status: 'may_qualify',
          amountInr: 78000,
          amountLabel: 'Up to ₹78,000 one-time subsidy',
          reason:
            'Your family owns a house with a roof and has an active electricity connection (₹30,000/kW up to 2 kW + ₹18,000 for the 3rd kW, capped at ₹78,000; requires no prior solar subsidy).'
        };
      }
      if (homeType === 'own_pucca_no_electricity') {
        return {
          status: 'probably_not',
          reason: 'Requires a valid electricity connection in addition to owning a house with a suitable roof.'
        };
      }
      if (homeType === 'rented_or_none') {
        return {
          status: 'probably_not',
          reason: 'Requires owning a house with a roof suitable for rooftop solar and a valid electricity connection.'
        };
      }
      return {
        status: 'check_portal',
        reason:
          'Eligibility requires owning a house with a roof suitable for solar and a valid electricity connection — check on pmsuryaghar.gov.in.'
      };
    },

    'ab-pmjay': () => {
      if (senior70Plus) {
        return {
          status: 'may_qualify',
          amountInr: 500000,
          amountLabel: 'Up to ₹5 lakh / year health cover (insurance, not cash)',
          reason:
            'Your family includes a citizen aged 70 or above — the senior member may qualify for the Vay Vandana card regardless of income (enrolment via Aadhaar-based e-KYC).'
        };
      }
      if (incomeBand === 'below_2_5l' && occupation === 'worker') {
        return {
          status: 'may_qualify',
          amountInr: 500000,
          amountLabel: 'Up to ₹5 lakh / year health cover (insurance, not cash)',
          reason:
            'Low-income households in vulnerable occupations such as workers or labourers often appear on SECC 2011 or state lists — check your name at pmjay.gov.in or the Ayushman app.'
        };
      }
      return {
        status: 'check_portal',
        reason:
          'Eligibility depends on government lists (SECC 2011 deprivation criteria and state lists); check your name at pmjay.gov.in or the Ayushman app.'
      };
    },

    'pm-kisan': () => {
      if (!cultivableLand) {
        return {
          status: 'probably_not',
          reason: 'PM-KISAN supports farmer families that own cultivable land in their name.'
        };
      }
      if (taxOrGovt) {
        return {
          status: 'probably_not',
          reason:
            'Families with an income-tax payer or serving/retired government employee (except Group D / Class IV / MTS) are excluded.'
        };
      }
      return {
        status: 'may_qualify',
        amountInr: 6000,
        amountLabel: '₹6,000 / year (3 × ₹2,000)',
        reason:
          'Your family owns cultivable land and has no income-tax payer or government employee flagged (requires e-KYC and Aadhaar-seeded bank account; land acquired after 1 Feb 2019 is under special scrutiny).'
      };
    },

    'pmay-g': () => {
      if (area !== 'rural') {
        return {
          status: 'probably_not',
          amountInr: pmaygAmount.amountInr,
          amountLabel: pmaygAmount.amountLabel,
          amountNote: pmaygAmount.amountNote,
          reason: 'PMAY-Gramin is for rural households; urban households can explore PMAY-Urban instead.'
        };
      }
      if (homeType === 'own_pucca_electricity' || homeType === 'own_pucca_no_electricity') {
        return {
          status: 'probably_not',
          amountInr: pmaygAmount.amountInr,
          amountLabel: pmaygAmount.amountLabel,
          amountNote: pmaygAmount.amountNote,
          reason: 'PMAY-Gramin is for rural households that are houseless or live in kutcha or dilapidated houses; families with a pucca house are excluded.'
        };
      }
      if (taxOrGovt) {
        return {
          status: 'check_portal',
          amountInr: pmaygAmount.amountInr,
          amountLabel: pmaygAmount.amountLabel,
          amountNote: pmaygAmount.amountNote,
          reason:
            'Eligibility is determined from the Awaas+ and SECC 2011 lists, and families with an income-tax payer or government employee may be excluded — check your name on pmayg.nic.in.'
        };
      }
      return {
        status: 'may_qualify',
        amountInr: pmaygAmount.amountInr,
        amountLabel: pmaygAmount.amountLabel,
        amountNote: pmaygAmount.amountNote,
        reason: `Your rural household is houseless or lives in a kutcha house with no taxpayer/government employee flagged (${pmaygAmount.amountNote}; final selection is from Awaas+ / SECC 2011 lists).`
      };
    }
  };

  return SCHEMES.map((scheme) => {
    const outcome = evaluators[scheme.id]();
    return {
      schemeId: scheme.id,
      status: outcome.status,
      statusLabel: STATUS_LABELS[outcome.status],
      reason: outcome.reason,
      ...(outcome.amountInr !== undefined ? { amountInr: outcome.amountInr } : {}),
      ...(outcome.amountLabel ? { amountLabel: outcome.amountLabel } : {}),
      ...(outcome.amountNote ? { amountNote: outcome.amountNote } : {})
    };
  });
}

/**
 * Extracts only the scheme IDs with status === 'may_qualify' for room-level live statistics.
 */
export function getMatchedSchemeIds(results) {
  return results.filter((r) => r.status === 'may_qualify').map((r) => r.schemeId);
}
