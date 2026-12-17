import { useEffect } from "react";
import { NavigationContainerRefWithCurrent } from "@react-navigation/native";
import * as Notifications from "expo-notifications";
import { useQueryClient } from "@tanstack/react-query";
import { RootStackParamList } from "@/app/navigation/types";
import { useAuthStore } from "@/shared/stores/authStore";
import {
  configureNotificationHandler,
  registerForPushNotificationsAsync,
  syncDeviceTokenWithBackend,
} from "@/shared/services/pushNotificationService";
import { bookingKeys } from "@/modules/booking/hooks/useBookingQueries";

configureNotificationHandler();

export const usePushNotifications = (
  navigationRef: NavigationContainerRefWithCurrent<RootStackParamList>
) => {
  const { isAuthenticated } = useAuthStore();
  const queryClient = useQueryClient();

  useEffect(() => {
    if (!isAuthenticated) return;

    let active = true;
    const setup = async () => {
      const token = await registerForPushNotificationsAsync();
      if (active && token) {
        await syncDeviceTokenWithBackend(token);
      }
    };

    setup();
    return () => {
      active = false;
    };
  }, [isAuthenticated]);

  useEffect(() => {
    const receivedSub = Notifications.addNotificationReceivedListener(() => {
      queryClient.invalidateQueries({ queryKey: ["notifications"] });
      queryClient.invalidateQueries({ queryKey: bookingKeys.myBookings() });
    });

    const responseSub =
      Notifications.addNotificationResponseReceivedListener((response) => {
        if (!navigationRef.isReady()) return;

        const data = response.notification.request.content.data as
          | Record<string, unknown>
          | undefined;
        const bookingCode =
          typeof data?.bookingCode === "string" ? data.bookingCode : undefined;

        if (bookingCode) {
          navigationRef.navigate("BookingTicket", { bookingCode });
        } else {
          navigationRef.navigate("Notifications");
        }
      });

    return () => {
      receivedSub.remove();
      responseSub.remove();
    };
  }, [navigationRef, queryClient]);
};
