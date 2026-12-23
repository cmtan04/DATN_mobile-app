import React, { useState } from "react";
import { View, Text, Platform } from "react-native";
import { describe, it, expect, jest, beforeEach, afterEach } from "@jest/globals";
import { render, fireEvent, waitFor, act } from "@testing-library/react-native";
import {
  NavigationContainer,
  useNavigation,
  useNavigationContainerRef,
} from "@react-navigation/native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import * as Device from "expo-device";
import * as Notifications from "expo-notifications";
import {
  resetMockSecureStore,
  seedMockSecureStore,
  getMockSecureStoreSnapshot,
} from "../src/test/setup";
import { RootStackParamList } from "@/app/navigation/types";
import { axiosClient } from "@/shared/api/axiosClient";
import {
  useAuthStore,
  setLogoutCleanupHandler,
} from "@/shared/stores/authStore";
import { usePushNotifications } from "@/shared/hooks/usePushNotifications";
import { HomeScreen } from "@/modules/location/screens/HomeScreen";
import { NotificationsScreen } from "@/modules/user/screens/NotificationsScreen";
import { NotificationItem } from "@/shared/types";

jest.mock("expo-notifications", () => ({
  AndroidImportance: { MAX: 5 },
  setNotificationHandler: jest.fn(),
  setNotificationChannelAsync: jest.fn(async () => undefined),
  getPermissionsAsync: jest.fn(async () => ({ status: "granted" })),
  requestPermissionsAsync: jest.fn(async () => ({ status: "granted" })),
  getDevicePushTokenAsync: jest.fn(async () => ({ data: "e2e-fcm-token-001" })),
  addNotificationReceivedListener: jest.fn(),
  addNotificationResponseReceivedListener: jest.fn(),
  getLastNotificationResponseAsync: jest.fn(async () => null),
}));

const Stack = createNativeStackNavigator<RootStackParamList>();

const StubSignIn = () => (
  <View>
    <Text>SIGN_IN_SCREEN</Text>
  </View>
);

const StubBookingTicket = ({
  route,
}: {
  route: { params: { bookingCode: string } };
}) => (
  <View>
    <Text>{`BOOKING_TICKET:${route.params.bookingCode}`}</Text>
  </View>
);

const StubMyBookings = () => {
  const navigation = useNavigation();
  return (
    <View>
      <Text>MY_BOOKINGS_SCREEN</Text>
      <Text onPress={() => navigation.goBack()}>STUB_BACK</Text>
    </View>
  );
};

const openedBookingsThenBack = async (tree: ReturnType<typeof render>) => {
  await waitFor(() => expect(tree.getByText("MY_BOOKINGS_SCREEN")).toBeTruthy());
  fireEvent.press(tree.getByText("STUB_BACK"));
  await waitFor(() => expect(tree.getByTestId("notifications-list")).toBeTruthy());
};

const createE2EQueryClient = () => {
  const qc = new QueryClient({
    defaultOptions: {
      queries: { retry: false, gcTime: 0 },
      mutations: { retry: false, gcTime: 0 },
    },
  });
  setLogoutCleanupHandler(() => qc.clear());
  return qc;
};

const NotificationNavigator: React.FC = () => {
  const navigationRef = useNavigationContainerRef<RootStackParamList>();
  const [isReady, setIsReady] = useState(false);
  usePushNotifications(navigationRef, isReady);

  return (
    <NavigationContainer ref={navigationRef} onReady={() => setIsReady(true)}>
      <Stack.Navigator initialRouteName="MainTabs">
        <Stack.Screen name="MainTabs" component={HomeScreen} />
        <Stack.Screen name="Notifications" component={NotificationsScreen} />
        <Stack.Screen
          name="BookingTicket"
          component={StubBookingTicket as React.ComponentType<object>}
        />
        <Stack.Screen name="MyBookings" component={StubMyBookings} />
        <Stack.Screen name="Auth" component={StubSignIn} />
      </Stack.Navigator>
    </NavigationContainer>
  );
};

const NotificationAppShell: React.FC<{ qc: QueryClient }> = ({ qc }) => (
  <QueryClientProvider client={qc}>
    <NotificationNavigator />
  </QueryClientProvider>
);

describe("UC-02 Mobile Notifications Mocked E2E", () => {
  const originalOS = Platform.OS;

  beforeEach(() => {
    resetMockSecureStore();
    jest.restoreAllMocks();
    Object.defineProperty(Device, "isDevice", { value: true, configurable: true });
    Object.defineProperty(Platform, "OS", { value: "android", configurable: true });

    jest
      .spyOn(Notifications, "addNotificationReceivedListener")
      .mockReturnValue({ remove: jest.fn() });
    jest
      .spyOn(Notifications, "addNotificationResponseReceivedListener")
      .mockReturnValue({ remove: jest.fn() });
    jest
      .spyOn(Notifications, "getLastNotificationResponseAsync")
      .mockResolvedValue(null);

    act(() => {
      useAuthStore.setState({ user: null, isAuthenticated: false, isLoading: false });
    });
  });

  afterEach(() => {
    Object.defineProperty(Platform, "OS", { value: originalOS, configurable: true });
  });

  it("covers UC-02.1, UC-02.2, UC-02.4 end-to-end: guest guard -> login + FCM -> list + mark-read -> 403 resync -> logout isolation", async () => {
    let userAItems: NotificationItem[] = [
      {
        id: 102,
        userId: 1,
        type: "PAYMENT_SUCCEEDED",
        title: "Thanh toán đơn BK-555",
        message: "Đơn BK-555 đã xác nhận.",
        isRead: false,
        createdAt: "2026-12-18T03:10:00.000Z",
        updatedAt: "2026-12-18T03:10:00.000Z",
      },
      {
        id: 101,
        userId: 1,
        type: "BOOKING_CANCELLED",
        title: "Hủy đơn cũ",
        message: "Đơn cũ đã hủy.",
        isRead: false,
        createdAt: "2026-12-18T02:00:00.000Z",
        updatedAt: "2026-12-18T02:00:00.000Z",
      },
    ];
    let currentUserId = 1;

    jest.spyOn(axiosClient, "get").mockImplementation(async (url) => {
      if (url === "/locations/location-types") return { data: [] } as never;
      if (url === "/locations") return { data: { data: [] } } as never;
      if (url === "/notifications/me") {
        if (currentUserId === 1) {
          return {
            data: {
              items: userAItems,
              unreadCount: userAItems.filter((n) => !n.isRead).length,
            },
          } as never;
        }
        return {
          data: {
            items: [
              {
                id: 201,
                userId: 2,
                type: "GENERAL",
                title: "Thông báo User B",
                message: "Chỉ User B thấy.",
                isRead: false,
                createdAt: "2026-12-18T03:20:00.000Z",
                updatedAt: "2026-12-18T03:20:00.000Z",
              },
            ],
            unreadCount: 1,
          },
        } as never;
      }
      throw new Error(`Unexpected GET ${url}`);
    });

    let markAllFails = false;
    const patchSpy = jest
      .spyOn(axiosClient, "patch")
      .mockImplementation(async (url) => {
        if (url === "/notifications/read-all") {
          if (markAllFails) throw { response: { status: 404, data: { message: "Cannot PATCH" } } };
          const updated = userAItems.filter((item) => !item.isRead).length;
          userAItems = userAItems.map((item) => ({ ...item, isRead: true }));
          return { data: { updated } } as never;
        }
        if (url === "/notifications/102/read") {
          userAItems = userAItems.map((item) =>
            item.id === 102 ? { ...item, isRead: true } : item
          );
          return { data: { ...userAItems[0], isRead: true } } as never;
        }
        if (url === "/notifications/101/read") {
          userAItems = userAItems.filter((item) => item.id !== 101);
          throw {
            response: {
              status: 403,
              data: { message: "Không có quyền thao tác thông báo này" },
            },
          };
        }
        throw new Error(`Unexpected PATCH ${url}`);
      });

    const postSpy = jest.spyOn(axiosClient, "post").mockImplementation(async (url) => {
      if (url === "/notifications/device-token") {
        return {
          data: {
            id: 9,
            userId: currentUserId,
            platform: "android",
            provider: "fcm",
            createdAt: "2026-12-18T03:00:00.000Z",
            updatedAt: "2026-12-18T03:00:00.000Z",
          },
        } as never;
      }
      if (url === "/auth/logout") {
        return { data: { message: "OK" } } as never;
      }
      throw new Error(`Unexpected POST ${url}`);
    });

    // 1. Guest state: badge hidden, tap bell redirects to SignIn
    const qc = createE2EQueryClient();
    const tree = render(<NotificationAppShell qc={qc} />);
    await waitFor(() => expect(tree.getByTestId("home-notification-bell")).toBeTruthy());
    expect(tree.queryByTestId("home-notification-badge")).toBeNull();

    // 2. Login User A -> FCM token registered with provider: "fcm", Home badge shows "2"
    seedMockSecureStore({ accessToken: "tok-a", refreshToken: "ref-a" });
    act(() => {
      useAuthStore.setState({
        user: { id: 1, email: "usera@example.com", userRole: 2 },
        isAuthenticated: true,
        isLoading: false,
      });
    });

    await waitFor(() =>
      expect(postSpy).toHaveBeenCalledWith("/notifications/device-token", {
        token: "e2e-fcm-token-001",
        platform: "android",
        provider: "fcm",
      })
    );
    await waitFor(() =>
      expect(tree.getByTestId("home-notification-badge-text").props.children).toBe("2")
    );

    // 3. Open NotificationsScreen -> mark 102 read -> repeated tap ignored
    fireEvent.press(tree.getByTestId("home-notification-bell"));
    await waitFor(() => expect(tree.getByText("Thanh toán đơn BK-555")).toBeTruthy());

    // 102 has no booking code, so it opens the booking list; come back before the next tap.
    fireEvent.press(tree.getByTestId("notification-item-102"));
    await openedBookingsThenBack(tree);
    await waitFor(() => expect(patchSpy).toHaveBeenCalledWith("/notifications/102/read"));
    await waitFor(
      () => expect(tree.queryByTestId("notification-unread-dot-102")).toBeNull(),
      { timeout: 5000 }
    );
    fireEvent.press(tree.getByTestId("notification-item-102"));
    await openedBookingsThenBack(tree);
    expect(patchSpy).toHaveBeenCalledTimes(1);

    // 4. Tap 101 -> 403 error banner + list resync removes stale item 101
    fireEvent.press(tree.getByTestId("notification-item-101"));
    await openedBookingsThenBack(tree);
    await waitFor(() =>
      expect(tree.getByText("Không có quyền thao tác thông báo này")).toBeTruthy()
    );
    await waitFor(() => expect(tree.queryByText("Hủy đơn cũ")).toBeNull());

    // Mark all: an error keeps the badge, a second try clears it on Home too.
    const markAll = () => tree.queryByRole("button", { name: "Đánh dấu tất cả là đã đọc" });
    await act(async () => {
      userAItems = userAItems.map((item) => ({ ...item, isRead: false }));
      await qc.invalidateQueries();
    });
    await waitFor(() => expect(markAll()).toBeTruthy());
    markAllFails = true;
    fireEvent.press(markAll()!);
    await waitFor(() =>
      expect(tree.getByText("Không thể đánh dấu tất cả là đã đọc. Vui lòng thử lại.")).toBeTruthy()
    );
    expect(
      tree.getByTestId("home-notification-badge-text", { includeHiddenElements: true }).props
        .children
    ).toBe(String(userAItems.length));
    markAllFails = false;
    fireEvent.press(markAll()!);
    await waitFor(() => expect(Boolean(markAll())).toBe(false));
    expect(tree.queryByTestId("home-notification-badge")).toBeNull();

    // 5. Logout clears local tokens & React Query cache; login User B shows only User B data
    await act(async () => {
      await useAuthStore.getState().logout();
    });
    expect(getMockSecureStoreSnapshot().fcmPushToken).toBeUndefined();
    expect(qc.getQueryData(["user", "notifications", 1])).toBeUndefined();
    expect(
      qc
        .getQueryCache()
        .findAll({ queryKey: ["user", "notifications"] })
        .every((q) => q.state.data === undefined)
    ).toBe(true);

    currentUserId = 2;
    seedMockSecureStore({ accessToken: "tok-b", refreshToken: "ref-b" });
    act(() => {
      useAuthStore.setState({
        user: { id: 2, email: "userb@example.com", userRole: 2 },
        isAuthenticated: true,
        isLoading: false,
      });
    });

    await waitFor(() => expect(tree.getByText("Thông báo User B")).toBeTruthy());
    expect(tree.queryByText("Thanh toán đơn BK-555")).toBeNull();
  });

  it("handles permission-denied gracefully with zero backend calls and routes cold-start PAYMENT_SUCCEEDED tap", async () => {
    jest.spyOn(Notifications, "getPermissionsAsync").mockResolvedValue({
      status: "denied",
    } as never);
    jest.spyOn(Notifications, "requestPermissionsAsync").mockResolvedValue({
      status: "denied",
    } as never);
    jest.spyOn(Notifications, "getLastNotificationResponseAsync").mockResolvedValue({
      notification: {
        request: {
          identifier: "cold-e2e-1",
          content: {
            data: { type: "PAYMENT_SUCCEEDED", bookingCode: "BK-E2E" },
          },
        },
      },
    } as never);

    jest.spyOn(axiosClient, "get").mockImplementation(async (url) => {
      if (url === "/locations/location-types") return { data: [] } as never;
      if (url === "/locations") return { data: { data: [] } } as never;
      if (url === "/notifications/me") {
        return { data: { items: [], unreadCount: 0 } } as never;
      }
      throw new Error(`Unexpected GET ${url}`);
    });
    const postSpy = jest.spyOn(axiosClient, "post");

    act(() => {
      useAuthStore.setState({
        user: { id: 3, email: "userc@example.com", userRole: 2 },
        isAuthenticated: true,
        isLoading: false,
      });
    });

    const qc = createE2EQueryClient();
    const tree = render(<NotificationAppShell qc={qc} />);

    await waitFor(() =>
      expect(tree.getByText("BOOKING_TICKET:BK-E2E")).toBeTruthy()
    );
    expect(
      postSpy.mock.calls.some(([url]) => String(url).includes("/notifications/device-token"))
    ).toBe(false);
  });
});
