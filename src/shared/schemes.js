/**
 * Single source of truth for the 4 featured central schemes, their verified/pending facts,
 * and source provenance.
 *
 * Rules:
 * - Every fact carries `sourceUrl`, `sourceType` ("official" | "secondary"),
 *   `checkedOn` ("2026-12-07"), and `verified` (true only for confirmed official facts;
 *   false for anything marked [VERIFY]).
 * - Never invent or round numbers.
 * - Never add insurance cover (`amountType: 'cover'`) to cash totals.
 */
export const MAIN_SITE_URL = 'https://d45171211-web.github.io/SUBSIDY360new/';

export const DISCLAIMER_TEXT =
  'This is an awareness tool, not an official eligibility check. Final eligibility is decided by the government department.';

export const CHECKED_ON_DATE = '2026-12-07';

export const PMAYG_HIGHER_ASSISTANCE_STATES = [
  'Arunachal Pradesh',
  'Assam',
  'Himachal Pradesh',
  'Jammu and Kashmir',
  'Ladakh',
  'Manipur',
  'Meghalaya',
  'Mizoram',
  'Nagaland',
  'Sikkim',
  'Tripura',
  'Uttarakhand'
];

const PMAYG_HIGHER_STATE_SET = new Set(PMAYG_HIGHER_ASSISTANCE_STATES);

/**
 * Calculates PM Surya Ghar central subsidy from system capacity in kW.
 * ₹30,000/kW for first 2 kW + ₹18,000 for additional kW up to 3 kW, capped at ₹78,000.
 */
export function calculateSuryaGharSubsidy(kw) {
  if (typeof kw !== 'number' || !Number.isFinite(kw) || kw <= 0) {
    return 0;
  }
  if (kw <= 2) {
    return Math.round(kw * 30000);
  }
  if (kw < 3) {
    return Math.round(60000 + (kw - 2) * 18000);
  }
  return 78000;
}

/**
 * Returns exact PMAY-Gramin assistance (₹1.30 lakh for NE/Himalayan states, J&K, Ladakh;
 * otherwise ₹1.20 lakh with note about higher rates in hilly/difficult areas).
 */
export function getPmaygAssistance(state) {
  if (state && PMAYG_HIGHER_STATE_SET.has(state)) {
    return {
      amountInr: 130000,
      amountLabel: '₹1.30 lakh one-time grant',
      amountNote: 'North-Eastern / hill state, J&K or Ladakh rate (₹1.30 lakh)'
    };
  }
  return {
    amountInr: 120000,
    amountLabel: '₹1.20 lakh one-time grant (higher in hilly/difficult areas)',
    amountNote: 'Higher in hilly/difficult areas (₹1.30 lakh)'
  };
}

export const SCHEMES = [
  {
    id: 'pmsgmb',
    name: 'PM Surya Ghar: Muft Bijli Yojana',
    shortName: 'PM Surya Ghar',
    category: 'Rooftop Solar',
    colorNeon: '#FF8A00',
    colorText: '#B45309',
    colorWash: '#FFF7ED',
    headlineAmountInr: 78000,
    amountType: 'one_time',
    amountLabel: 'Up to ₹78,000 one-time subsidy',
    benefitPlain:
      'Central subsidy for rooftop solar via Direct Benefit Transfer: ₹30,000 per kW for the first 2 kW and ₹18,000 for the 3rd kW, capped at ₹78,000 (1 kW = ₹30,000; 2 kW = ₹60,000; 3 kW or more = ₹78,000).',
    sourceUrl: 'https://solar.delhi.gov.in/page/central-subsidy',
    sourceType: 'official',
    checkedOn: CHECKED_ON_DATE,
    verified: true,
    facts: [
      {
        key: 'central_subsidy',
        label: 'Central subsidy',
        value:
          '₹30,000 per kW for the first 2 kW; ₹18,000 for the additional kW up to 3 kW; capped at ₹78,000 for 3 kW and above',
        sourceUrl: 'https://solar.delhi.gov.in/page/central-subsidy',
        additionalSourceUrls: [
          'https://wb.gov.in/government-schemes-details-pm-surya-ghar-muft-bijli-yojana-scheme.aspx'
        ],
        sourceType: 'official',
        checkedOn: CHECKED_ON_DATE,
        verified: true
      },
      {
        key: 'resulting_amounts',
        label: 'Resulting amounts',
        value: '1 kW = ₹30,000; 2 kW = ₹60,000; 3 kW or more = ₹78,000',
        sourceUrl: 'https://solar.delhi.gov.in/page/central-subsidy',
        sourceType: 'official',
        checkedOn: CHECKED_ON_DATE,
        verified: true
      },
      {
        key: 'suggested_size',
        label: 'Suggested size by monthly consumption',
        value: '0–150 units → 1–2 kW; 150–300 units → 2–3 kW; above 300 units → above 3 kW',
        sourceUrl: 'https://solar.delhi.gov.in/page/central-subsidy',
        additionalSourceUrls: [
          'https://wb.gov.in/government-schemes-details-pm-surya-ghar-muft-bijli-yojana-scheme.aspx'
        ],
        sourceType: 'official',
        checkedOn: CHECKED_ON_DATE,
        verified: true
      },
      {
        key: 'payment',
        label: 'Payment',
        value: "Direct Benefit Transfer to the beneficiary's bank account",
        sourceUrl: 'https://solar.delhi.gov.in/page/central-subsidy',
        additionalSourceUrls: [
          'https://wb.gov.in/government-schemes-details-pm-surya-ghar-muft-bijli-yojana-scheme.aspx'
        ],
        sourceType: 'official',
        checkedOn: CHECKED_ON_DATE,
        verified: true
      },
      {
        key: 'eligibility',
        label: 'Eligibility',
        value:
          'Indian citizen; owns a house with a roof suitable for solar; valid electricity connection; has not taken any other solar subsidy',
        sourceUrl: 'https://solar.delhi.gov.in/page/central-subsidy',
        additionalSourceUrls: [
          'https://wb.gov.in/government-schemes-details-pm-surya-ghar-muft-bijli-yojana-scheme.aspx'
        ],
        sourceType: 'official',
        checkedOn: CHECKED_ON_DATE,
        verified: true
      },
      {
        key: 'free_electricity',
        label: 'Free electricity [VERIFY]',
        value: "Up to 300 units a month (the scheme's stated aim, not a guarantee)",
        sourceUrl: 'https://pmsuryaghar.gov.in',
        sourceType: 'official',
        checkedOn: CHECKED_ON_DATE,
        verified: false
      },
      {
        key: 'special_category_states',
        label: 'Special-category states [VERIFY]',
        value: 'Special-category states (North-East, hill states, island UTs) may get a higher subsidy',
        sourceUrl: 'https://pmsuryaghar.gov.in',
        sourceType: 'official',
        checkedOn: CHECKED_ON_DATE,
        verified: false,
        doNotUseUntilConfirmed: true
      }
    ]
  },
  {
    id: 'ab-pmjay',
    name: 'Ayushman Bharat PM-JAY',
    shortName: 'Ayushman Bharat',
    category: 'Health Cover',
    colorNeon: '#FF3B7F',
    colorText: '#BE185D',
    colorWash: '#FDF2F8',
    headlineAmountInr: 500000,
    amountType: 'cover',
    amountLabel: 'Up to ₹5 lakh / year health cover (insurance, not cash)',
    benefitPlain:
      'Cashless hospital cover up to ₹5 lakh a year (secondary and tertiary care) at empanelled hospitals for listed families, plus Ayushman Vay Vandana card cover for every citizen aged 70+ regardless of income.',
    sourceUrl: 'https://pmjay.gov.in',
    sourceType: 'official',
    checkedOn: CHECKED_ON_DATE,
    verified: true,
    facts: [
      {
        key: 'cover',
        label: 'Cover',
        value:
          'Up to ₹5 lakh a year for hospital treatment (secondary and tertiary care), cashless at empanelled hospitals',
        sourceUrl: 'https://pmjay.gov.in',
        sourceType: 'official',
        checkedOn: CHECKED_ON_DATE,
        verified: true
      },
      {
        key: 'who_general',
        label: 'Who (general)',
        value:
          "Poor and vulnerable families identified from government lists (SECC 2011 deprivation criteria and state lists). People can't self-certify; they must check their name",
        sourceUrl: 'https://pmjay.gov.in',
        sourceType: 'official',
        checkedOn: CHECKED_ON_DATE,
        verified: true
      },
      {
        key: 'who_seniors',
        label: 'Who (seniors)',
        value:
          'Every citizen aged 70+, whatever their income, from 29 Oct 2024. Age is taken from Aadhaar. They get an Ayushman Vay Vandana card',
        sourceUrl: 'https://www.pib.gov.in/Pressreleaseshare.aspx?PRID=2099545',
        additionalSourceUrls: [
          'https://rsdebate.nic.in/bitstream/123456789/758871/1/PQ_267_11022025_U903_p367_p370.pdf'
        ],
        sourceType: 'official',
        checkedOn: CHECKED_ON_DATE,
        verified: true
      },
      {
        key: 'enrolment',
        label: 'Enrolment',
        value: 'Aadhaar-based e-KYC, via the Ayushman app or the PM-JAY website',
        sourceUrl: 'https://www.pib.gov.in/Pressreleaseshare.aspx?PRID=2099545',
        additionalSourceUrls: [
          'https://rsdebate.nic.in/bitstream/123456789/758871/1/PQ_267_11022025_U903_p367_p370.pdf'
        ],
        sourceType: 'official',
        checkedOn: CHECKED_ON_DATE,
        verified: true
      },
      {
        key: 'existing_cghs_echs_capf',
        label: 'Seniors already in CGHS / ECHS / CAPF [VERIFY]',
        value: 'Can choose between their existing scheme and PM-JAY',
        sourceUrl: 'https://pmjay.gov.in',
        sourceType: 'secondary',
        checkedOn: CHECKED_ON_DATE,
        verified: false
      }
    ]
  },
  {
    id: 'pm-kisan',
    name: 'PM-KISAN',
    shortName: 'PM-KISAN',
    category: 'Farmer Income Support',
    colorNeon: '#10E58B',
    colorText: '#047857',
    colorWash: '#ECFDF5',
    headlineAmountInr: 6000,
    amountType: 'yearly',
    amountLabel: '₹6,000 / year (3 × ₹2,000)',
    benefitPlain:
      '₹6,000 a year per eligible farmer family, paid in 3 instalments of ₹2,000 by Direct Benefit Transfer. Requires cultivable land in the family’s name, e-KYC, and an Aadhaar-seeded bank account.',
    sourceUrl: 'https://pmkisan.gov.in',
    sourceType: 'official',
    checkedOn: CHECKED_ON_DATE,
    verified: true,
    facts: [
      {
        key: 'benefit',
        label: 'Benefit',
        value:
          '₹6,000 a year per eligible farmer family, in 3 instalments of ₹2,000, paid by Direct Benefit Transfer',
        sourceUrl: 'https://pmkisan.gov.in',
        sourceType: 'official',
        checkedOn: CHECKED_ON_DATE,
        verified: true
      },
      {
        key: 'requirements',
        label: 'Requirements',
        value: "Cultivable land in the family's name (land records); e-KYC; Aadhaar-seeded bank account",
        sourceUrl: 'https://pmkisan.gov.in',
        sourceType: 'official',
        checkedOn: CHECKED_ON_DATE,
        verified: true
      },
      {
        key: 'exclusions',
        label: 'Exclusions [VERIFY]',
        value:
          'Institutional landholders; families where a member is an income-tax payer, a serving or retired government employee (except Group D / Class IV / MTS), a pensioner with ₹10,000+/month (same exception), a current or former MP, MLA, minister or mayor (or holds a constitutional post), or a registered practising professional (doctor, engineer, lawyer, CA, architect)',
        sourceUrl: 'https://pmkisan.gov.in',
        sourceType: 'official',
        checkedOn: CHECKED_ON_DATE,
        verified: false
      },
      {
        key: 'post_feb_2019_land',
        label: 'Land acquired after 1 Feb 2019',
        value: 'Under special scrutiny; may affect eligibility',
        sourceUrl: 'https://pmkisan.gov.in',
        sourceType: 'official',
        checkedOn: CHECKED_ON_DATE,
        verified: true
      }
    ]
  },
  {
    id: 'pmay-g',
    name: 'PMAY-Gramin',
    shortName: 'PMAY-Gramin',
    category: 'Rural Housing',
    colorNeon: '#7C5CFF',
    colorText: '#5B21B6',
    colorWash: '#F5F3FF',
    headlineAmountInr: 120000,
    hillyAmountInr: 130000,
    amountType: 'one_time',
    amountLabel: '₹1.20 lakh plain / ₹1.30 lakh hilly & NE grant',
    benefitPlain:
      'Financial assistance to build a house for rural households that are houseless or live in kutcha or dilapidated houses (₹1.20 lakh in plain areas; ₹1.30 lakh in North-Eastern and hill states, J&K, Ladakh, difficult areas and IAP districts).',
    sourceUrl: 'https://www.pib.gov.in/PressReleasePage.aspx?PRID=2043921',
    sourceType: 'official',
    checkedOn: CHECKED_ON_DATE,
    verified: true,
    facts: [
      {
        key: 'assistance',
        label: 'Assistance',
        value:
          '₹1.20 lakh in plain areas; ₹1.30 lakh in North-Eastern and hill states, the UTs of J&K and Ladakh, difficult areas and IAP districts',
        sourceUrl: 'https://www.pib.gov.in/PressReleasePage.aspx?PRID=2043921',
        additionalSourceUrls: [
          'https://www.pmindia.gov.in/en/news_updates/cabinet-approves-implementation-of-the-pradhan-mantri-awaas-yojana-gramin-pmay-g-during-fy-2024-25-to-2028-29/'
        ],
        sourceType: 'official',
        checkedOn: CHECKED_ON_DATE,
        verified: true
      },
      {
        key: 'phase',
        label: 'Phase',
        value: 'Extended for FY 2024-25 to 2028-29, for 2 crore more houses',
        sourceUrl: 'https://www.pib.gov.in/PressReleasePage.aspx?PRID=2043921',
        additionalSourceUrls: [
          'https://www.pmindia.gov.in/en/news_updates/cabinet-approves-implementation-of-the-pradhan-mantri-awaas-yojana-gramin-pmay-g-during-fy-2024-25-to-2028-29/'
        ],
        sourceType: 'official',
        checkedOn: CHECKED_ON_DATE,
        verified: true
      },
      {
        key: 'who',
        label: 'Who',
        value:
          "Rural households that are houseless or live in kutcha or dilapidated houses, selected from the Awaas+ list (updated with the Awaas+ 2024 survey) and the SECC 2011 Permanent Wait List. People can't self-certify",
        sourceUrl: 'https://myscheme.gov.in/schemes/pmay-g',
        additionalSourceUrls: [
          'https://www.pib.gov.in/PressReleasePage.aspx?PRID=2043921',
          'https://www.pmindia.gov.in/en/news_updates/cabinet-approves-implementation-of-the-pradhan-mantri-awaas-yojana-gramin-pmay-g-during-fy-2024-25-to-2028-29/'
        ],
        sourceType: 'official',
        checkedOn: CHECKED_ON_DATE,
        verified: true
      },
      {
        key: 'exclusions_2024',
        label: 'Exclusions (modified 2024) [VERIFY]',
        value:
          'Families with a pucca house; a member earning more than ₹15,000/month; income-tax payers; government employees',
        sourceUrl: 'https://pmayg.nic.in',
        sourceType: 'secondary',
        checkedOn: CHECKED_ON_DATE,
        verified: false
      }
    ]
  }
];

export const SCHEME_IDS = SCHEMES.map((s) => s.id);
export const SCHEMES_BY_ID = Object.fromEntries(SCHEMES.map((s) => [s.id, s]));
