export type NotificationNavigationTarget =
  | { screen: "BookingTicket"; params: { bookingCode: string } }
  | { screen: "MyBookings" }
  | { screen: "OwnerRequest" }
  | { screen: "Notifications" };

const BOOKING_LIST_TYPES = new Set([
  "BOOKING_CREATED",
  "BOOKING_CANCELLED",
  "HOLD_EXPIRED",
  "REFUND_REQUESTED",
]);

/** Resolves an OS push notification payload to a safe authenticated destination screen. */
export const resolveNotificationNavigationTarget = (
  data: unknown
): NotificationNavigationTarget => {
  if (!data || typeof data !== "object" || Array.isArray(data)) {
    return { screen: "Notifications" };
  }

  const record = data as Record<string, unknown>;
  const type = typeof record.type === "string" ? record.type.trim() : "";
  const bookingCode =
    typeof record.bookingCode === "string" ? record.bookingCode.trim() : "";

  if (type === "PAYMENT_SUCCEEDED") {
    return bookingCode
      ? { screen: "BookingTicket", params: { bookingCode } }
      : { screen: "Notifications" };
  }

  if (BOOKING_LIST_TYPES.has(type)) {
    return { screen: "MyBookings" };
  }

  if (type === "OWNER_APPLICATION_DECIDED") {
    return { screen: "OwnerRequest" };
  }

  return { screen: "Notifications" };
};
