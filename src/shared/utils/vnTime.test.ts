import { describe, expect, it } from "@jest/globals";
import { formatVnDateTime, formatVnTimeRange } from "./vnTime";

describe("vnTime", () => {
  it("formats an instant in Vietnam time whatever the device time zone", () => {
    expect(formatVnDateTime("2026-12-23T07:05:00.000Z")).toBe("14:05 23/12/2026");
    expect(formatVnDateTime("2026-12-31T17:30:00.000Z")).toBe("00:30 01/01/2027");
  });

  it("shows the date once for a same-day stay and twice across midnight", () => {
    expect(
      formatVnTimeRange("2026-12-23T07:00:00.000Z", "2026-12-23T10:00:00.000Z")
    ).toBe("14:00 – 17:00, 23/12/2026");
    expect(
      formatVnTimeRange("2026-12-23T15:00:00.000Z", "2026-12-23T19:00:00.000Z")
    ).toBe("22:00 23/12/2026 – 02:00 24/12/2026");
  });

  it.each([null, undefined, "", "not-a-date"])("returns null for %p", (value) => {
    expect(formatVnDateTime(value)).toBeNull();
    expect(formatVnTimeRange(value, "2026-12-23T10:00:00.000Z")).toBeNull();
    expect(formatVnTimeRange("2026-12-23T10:00:00.000Z", value)).toBeNull();
  });
});
