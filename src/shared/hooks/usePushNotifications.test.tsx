import React from "react";
import { describe, it, expect, jest, beforeEach } from "@jest/globals";
import { render, waitFor, act } from "@testing-library/react-native";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { NavigationContainerRefWithCurrent, StackActions } from "@react-navigation/native";
import * as Notifications from "expo-notifications";
import { RootStackParamList } from "@/app/navigation/types";
import { useAuthStore } from "@/shared/stores/authStore";
import * as pushService from "@/shared/services/pushNotificationService";
import { usePushNotifications } from "./usePushNotifications";

jest.mock("expo-notifications", () => ({
  AndroidImportance: { MAX: 5 },
  setNotificationHandler: jest.fn(),
  setNotificationChannelAsync: jest.fn(async () => undefined),
  getPermissionsAsync: jest.fn(async () => ({ status: "granted" })),
  requestPermissionsAsync: jest.fn(async () => ({ status: "granted" })),
  getDevicePushTokenAsync: jest.fn(async () => ({ data: "fcm-token-1" })),
  addNotificationReceivedListener: jest.fn(),
  addNotificationResponseReceivedListener: jest.fn(),
  getLastNotificationResponseAsync: jest.fn(async () => null),
}));

const HookHarness: React.FC<{
  navigationRef: NavigationContainerRefWithCurrent<RootStackParamList>;
  isNavigationReady: boolean;
}> = ({ navigationRef, isNavigationReady }) => {
  usePushNotifications(navigationRef, isNavigationReady);
  return null;
};

const createNavRef = (ready = true) => {
  const navigate = jest.fn();
  const isReady = jest.fn(() => ready);
  return {
    current: null,
    isReady,
    navigate,
    dispatch: jest.fn(),
  } as unknown as NavigationContainerRefWithCurrent<RootStackParamList> & {
    navigate: jest.Mock;
    dispatch: jest.Mock;
    isReady: jest.Mock;
  };
};

describe("usePushNotifications UC-02.4", () => {
  let receivedCb: ((n: unknown) => void) | undefined;
  let responseCb: ((r: unknown) => void) | undefined;

  beforeEach(() => {
    jest.restoreAllMocks();
    receivedCb = undefined;
    responseCb = undefined;

    jest
      .spyOn(Notifications, "addNotificationReceivedListener")
      .mockImplementation((cb) => {
        receivedCb = cb as (n: unknown) => void;
        return { remove: jest.fn() };
      });
    jest
      .spyOn(Notifications, "addNotificationResponseReceivedListener")
      .mockImplementation((cb) => {
        responseCb = cb as (r: unknown) => void;
        return { remove: jest.fn() };
      });
    jest
      .spyOn(Notifications, "getLastNotificationResponseAsync")
      .mockResolvedValue(null);

    act(() => {
      useAuthStore.setState({ user: null, isAuthenticated: false, isLoading: false });
    });
  });

  it("skips registration and foreground invalidation when unauthenticated", async () => {
    const regSpy = jest.spyOn(pushService, "registerForPushNotificationsAsync");
    const syncSpy = jest.spyOn(pushService, "syncDeviceTokenWithBackend");
    const qc = new QueryClient();
    const invSpy = jest.spyOn(qc, "invalidateQueries");
    const navRef = createNavRef(true);

    render(
      <QueryClientProvider client={qc}>
        <HookHarness navigationRef={navRef} isNavigationReady />
      </QueryClientProvider>
    );

    expect(regSpy).not.toHaveBeenCalled();
    expect(syncSpy).not.toHaveBeenCalled();

    receivedCb?.({});
    expect(invSpy).not.toHaveBeenCalled();
  });

  it("registers token on login and re-registers on account switch after logout", async () => {
    const regSpy = jest
      .spyOn(pushService, "registerForPushNotificationsAsync")
      .mockResolvedValue("fcm-token-shared");
    const syncSpy = jest
      .spyOn(pushService, "syncDeviceTokenWithBackend")
      .mockResolvedValue(true);

    const qc = new QueryClient();
    const navRef = createNavRef(true);
    act(() => {
      useAuthStore.setState({
        user: { id: 101, email: "u1@example.com", userRole: 2 },
        isAuthenticated: true,
        isLoading: false,
      });
    });

    render(
      <QueryClientProvider client={qc}>
        <HookHarness navigationRef={navRef} isNavigationReady />
      </QueryClientProvider>
    );

    await waitFor(() => expect(syncSpy).toHaveBeenCalledTimes(1));
    expect(regSpy).toHaveBeenCalledTimes(1);

    act(() => {
      useAuthStore.setState({ user: null, isAuthenticated: false, isLoading: false });
    });
    act(() => {
      useAuthStore.setState({
        user: { id: 202, email: "u2@example.com", userRole: 2 },
        isAuthenticated: true,
        isLoading: false,
      });
    });

    await waitFor(() => expect(syncSpy).toHaveBeenCalledTimes(2));
  });

  it("invalidates userKeys.notificationsRoot() and bookingKeys.myBookingsRoot() on foreground notification when authenticated", async () => {
    jest
      .spyOn(pushService, "registerForPushNotificationsAsync")
      .mockResolvedValue(null);
    const qc = new QueryClient();
    const invSpy = jest.spyOn(qc, "invalidateQueries");
    const navRef = createNavRef(true);

    act(() => {
      useAuthStore.setState({
        user: { id: 101, email: "u1@example.com", userRole: 2 },
        isAuthenticated: true,
        isLoading: false,
      });
    });

    render(
      <QueryClientProvider client={qc}>
        <HookHarness navigationRef={navRef} isNavigationReady />
      </QueryClientProvider>
    );

    receivedCb?.({});
    expect(invSpy).toHaveBeenCalledWith({ queryKey: ["user", "notifications"] });
    expect(invSpy).toHaveBeenCalledWith({ queryKey: ["bookings", "me"] });
  });

  it("routes notification taps safely by type and prevents cold-start duplicate navigation", async () => {
    jest
      .spyOn(pushService, "registerForPushNotificationsAsync")
      .mockResolvedValue(null);
    jest.spyOn(Notifications, "getLastNotificationResponseAsync").mockResolvedValue({
      notification: {
        request: {
          identifier: "cold-1",
          content: {
            data: { type: "PAYMENT_SUCCEEDED", bookingCode: "BK-777" },
          },
        },
      },
    } as never);

    const qc = new QueryClient();
    const navRef = createNavRef(false);

    act(() => {
      useAuthStore.setState({
        user: { id: 101, email: "u1@example.com", userRole: 2 },
        isAuthenticated: true,
        isLoading: true,
      });
    });

    const tree = render(
      <QueryClientProvider client={qc}>
        <HookHarness navigationRef={navRef} isNavigationReady={false} />
      </QueryClientProvider>
    );

    // While loading / nav not ready, must NOT consume or navigate
    expect(navRef.navigate).not.toHaveBeenCalled();

    // Finish loading & mark NavigationContainer ready
    navRef.isReady.mockReturnValue(true);
    act(() => {
      useAuthStore.setState({ isLoading: false });
    });
    tree.rerender(
      <QueryClientProvider client={qc}>
        <HookHarness navigationRef={navRef} isNavigationReady />
      </QueryClientProvider>
    );

    await waitFor(() =>
      expect(navRef.navigate).toHaveBeenCalledWith("BookingTicket", {
        bookingCode: "BK-777",
      })
    );
    expect(navRef.navigate).toHaveBeenCalledTimes(1);

    // Rerendering must not duplicate cold-start navigation
    tree.rerender(
      <QueryClientProvider client={qc}>
        <HookHarness navigationRef={navRef} isNavigationReady />
      </QueryClientProvider>
    );
    expect(navRef.navigate).toHaveBeenCalledTimes(1);

    // Foreground/background tap for BOOKING_CANCELLED -> MyBookings (NOT BookingTicket)
    responseCb?.({
      notification: {
        request: {
          identifier: "tap-2",
          content: {
            data: { type: "BOOKING_CANCELLED", bookingCode: "BK-888" },
          },
        },
      },
    });
    expect(navRef.navigate).toHaveBeenCalledWith("MyBookings", {
      refreshedAt: expect.any(Number),
    });

    // An answered question -> its place; push data is always text
    responseCb?.({
      notification: {
        request: {
          identifier: "tap-question",
          content: { data: { type: "QUESTION_ANSWERED", locationId: "42" } },
        },
      },
    });
    expect(navRef.dispatch).toHaveBeenCalledWith(
      StackActions.push("LocationDetail", { locationId: 42 })
    );

    // Unauthenticated tap -> Auth SignIn
    act(() => {
      useAuthStore.setState({ user: null, isAuthenticated: false, isLoading: false });
    });
    responseCb?.({
      notification: {
        request: {
          identifier: "tap-3",
          content: {
            data: { type: "PAYMENT_SUCCEEDED", bookingCode: "BK-999" },
          },
        },
      },
    });
    expect(navRef.navigate).toHaveBeenCalledWith("Auth", { screen: "SignIn" });
  });
});
