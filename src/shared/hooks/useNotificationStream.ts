import { useEffect } from "react";
import { AppState } from "react-native";
import EventSource from "react-native-sse";
import { useQueryClient } from "@tanstack/react-query";
import { bookingKeys } from "@/modules/booking/hooks/useBookingQueries";
import { questionsRootKey } from "@/modules/location/hooks/useQuestionQueries";
import { userKeys } from "@/modules/user/hooks/useUserQueries";
import { userService } from "@/modules/user/services/userService";
import { BASE_URL } from "@/shared/api/axiosClient";
import { isMockModeEnabled } from "@/shared/services/mock";
import { secureStorage } from "@/shared/services/secureStore";
import { useAuthStore } from "@/shared/stores/authStore";

const FIRST_RETRY_MS = 5_000;
const MAX_RETRY_MS = 60_000;

/** Refreshes the account, notifications, bookings and questions as soon as the server reports something new. */
export const useNotificationStream = (): void => {
  const queryClient = useQueryClient();
  const userId = useAuthStore((s) =>
    s.isAuthenticated ? s.user?.id ?? null : null
  );

  useEffect(() => {
    if (!userId || isMockModeEnabled()) return;

    let source: EventSource | null = null;
    let retryTimer: ReturnType<typeof setTimeout> | undefined;
    let failures = 0;
    let attempt = 0;
    let accountRequest = 0;

    // An admin may have approved, rejected or removed the owner role.
    const refreshAccount = async () => {
      const current = ++accountRequest;
      const before = useAuthStore.getState().user;
      const user = await userService.getMe().catch(() => null);
      // Skip an answer older than a newer request, a profile edit or a logout.
      if (!user || current !== accountRequest) return;
      if (useAuthStore.getState().user === before) useAuthStore.getState().setUser(user);
    };

    const refresh = () => {
      void refreshAccount();
      for (const queryKey of [
        userKeys.notificationsRoot(),
        bookingKeys.myBookingsRoot(),
        questionsRootKey,
      ]) {
        void queryClient.invalidateQueries({ queryKey });
      }
    };

    const stop = () => {
      attempt += 1;
      clearTimeout(retryTimer);
      source?.close();
      source = null;
    };

    const connect = async (renewSession = false) => {
      stop();
      const current = attempt;
      // Any API call answered with 401 makes axiosClient renew the token, or sign out.
      if (renewSession) await userService.getMyNotifications().catch(() => undefined);
      const token = await secureStorage.getAccessToken();
      if (current !== attempt || !token) return;

      const opened = new EventSource(
        `${BASE_URL}/notifications/stream/${userId}?token=${encodeURIComponent(token)}&audience=client`,
        { headers: { "ngrok-skip-browser-warning": "true" } }
      );
      source = opened;

      opened.addEventListener("open", () => {
        failures = 0;
        refresh();
      });
      opened.addEventListener("message", ({ data }) => {
        try {
          if (JSON.parse(data ?? "null")?.userId === userId) refresh();
        } catch {
          // Not a notification
        }
      });
      opened.addEventListener("error", (event) => {
        if (source !== opened) return;
        source = null;
        // The library plans its own retry, with the old token, right after this handler:
        // closing one tick later cancels it. It has no retry at all for a lost network.
        setTimeout(() => opened.close(), 0);
        const wait = Math.min(FIRST_RETRY_MS * 2 ** failures, MAX_RETRY_MS);
        failures += 1;
        const expired = "xhrStatus" in event && event.xhrStatus === 401;
        retryTimer = setTimeout(() => void connect(expired), wait);
      });
    };

    if (AppState.currentState !== "background") void connect();
    const appState = AppState.addEventListener("change", (state) => {
      if (state === "background") stop();
      else if (state === "active" && !source) {
        failures = 0;
        void connect();
      }
    });

    return () => {
      appState.remove();
      stop();
    };
  }, [userId, queryClient]);
};
