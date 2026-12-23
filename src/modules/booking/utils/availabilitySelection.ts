import { addDays, parseLocalDate, toApiDateString } from "./bookingUtils";

/** Free rooms by day or by hour: 0 is sold out, null failed to load, undefined is loading. */
export type RoomCounts = Record<string, number | null | undefined>;

export interface NightSelection {
  start: string;
  /** Empty while waiting for the check-out day; one night is meant until then. */
  end: string;
}

export interface HourSelection {
  start: number;
  end: number;
  /** The next tap may still extend it. */
  isOpen: boolean;
}

export const OPENING_HOUR = 7;
export const CLOSING_HOUR = 23;

export const nextDay = (day: string): string =>
  toApiDateString(addDays(parseLocalDate(day), 1));

const hasSoldOutNight = (start: string, end: string, counts: RoomCounts): boolean => {
  for (let night = start; night < end; night = nextDay(night)) {
    if (counts[night] === 0) return true;
  }
  return false;
};

/** Returns the same selection when the day cannot be picked. */
export const pickNight = (
  selection: NightSelection,
  day: string,
  counts: RoomCounts
): NightSelection => {
  const { start, end } = selection;
  if (start && !end && day > start && !hasSoldOutNight(start, day, counts)) {
    return { start, end: day };
  }
  return counts[day] === 0 ? selection : { start: day, end: "" };
};

/**
 * Rooms per hour, from windows of the shortest stay keyed by their first hour:
 * the server refuses to answer for anything shorter.
 */
export const hourCounts = (windows: RoomCounts, minHours: number): RoomCounts => {
  const counts: RoomCounts = {};
  for (let hour = OPENING_HOUR; hour < CLOSING_HOUR; hour++) {
    const covering: Array<number | null | undefined> = [];
    for (let start = hour - minHours + 1; start <= hour; start++) {
      if (start >= OPENING_HOUR && start + minHours <= CLOSING_HOUR) {
        covering.push(windows[start]);
      }
    }
    const most = Math.max(0, ...covering.map((count) => count ?? 0));
    if (covering.length === 0) counts[hour] = null;
    else if (most > 0) counts[hour] = most;
    else if (covering.includes(undefined)) counts[hour] = undefined;
    else counts[hour] = covering.includes(null) ? null : 0;
  }
  return counts;
};

/** Returns the same selection when the hour cannot be picked. */
export const pickHour = (
  selection: HourSelection | null,
  hour: number,
  windows: RoomCounts,
  minHours: number
): HourSelection | null => {
  if (selection?.isOpen && hour >= selection.start) {
    const { start } = selection;
    const end = Math.max(hour + 1, start + minHours);
    const counts = hourCounts(windows, minHours);
    let isFree = true;
    for (let h = start; h < end; h++) isFree = isFree && counts[h] !== 0;
    if (isFree) return { start, end, isOpen: false };
  }
  for (let start = hour; start > hour - minHours; start--) {
    const fits = start >= OPENING_HOUR && start + minHours <= CLOSING_HOUR;
    if (fits && windows[start] !== 0) {
      return { start, end: start + minHours, isOpen: true };
    }
  }
  return selection;
};

/** Dark amber: readable on white and on the gray of a picked range. */
export const FEW_ROOMS_COLOR = "#92400E";

export const isFewRooms = (count: number | null | undefined): boolean =>
  count === 1 || count === 2;

export const roomCountLabel = (count: number | null | undefined): string => {
  if (count === undefined) return "…";
  if (count === null) return "–";
  return count === 0 ? "Hết" : `${count} phòng`;
};

/** The same, for screen readers. */
export const roomCountSpoken = (count: number | null | undefined): string => {
  if (count === undefined) return "đang tải số phòng";
  if (count === null) return "chưa rõ số phòng";
  return count === 0 ? "hết phòng" : `còn ${count} phòng`;
};
