/**
 * Complete question definitions, options, and allow-lists shared by the phone UI and server validator.
 * Contains all 28 States and 8 Union Territories (36 total, never truncated).
 */

export const STATES_AND_UTS = [
  'Andaman and Nicobar Islands',
  'Andhra Pradesh',
  'Arunachal Pradesh',
  'Assam',
  'Bihar',
  'Chandigarh',
  'Chhattisgarh',
  'Dadra and Nagar Haveli and Daman and Diu',
  'Delhi',
  'Goa',
  'Gujarat',
  'Haryana',
  'Himachal Pradesh',
  'Jammu and Kashmir',
  'Jharkhand',
  'Karnataka',
  'Kerala',
  'Ladakh',
  'Lakshadweep',
  'Madhya Pradesh',
  'Maharashtra',
  'Manipur',
  'Meghalaya',
  'Mizoram',
  'Nagaland',
  'Odisha',
  'Puducherry',
  'Punjab',
  'Rajasthan',
  'Sikkim',
  'Tamil Nadu',
  'Telangana',
  'Tripura',
  'Uttar Pradesh',
  'Uttarakhand',
  'West Bengal'
];

export const AREAS = [
  { id: 'rural', label: 'Rural (Village / Gram Panchayat)' },
  { id: 'urban', label: 'Urban (Town or City)' }
];

export const OCCUPATIONS = [
  { id: 'farmer', label: 'Farmer', emoji: '🌾' },
  { id: 'worker', label: 'Worker or labourer', emoji: '🛠️' },
  { id: 'student', label: 'Student', emoji: '🎓' },
  { id: 'business', label: 'Business or self-employed', emoji: '🏪' },
  { id: 'salaried', label: 'Salaried', emoji: '💼' },
  { id: 'homemaker', label: 'Homemaker', emoji: '🏡' },
  { id: 'other', label: 'Other', emoji: '✨' }
];

export const INCOME_BANDS = [
  { id: 'below_2_5l', label: 'Below ₹2.5 lakh' },
  { id: '2_5_to_5l', label: '₹2.5 – ₹5 lakh' },
  { id: '5_to_8l', label: '₹5 – ₹8 lakh' },
  { id: 'above_8l', label: 'Above ₹8 lakh' },
  { id: 'prefer_not', label: 'Prefer not to say' }
];

export const HOME_TYPES = [
  {
    id: 'own_pucca_electricity',
    label: 'Own pucca house with roof & electricity'
  },
  {
    id: 'own_pucca_no_electricity',
    label: 'Own pucca house without electricity'
  },
  {
    id: 'kutcha',
    label: 'Kutcha or dilapidated house'
  },
  {
    id: 'rented_or_none',
    label: 'Rented home or no own house'
  }
];

export const ALLOWED_AREA_IDS = AREAS.map((a) => a.id);
export const ALLOWED_OCCUPATION_IDS = OCCUPATIONS.map((o) => o.id);
export const ALLOWED_INCOME_BAND_IDS = INCOME_BANDS.map((i) => i.id);
export const ALLOWED_HOME_TYPE_IDS = HOME_TYPES.map((h) => h.id);

export const OCCUPATIONS_BY_ID = Object.fromEntries(OCCUPATIONS.map((o) => [o.id, o]));
