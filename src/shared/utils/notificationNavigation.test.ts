import { describe, it, expect, jest } from "@jest/globals";
import { StackActions } from "@react-navigation/native";
import {
  openNotificationTarget,
  resolveNotificationNavigationTarget,
} from "./notificationNavigation";

/** The timestamp makes an already open list reload. */
const BOOKING_LIST = {
  screen: "MyBookings",
  params: { refreshedAt: expect.any(Number) },
};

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

  it("opens the booking list when PAYMENT_SUCCEEDED has no booking code", () => {
    for (const bookingCode of ["   ", undefined]) {
      expect(
        resolveNotificationNavigationTarget({ type: "PAYMENT_SUCCEEDED", bookingCode })
      ).toEqual(BOOKING_LIST);
    }
  });

  it.each([
    "BOOKING_CREATED",
    "BOOKING_CANCELLED",
    "HOLD_EXPIRED",
    "REFUND_REQUESTED",
    "BOOKING_CHECKED_IN",
    "BOOKING_COMPLETED",
    "REFUND_DECIDED",
    "REFUND_BANK_INFO_REQUIRED",
    "BOOKING_NO_SHOW",
    "NO_SHOW_DECIDED",
  ])("routes %s to MyBookings even if bookingCode is present", (type) => {
    expect(
      resolveNotificationNavigationTarget({ type, bookingCode: "BK-999" })
    ).toEqual(BOOKING_LIST);
  });

  it("routes OWNER_APPLICATION_DECIDED to OwnerRequest", () => {
    expect(
      resolveNotificationNavigationTarget({ type: "OWNER_APPLICATION_DECIDED" })
    ).toEqual({ screen: "OwnerRequest" });
  });

  it.each([
    "GENERAL",
    "QUESTION_ANSWERED",
    "QUESTION_CREATED",
    "REVIEW_CREATED",
    "OWNER_PAYOUT",
    "BANK_ACCOUNT_CHANGED",
  ])("keeps %s on the notification list", (type) => {
    expect(resolveNotificationNavigationTarget({ type })).toEqual({
      screen: "Notifications",
    });
  });

  // The list sends a number, a push message sends text.
  it.each([
    ["QUESTION_ANSWERED", 42],
    ["REVIEW_REPLIED", "42"],
  ])("routes %s with locationId %p to its place", (type, locationId) => {
    expect(resolveNotificationNavigationTarget({ type, locationId })).toEqual({
      screen: "LocationDetail",
      params: { locationId: 42 },
    });
  });

  it.each([null, 0, -1, 1.5, "", "abc", {}])(
    "keeps QUESTION_ANSWERED with locationId %p on the notification list",
    (locationId) => {
      expect(
        resolveNotificationNavigationTarget({ type: "QUESTION_ANSWERED", locationId })
      ).toEqual({ screen: "Notifications" });
    }
  );

  it("opens a place as a new screen, even over another open place", () => {
    const navigation = { navigate: jest.fn(), dispatch: jest.fn() };
    openNotificationTarget(navigation as never, {
      screen: "LocationDetail",
      params: { locationId: 42 },
    });
    expect(navigation.navigate).not.toHaveBeenCalled();
    expect(navigation.dispatch).toHaveBeenCalledWith(
      StackActions.push("LocationDetail", { locationId: 42 })
    );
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
