const VN_OFFSET_MS = 7 * 3_600_000;

const vnParts = (iso?: string | null): { time: string; date: string } | null => {
  const ms = iso ? Date.parse(iso) : Number.NaN;
  if (!Number.isFinite(ms)) return null;
  // Vietnam has no daylight saving time, so a fixed offset is exact.
  const text = new Date(ms + VN_OFFSET_MS).toISOString();
  const [year, month, day] = text.slice(0, 10).split("-");
  return { time: text.slice(11, 16), date: `${day}/${month}/${year}` };
};

/** "14:05 23/12/2026" in Vietnam time, or null when the value is missing or invalid. */
export const formatVnDateTime = (iso?: string | null): string | null => {
  const parts = vnParts(iso);
  return parts && `${parts.time} ${parts.date}`;
};

/** "14:00 – 17:00, 23/12/2026", with both dates when the stay crosses midnight. */
export const formatVnTimeRange = (
  startTime?: string | null,
  endTime?: string | null
): string | null => {
  const start = vnParts(startTime);
  const end = vnParts(endTime);
  if (!start || !end) return null;
  return start.date === end.date
    ? `${start.time} – ${end.time}, ${start.date}`
    : `${start.time} ${start.date} – ${end.time} ${end.date}`;
};
