import { describe, expect, it } from "@jest/globals";
import { hourCounts, pickHour, pickNight } from "./availabilitySelection";

const none = { start: "", end: "" };

describe("pickNight", () => {
  const counts = { "2030-05-10": 3, "2030-05-11": 2, "2030-05-12": 0, "2030-05-13": 4 };

  it("takes the first tap as check-in and the next as check-out", () => {
    const first = pickNight(none, "2030-05-10", counts);
    expect(first).toEqual({ start: "2030-05-10", end: "" });
    expect(pickNight(first, "2030-05-11", counts)).toEqual({
      start: "2030-05-10",
      end: "2030-05-11",
    });
  });

  it("allows a sold-out day as check-out only", () => {
    expect(pickNight(none, "2030-05-12", counts)).toBe(none);
    expect(pickNight({ start: "2030-05-10", end: "" }, "2030-05-12", counts)).toEqual({
      start: "2030-05-10",
      end: "2030-05-12",
    });
  });

  it("starts again from an earlier day, or a day past a sold-out night", () => {
    const from11 = { start: "2030-05-11", end: "" };
    expect(pickNight(from11, "2030-05-10", counts).start).toBe("2030-05-10");
    expect(pickNight(from11, "2030-05-13", counts)).toEqual({ start: "2030-05-13", end: "" });
    expect(
      pickNight({ start: "2030-05-10", end: "2030-05-11" }, "2030-05-13", counts)
    ).toEqual({ start: "2030-05-13", end: "" });
  });

  it("does not block days whose rooms are not known, across months", () => {
    expect(
      pickNight({ start: "2030-05-30", end: "" }, "2030-06-02", { "2030-05-31": null })
    ).toEqual({ start: "2030-05-30", end: "2030-06-02" });
  });
});

describe("hours", () => {
  // Rooms of the two-hour windows, by starting hour
  const windows: Record<number, number | null | undefined> = {};
  for (let hour = 7; hour <= 21; hour++) windows[hour] = 2;

  it("counts an hour as free when any window over it is", () => {
    const counts = hourCounts({ ...windows, 10: 0, 11: 0 }, 2);
    expect(counts[10]).toBe(2); // still inside 09:00-11:00
    expect(counts[11]).toBe(0);
    expect(counts[22]).toBe(2); // only 21:00-23:00 covers it
    expect(hourCounts({ ...windows, 7: null }, 2)[7]).toBeNull();
    expect(hourCounts({ ...windows, 7: undefined }, 2)[7]).toBeUndefined();
  });

  it("does not call hours sold out when no stay fits the day", () => {
    expect(hourCounts({}, 17)[12]).toBeNull();
    expect(pickHour(null, 12, {}, 17)).toBeNull();
  });

  it("starts with the minimum stay and grows with the second tap", () => {
    const first = pickHour(null, 14, windows, 2);
    expect(first).toEqual({ start: 14, end: 16, isOpen: true });
    expect(pickHour(first, 16, windows, 2)).toEqual({ start: 14, end: 17, isOpen: false });
    expect(pickHour(first, 14, windows, 2)).toEqual({ start: 14, end: 16, isOpen: false });
    expect(pickHour(first, 9, windows, 2)).toEqual({ start: 9, end: 11, isOpen: true });
  });

  it("moves the start back when the stay would pass closing time", () => {
    expect(pickHour(null, 22, windows, 2)).toEqual({ start: 21, end: 23, isOpen: true });
  });

  it("never spans a sold-out hour and refuses one as a start", () => {
    const sold = { ...windows, 15: 0, 16: 0, 17: 0 };
    const first = pickHour(null, 13, sold, 2);
    expect(pickHour(first, 19, sold, 2)).toEqual({ start: 19, end: 21, isOpen: true });
    expect(pickHour(null, 17, sold, 2)).toBeNull();
  });
});
