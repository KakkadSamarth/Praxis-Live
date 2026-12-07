/**
 * Single source of truth for the 4 featured central schemes.
 * All numerical figures carry `verified: false` until confirmed by the event team.
 */
export const MAIN_SITE_URL = 'https://d45171211-web.github.io/SUBSIDY360new/';

export const DISCLAIMER_TEXT =
  'This is an awareness tool, not an official eligibility check. Final eligibility is decided by the government department.';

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
    amountLabel: 'Up to ~₹78,000 one-time subsidy',
    benefitPlain:
      'Central financial assistance for rooftop solar: about ₹30,000 per kW for the first 2 kW and ₹18,000 for the 3rd kW, up to about ₹78,000.',
    sourceUrl: 'https://pmsuryaghar.gov.in',
    verified: false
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
    amountType: 'yearly',
    amountLabel: 'Up to ₹5,00,000 / year health cover',
    benefitPlain:
      'Health cover up to ₹5 lakh per family per year for secondary and tertiary hospital care, including extended cover for all citizens aged 70 and above.',
    sourceUrl: 'https://pmjay.gov.in',
    verified: false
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
      '₹6,000 per year to eligible landholding farmer families, paid directly in 3 equal instalments of ₹2,000.',
    sourceUrl: 'https://pmkisan.gov.in',
    verified: false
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
    amountType: 'one_time',
    amountLabel: '~₹1.2L plain / ~₹1.3L hilly grant',
    benefitPlain:
      'Financial help to build a pucca house for eligible rural households that are houseless or live in kutcha or dilapidated houses (about ₹1.2 lakh in plain areas and ₹1.3 lakh in hilly or difficult areas).',
    sourceUrl: 'https://pmayg.nic.in',
    verified: false
  }
];

export const SCHEME_IDS = SCHEMES.map((s) => s.id);
export const SCHEMES_BY_ID = Object.fromEntries(SCHEMES.map((s) => [s.id, s]));
