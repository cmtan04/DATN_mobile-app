import React from "react";
import { View, Text } from "react-native";
import { describe, it, expect, jest, beforeEach } from "@jest/globals";
import { render, fireEvent, waitFor, act } from "@testing-library/react-native";
import { NavigationContainer } from "@react-navigation/native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { HomeScreen } from "./HomeScreen";
import { axiosClient } from "@/shared/api/axiosClient";
import { useAuthStore } from "@/shared/stores/authStore";
import { RootStackParamList } from "@/app/navigation/types";

const Stack = createNativeStackNavigator<RootStackParamList>();

const StubNotifications = () => (
  <View>
    <Text>NOTIFICATIONS_SCREEN_STUB</Text>
  </View>
);

const StubAuth = () => (
  <View>
    <Text>AUTH_SIGNIN_STUB</Text>
  </View>
);

const createTestQueryClient = () =>
  new QueryClient({
    defaultOptions: {
      queries: { retry: false, gcTime: 0 },
      mutations: { retry: false, gcTime: 0 },
    },
  });

const renderHome = (qc: QueryClient) =>
  render(
    <QueryClientProvider client={qc}>
      <NavigationContainer>
        <Stack.Navigator initialRouteName="MainTabs">
          <Stack.Screen name="MainTabs" component={HomeScreen} />
          <Stack.Screen name="Notifications" component={StubNotifications} />
          <Stack.Screen name="Auth" component={StubAuth} />
        </Stack.Navigator>
      </NavigationContainer>
    </QueryClientProvider>
  );

describe("HomeScreen UC-02.1 notification bell & unread badge", () => {
  beforeEach(() => {
    jest.restoreAllMocks();
    act(() => {
      useAuthStore.setState({ user: null, isAuthenticated: false, isLoading: false });
    });
  });

  it("hides unread badge, skips /notifications/me fetch, and redirects guests to Auth SignIn on bell tap", async () => {
    const getSpy = jest.spyOn(axiosClient, "get").mockImplementation(async (url) => {
      if (url === "/locations/location-types") return { data: [] } as never;
      if (url === "/locations") return { data: { data: [] } } as never;
      throw new Error(`Unexpected GET ${url}`);
    });

    const tree = renderHome(createTestQueryClient());
    await waitFor(() => expect(tree.getByTestId("home-notification-bell")).toBeTruthy());

    expect(tree.queryByTestId("home-notification-badge")).toBeNull();
    expect(getSpy.mock.calls.some(([url]) => String(url).includes("/notifications"))).toBe(false);

    fireEvent.press(tree.getByTestId("home-notification-bell"));
    await waitFor(() => expect(tree.getByText("AUTH_SIGNIN_STUB")).toBeTruthy());
  });

  it("hides badge when unreadCount is 0 for authenticated user", async () => {
    act(() => {
      useAuthStore.setState({
        user: { id: 12, email: "cust@example.com", userRole: 2 },
        isAuthenticated: true,
        isLoading: false,
      });
    });

    jest.spyOn(axiosClient, "get").mockImplementation(async (url) => {
      if (url === "/locations/location-types") return { data: [] } as never;
      if (url === "/locations") return { data: { data: [] } } as never;
      if (url === "/notifications/me") {
        return { data: { items: [], unreadCount: 0 } } as never;
      }
      throw new Error(`Unexpected GET ${url}`);
    });

    const tree = renderHome(createTestQueryClient());
    await waitFor(() => expect(tree.getByTestId("home-notification-bell")).toBeTruthy());
    expect(tree.queryByTestId("home-notification-badge")).toBeNull();
  });

  it("renders exact unreadCount badge (3) and navigates authenticated user to Notifications", async () => {
    act(() => {
      useAuthStore.setState({
        user: { id: 12, email: "cust@example.com", userRole: 2 },
        isAuthenticated: true,
        isLoading: false,
      });
    });

    const getSpy = jest.spyOn(axiosClient, "get").mockImplementation(async (url) => {
      if (url === "/locations/location-types") return { data: [] } as never;
      if (url === "/locations") return { data: { data: [] } } as never;
      if (url === "/notifications/me") {
        return { data: { items: [], unreadCount: 3 } } as never;
      }
      throw new Error(`Unexpected GET ${url}`);
    });

    const tree = renderHome(createTestQueryClient());
    await waitFor(() => expect(tree.getByTestId("home-notification-badge")).toBeTruthy());
    expect(tree.getByTestId("home-notification-badge-text").props.children).toBe("3");
    expect(getSpy).toHaveBeenCalledWith("/notifications/me", {
      params: { includeUnreadCount: true },
    });

    fireEvent.press(tree.getByTestId("home-notification-bell"));
    await waitFor(() => expect(tree.getByText("NOTIFICATIONS_SCREEN_STUB")).toBeTruthy());
  });

  it("caps unreadCount above 99 as 99+", async () => {
    act(() => {
      useAuthStore.setState({
        user: { id: 12, email: "cust@example.com", userRole: 2 },
        isAuthenticated: true,
        isLoading: false,
      });
    });

    jest.spyOn(axiosClient, "get").mockImplementation(async (url) => {
      if (url === "/locations/location-types") return { data: [] } as never;
      if (url === "/locations") return { data: { data: [] } } as never;
      if (url === "/notifications/me") {
        return { data: { items: [], unreadCount: 120 } } as never;
      }
      throw new Error(`Unexpected GET ${url}`);
    });

    const tree = renderHome(createTestQueryClient());
    await waitFor(() => expect(tree.getByText("99+")).toBeTruthy());
  });
});

describe("HomeScreen suggestions", () => {
  it("says so when places cannot be loaded, and loads them on retry", async () => {
    jest.restoreAllMocks();
    act(() => {
      useAuthStore.setState({ user: null, isAuthenticated: false, isLoading: false });
    });
    let isDown = true;
    jest.spyOn(axiosClient, "get").mockImplementation(async (url) => {
      if (isDown) throw new Error("Network Error");
      if (url === "/locations/location-types") {
        return { data: [{ id: 1, name: "Homestay" }] } as never;
      }
      return { data: { data: [] } } as never;
    });

    const tree = renderHome(createTestQueryClient());
    const retry = await tree.findByText("Thử lại");
    expect(tree.getByText("Không tải được gợi ý chỗ ở.")).toBeTruthy();
    isDown = false;
    fireEvent.press(retry);

    expect(await tree.findByText("Chưa có chỗ ở nào để gợi ý.")).toBeTruthy();
    expect(await tree.findByText("Homestay")).toBeTruthy();
  });
});
