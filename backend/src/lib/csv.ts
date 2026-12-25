const FORMULA_PREFIX = /^[=+\-@\t\r]/;

export function csvRow(values: (string | number | boolean)[]): string {
  return values
    .map((value) => {
      const text = String(value);
      const safe = FORMULA_PREFIX.test(text) ? `'${text}` : text;
      return `"${safe.replace(/"/g, '""')}"`;
    })
    .join(',');
}
