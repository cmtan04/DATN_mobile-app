import { beforeEach, describe, expect, it } from "@jest/globals";
import { getMockSecureStoreSnapshot, resetMockSecureStore } from "@/test/setup";
import { BookingStatus, BookingTicketResponse } from "@/shared/types";
import { hostContactOf, ticketCache } from "./ticketUtils";

const ticket = (over: Partial<BookingTicketResponse> = {}) =>
  ({
    bookingCode: "BK-1",
    qrTicketToken: "STH1.a.b",
    status: BookingStatus.CONFIRMED,
    bookingType: "NIGHTLY",
    startDate: "2030-05-04",
    endDate: "2030-05-05",
    startTime: null,
    endTime: null,
    owner: { fullName: "Chủ", phoneNumber: "0911222333" },
    contactOpensAt: "2030-05-01T07:00:00.000Z",
    ...over,
  }) as BookingTicketResponse;

const BEFORE_OPEN = Date.parse("2030-05-01T06:59:00.000Z");
const OPEN = Date.parse("2030-05-03T00:00:00.000Z");
/** Check-out is 12:00 in Vietnam, 05:00 UTC. */
const LAST_MINUTE = Date.parse("2030-05-05T04:59:00.000Z");
const AFTER_STAY = Date.parse("2030-05-05T05:00:00.000Z");
const noPhone = { owner: { fullName: "Chủ", phoneNumber: null } };
const phone = { kind: "phone", phone: "0911222333" };

describe("hostContactOf", () => {
  it("hides the section on tickets saved before the server sent contacts", () => {
    expect(hostContactOf(ticket({ contactOpensAt: undefined }), true, OPEN)).toEqual({
      kind: "hidden",
    });
  });

  it("trusts a number sent by the server whatever the device clock says", () => {
    expect(hostContactOf(ticket(), false, BEFORE_OPEN)).toEqual(phone);
    expect(hostContactOf(ticket(), false, AFTER_STAY)).toEqual(phone);
  });

  it("says when the number opens", () => {
    expect(hostContactOf(ticket(noPhone), false, BEFORE_OPEN)).toEqual({
      kind: "opensAt",
      opensAt: "2030-05-01T07:00:00.000Z",
    });
  });

  it("tells a host without a number from a stay that has ended", () => {
    expect(hostContactOf(ticket(noPhone), false, OPEN)).toEqual({ kind: "missing" });
    expect(hostContactOf(ticket({ owner: null }), false, OPEN)).toEqual({ kind: "missing" });
    expect(hostContactOf(ticket(noPhone), false, AFTER_STAY)).toEqual({ kind: "ended" });
    expect(
      hostContactOf(
        ticket({ ...noPhone, status: BookingStatus.CHECKED_IN }),
        false,
        AFTER_STAY
      )
    ).toEqual({ kind: "missing" });
  });

  it("keeps the saved number offline only until check-out", () => {
    expect(hostContactOf(ticket(), true, LAST_MINUTE)).toEqual(phone);
    expect(hostContactOf(ticket(), true, AFTER_STAY)).toEqual({ kind: "ended" });
    expect(
      hostContactOf(ticket({ status: BookingStatus.CHECKED_IN }), true, AFTER_STAY)
    ).toEqual({ kind: "ended" });
    const hourly = ticket({ bookingType: "HOURLY", endTime: "2030-05-04T10:00:00.000Z" });
    expect(hostContactOf(hourly, true, Date.parse("2030-05-04T09:59:00.000Z"))).toEqual(phone);
    expect(hostContactOf(hourly, true, Date.parse("2030-05-04T10:00:00.000Z"))).toEqual({
      kind: "ended",
    });
  });

  it("asks for a connection when an offline ticket has no number", () => {
    expect(hostContactOf(ticket(noPhone), true, OPEN)).toEqual({ kind: "needsNetwork" });
  });

  it("never shows an offline number when the check-out date is unreadable", () => {
    expect(hostContactOf(ticket({ endDate: null }), true, OPEN)).toEqual({ kind: "ended" });
  });
});

describe("ticketCache.remove", () => {
  beforeEach(() => resetMockSecureStore());

  it("removes one ticket and its index entry", async () => {
    await ticketCache.save(ticket());
    await ticketCache.save(ticket({ bookingCode: "BK-2" }));
    await ticketCache.remove("BK-1");
    expect(await ticketCache.get("BK-1")).toBeNull();
    expect(await ticketCache.get("BK-2")).not.toBeNull();
    expect(getMockSecureStoreSnapshot().ticket_cache_v2_index).toBe('["BK-2"]');
  });

  it("removes several tickets in one go", async () => {
    for (const bookingCode of ["BK-1", "BK-2", "BK-3"]) {
      await ticketCache.save(ticket({ bookingCode }));
    }
    await ticketCache.remove("BK-1", "BK-3", "BK-UNKNOWN");
    expect(await ticketCache.get("BK-1")).toBeNull();
    expect(await ticketCache.get("BK-3")).toBeNull();
    expect(getMockSecureStoreSnapshot().ticket_cache_v2_index).toBe('["BK-2"]');
  });

  it("keeps every ticket in the index when saves and removals overlap", async () => {
    await ticketCache.save(ticket({ bookingCode: "BK-OLD" }));
    await Promise.all([
      ticketCache.remove("BK-OLD"),
      ticketCache.save(ticket({ bookingCode: "BK-NEW" })),
      ticketCache.save(ticket({ bookingCode: "BK-NEW-2" })),
    ]);
    expect((await ticketCache.savedCodes()).sort()).toEqual(["BK-NEW", "BK-NEW-2"]);
  });
});
