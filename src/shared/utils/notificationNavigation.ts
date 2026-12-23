import { NavigationProp, StackActions } from "@react-navigation/native";
import { RootStackParamList } from "@/app/navigation/types";

export type NotificationNavigationTarget =
  | { screen: "BookingTicket"; params: { bookingCode: string } }
  | { screen: "MyBookings"; params: { refreshedAt: number } }
  | { screen: "LocationDetail"; params: { locationId: number } }
  | { screen: "OwnerRequest" }
  | { screen: "Notifications" };

const BOOKING_LIST_TYPES = new Set([
  "BOOKING_CREATED",
  "BOOKING_CANCELLED",
  "HOLD_EXPIRED",
  "REFUND_REQUESTED",
  "PAYMENT_SUCCEEDED",
  "BOOKING_CHECKED_IN",
  "BOOKING_COMPLETED",
  "REFUND_DECIDED",
  "REFUND_BANK_INFO_REQUIRED",
  "BOOKING_NO_SHOW",
  "NO_SHOW_DECIDED",
]);

/** Resolves a push payload or a notification item to a safe authenticated destination screen. */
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

  if (type === "PAYMENT_SUCCEEDED" && bookingCode) {
    return { screen: "BookingTicket", params: { bookingCode } };
  }

  if (BOOKING_LIST_TYPES.has(type)) {
    // The list may already be open or cached; a new value makes it reload.
    return { screen: "MyBookings", params: { refreshedAt: Date.now() } };
  }

  if (type === "OWNER_APPLICATION_DECIDED") {
    return { screen: "OwnerRequest" };
  }

  // A number in the list, text in a push message.
  const locationId = Number(record.locationId);
  if (Number.isSafeInteger(locationId) && locationId > 0) {
    return { screen: "LocationDetail", params: { locationId } };
  }

  return { screen: "Notifications" };
};

export const openNotificationTarget = (
  navigation: Pick<NavigationProp<RootStackParamList>, "navigate" | "dispatch">,
  target: NotificationNavigationTarget
): void => {
  switch (target.screen) {
    case "BookingTicket":
      return navigation.navigate("BookingTicket", target.params);
    case "MyBookings":
      return navigation.navigate("MyBookings", target.params);
    case "LocationDetail":
      // A new screen loads the latest reviews and keeps no dates chosen for another place.
      return navigation.dispatch(StackActions.push("LocationDetail", target.params));
    default:
      return navigation.navigate(target.screen);
  }
};
