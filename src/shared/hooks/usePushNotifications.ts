import { useCallback, useEffect, useRef } from "react";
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
import { resolveNotificationNavigationTarget } from "@/shared/utils/notificationNavigation";
import { bookingKeys } from "@/modules/booking/hooks/useBookingQueries";
import { userKeys } from "@/modules/user/hooks/useUserQueries";

configureNotificationHandler();

export const usePushNotifications = (
  navigationRef: NavigationContainerRefWithCurrent<RootStackParamList>,
  isNavigationReady = true
) => {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const isLoading = useAuthStore((s) => s.isLoading);
  const userId = useAuthStore((s) => s.user?.id ?? null);
  const queryClient = useQueryClient();
  const handledResponseIdRef = useRef<string | null>(null);

  const handleNotificationResponse = useCallback(
    (response: Notifications.NotificationResponse | null | undefined) => {
      if (!response || !navigationRef.isReady()) return;

      const responseId = response.notification?.request?.identifier ?? null;
      if (responseId && handledResponseIdRef.current === responseId) {
        return;
      }
      if (responseId) {
        handledResponseIdRef.current = responseId;
      }

      if (!useAuthStore.getState().isAuthenticated) {
        navigationRef.navigate("Auth", { screen: "SignIn" });
        return;
      }

      const target = resolveNotificationNavigationTarget(
        response.notification?.request?.content?.data
      );
      if (target.screen === "BookingTicket") {
        navigationRef.navigate("BookingTicket", target.params);
      } else {
        navigationRef.navigate(target.screen);
      }
    },
    [navigationRef]
  );

  useEffect(() => {
    if (isLoading || !isAuthenticated || !userId) return;

    let active = true;
    const setup = async () => {
      const token = await registerForPushNotificationsAsync();
      if (active && token) {
        await syncDeviceTokenWithBackend(token);
      }
    };

    void setup();
    return () => {
      active = false;
    };
  }, [isLoading, isAuthenticated, userId]);

  useEffect(() => {
    const receivedSub = Notifications.addNotificationReceivedListener(() => {
      if (!useAuthStore.getState().isAuthenticated) return;
      void queryClient.invalidateQueries({ queryKey: userKeys.notificationsRoot() });
      void queryClient.invalidateQueries({ queryKey: bookingKeys.myBookingsRoot() });
    });

    const responseSub =
      Notifications.addNotificationResponseReceivedListener((response) => {
        handleNotificationResponse(response);
      });

    return () => {
      receivedSub.remove();
      responseSub.remove();
    };
  }, [handleNotificationResponse, queryClient]);

  useEffect(() => {
    if (isLoading || !isNavigationReady || !navigationRef.isReady()) return;

    let active = true;
    void Notifications.getLastNotificationResponseAsync()
      .then((response) => {
        if (!active || !response) return;
        handleNotificationResponse(response);
      })
      .catch(() => {
        // Ignore cold-start lookup failure on unsupported environments
      });

    return () => {
      active = false;
    };
  }, [isLoading, isNavigationReady, isAuthenticated, navigationRef, handleNotificationResponse]);
};
