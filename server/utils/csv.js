/**
 * Escapes a single CSV cell safely and neutralizes Excel/Sheets formula injection.
 */
export function escapeCsvCell(value) {
  if (value === null || value === undefined) return '""';
  let str = typeof value === 'string' ? value : JSON.stringify(value);
  if (/^[=+\-@\t\r]/.test(str)) {
    str = `'${str}`;
  }
  return `"${str.replace(/"/g, '""')}"`;
}

/**
 * Serializes anonymised database rows into an RFC 4180 CSV string.
 */
export function rowsToCsv(rows) {
  const headers = [
    'id',
    'session_code',
    'state',
    'area',
    'occupation',
    'income_band',
    'cultivable_land',
    'tax_or_govt',
    'home_type',
    'senior_70_plus',
    'matched_schemes',
    'created_at'
  ];

  const lines = [headers.join(',')];
  for (const row of rows) {
    const answers = typeof row.answers === 'string' ? JSON.parse(row.answers) : row.answers || {};
    const matched =
      typeof row.matched_schemes === 'string'
        ? JSON.parse(row.matched_schemes)
        : row.matched_schemes || [];

    const cells = [
      row.id,
      row.session_code,
      row.state,
      row.area,
      row.occupation,
      row.income_band,
      answers.cultivableLand ?? '',
      answers.taxOrGovt ?? '',
      answers.homeType ?? '',
      answers.senior70Plus ?? '',
      Array.isArray(matched) ? matched.join('|') : '',
      row.created_at instanceof Date ? row.created_at.toISOString() : String(row.created_at ?? '')
    ];

    lines.push(cells.map(escapeCsvCell).join(','));
  }

  return lines.join('\r\n');
}
