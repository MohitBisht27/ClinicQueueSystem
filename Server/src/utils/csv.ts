const FORMULA_PREFIX_RE = /^[=+\-@\t\r]/;

const escapeCsvCell = (
  value: string | number | boolean | null | undefined,
): string => {
  if (value === null || value === undefined) {
    return "";
  }
  const raw = String(value);
  const safe = FORMULA_PREFIX_RE.test(raw) ? `'${raw}` : raw;
  if (/[",\r\n]/.test(safe)) {
    return `"${safe.replaceAll('"', '""')}"`;
  }
  return safe;
};

const toCsvRow = (
  cells: ReadonlyArray<string | number | boolean | null | undefined>,
): string => cells.map(escapeCsvCell).join(",");

const buildCsvDocument = (
  rows: ReadonlyArray<
    ReadonlyArray<string | number | boolean | null | undefined>
  >,
): string => `\uFEFF${rows.map(toCsvRow).join("\r\n")}\r\n`;

export { buildCsvDocument, escapeCsvCell, toCsvRow };
