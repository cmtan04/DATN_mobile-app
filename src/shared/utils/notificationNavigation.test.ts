import { describe, it, expect } from "@jest/globals";
import { resolveNotificationNavigationTarget } from "./notificationNavigation";

describe("resolveNotificationNavigationTarget", () => {
  it("routes PAYMENT_SUCCEEDED with valid bookingCode to BookingTicket", () => {
    expect(
      resolveNotificationNavigationTarget({
        type: "PAYMENT_SUCCEEDED",
        bookingCode: "  BK-101  ",
      })
    ).toEqual({
      screen: "BookingTicket",
      params: { bookingCode: "BK-101" },
    });
  });

  it("falls back to Notifications when PAYMENT_SUCCEEDED lacks a valid bookingCode", () => {
    expect(
      resolveNotificationNavigationTarget({
        type: "PAYMENT_SUCCEEDED",
        bookingCode: "   ",
      })
    ).toEqual({ screen: "Notifications" });
    expect(
      resolveNotificationNavigationTarget({ type: "PAYMENT_SUCCEEDED" })
    ).toEqual({ screen: "Notifications" });
  });

  it.each([
    "BOOKING_CREATED",
    "BOOKING_CANCELLED",
    "HOLD_EXPIRED",
    "REFUND_REQUESTED",
  ])("routes %s to MyBookings even if bookingCode is present", (type) => {
    expect(
      resolveNotificationNavigationTarget({ type, bookingCode: "BK-999" })
    ).toEqual({ screen: "MyBookings" });
  });

  it("routes OWNER_APPLICATION_DECIDED to OwnerRequest", () => {
    expect(
      resolveNotificationNavigationTarget({ type: "OWNER_APPLICATION_DECIDED" })
    ).toEqual({ screen: "OwnerRequest" });
  });

  it("falls back to Notifications for REVIEW_REPLIED, OWNER_APPLICATION_SUBMITTED, unknown, or malformed data", () => {
    expect(resolveNotificationNavigationTarget({ type: "REVIEW_REPLIED" })).toEqual({
      screen: "Notifications",
    });
    expect(
      resolveNotificationNavigationTarget({ type: "OWNER_APPLICATION_SUBMITTED" })
    ).toEqual({ screen: "Notifications" });
    expect(
      resolveNotificationNavigationTarget({ type: "UNKNOWN_TYPE", bookingCode: "BK-1" })
    ).toEqual({ screen: "Notifications" });
    expect(resolveNotificationNavigationTarget(undefined)).toEqual({
      screen: "Notifications",
    });
    expect(resolveNotificationNavigationTarget("invalid" as unknown as Record<string, unknown>)).toEqual({
      screen: "Notifications",
    });
  });
});
