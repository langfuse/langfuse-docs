/**
 * Normalizes a frontmatter or `lastModified` value to an ISO 8601 date.
 * Calendar dates (`2026/12/01`, `2026-12-01`, `December 1, 2026`,
 * `August 1st, 2024`, `2026年4月27日`) become `YYYY-MM-DD`; Date objects and timestamps keep
 * their time.
 */
export function toIsoDate(value: unknown): string | undefined {
  if (value == null || value === "") return undefined;
  if (value instanceof Date || typeof value === "number") {
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? undefined : date.toISOString();
  }
  if (typeof value !== "string") return undefined;

  const trimmed = value.trim();
  const calendar = trimmed.match(
    /^(\d{4})(?:[-/]|年)(\d{1,2})(?:[-/]|月)(\d{1,2})日?$/,
  );
  if (calendar) {
    const [, y, m, d] = calendar;
    return `${y}-${m.padStart(2, "0")}-${d.padStart(2, "0")}`;
  }
  // "August 1st, 2024" -> "August 1, 2024"; parsed as UTC so the calendar day
  // does not shift with the build machine's time zone.
  const parsed = new Date(
    `${trimmed.replace(/(\d+)(st|nd|rd|th)\b/, "$1")} UTC`,
  );
  return Number.isNaN(parsed.getTime())
    ? undefined
    : parsed.toISOString().slice(0, 10);
}
