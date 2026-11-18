const MS_PER_DAY = 24 * 60 * 60 * 1000;

/** Format a Date object to YYYY-MM-DD in local time. */
export function toApiDateString(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

/** Parse YYYY-MM-DD or ISO string into a local midnight Date. */
export function parseLocalDate(dateStr: string): Date {
  const datePart = dateStr.split("T")[0];
  const [y, m, d] = datePart.split("-").map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}

/** Format YYYY-MM-DD or ISO string to DD/MM/YYYY for UI display. */
export function formatDateDisplay(dateStr: string): string {
  if (!dateStr) return "--/--/----";
  const date = parseLocalDate(dateStr);
  const d = String(date.getDate()).padStart(2, "0");
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const y = date.getFullYear();
  return `${d}/${m}/${y}`;
}

/** Calculate number of nights between startDate and endDate (minimum 1). */
export function calculateNights(startDate: string, endDate: string): number {
  if (!startDate || !endDate) return 1;
  const start = parseLocalDate(startDate);
  const end = parseLocalDate(endDate);
  const diffDays = Math.round((end.getTime() - start.getTime()) / MS_PER_DAY);
  return diffDays > 0 ? diffDays : 1;
}

/** Calculate total booking price in VND. */
export function calculateTotalAmount(
  pricePerNight: number,
  nights: number,
  roomNumber: number
): number {
  const safePrice = Math.max(0, pricePerNight || 0);
  const safeNights = Math.max(1, nights || 1);
  const safeRooms = Math.max(1, roomNumber || 1);
  return safePrice * safeNights * safeRooms;
}

/** Format VND currency cleanly. */
export function formatVnd(amount: number): string {
  return `${Math.round(amount || 0).toLocaleString("vi-VN")} đ`;
}

/** Add days to a Date and return a new Date. */
export function addDays(date: Date, days: number): Date {
  const next = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  next.setDate(next.getDate() + days);
  return next;
}
