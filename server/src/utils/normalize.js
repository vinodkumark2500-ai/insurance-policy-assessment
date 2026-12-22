export function normalizeHeader(value = "") {
  return String(value)
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "");
}
export function clean(value) {
  if (value === undefined || value === null) return "";
  return String(value).trim();
}
export function get(row, ...names) {
  const entries = new Map(
    Object.entries(row).map(([key, value]) => [normalizeHeader(key), value]),
  );
  for (const name of names) {
    const value = entries.get(normalizeHeader(name));
    if (value !== undefined && value !== null && String(value).trim() !== "")
      return clean(value);
  }
  return "";
}
export function parseDate(value) {
  if (!value) return undefined;
  if (value instanceof Date && !Number.isNaN(value.getTime())) return value;
  if (typeof value === "number" && value > 20000 && value < 80000) {
    return new Date(Date.UTC(1899, 11, 30) + value * 86400000);
  }
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? undefined : parsed;
}
