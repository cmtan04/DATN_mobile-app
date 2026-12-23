import React from "react";
import { Alert, Linking, View, Text } from "react-native";
import {
  describe,
  it,
  expect,
  jest,
  beforeEach,
} from "@jest/globals";
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react-native";
import { NavigationContainer } from "@react-navigation/native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import * as Location from "expo-location";
import { MainTabParamList, RootStackParamList } from "@/app/navigation/types";
import { axiosClient } from "@/shared/api/axiosClient";
import { useAuthStore, setLogoutCleanupHandler } from "@/shared/stores/authStore";
import { LocationListScreen } from "@/modules/location/screens/LocationListScreen";
import { LocationDetailScreen } from "@/modules/location/screens/LocationDetailScreen";
import { MapScreen } from "@/modules/map/screens/MapScreen";
import { WishlistScreen } from "@/modules/user/screens/WishlistScreen";

jest.mock("expo-location", () => ({
  requestForegroundPermissionsAsync: jest.fn(),
  getCurrentPositionAsync: jest.fn(),
  Accuracy: { Balanced: 3 },
}));

jest.mock("react-native-webview", () => {
  const React = require("react");
  const { View, Text } = require("react-native");
  return {
    WebView: ({ source }: { source: { html?: string } }) =>
      React.createElement(
        View,
        { testID: "e2e-inline-webview" },
        React.createElement(Text, null, source.html || "")
      ),
  };
});

jest.mock("@/modules/map/components/LeafletMapView", () => ({
  LeafletMapView: () => null,
}));

const Stack = createNativeStackNavigator<RootStackParamList>();
const Tab = createBottomTabNavigator<MainTabParamList>();

const WishlistTabWrapper = () => (
  <Tab.Navigator initialRouteName="WishlistTab">
    <Tab.Screen name="HomeTab" component={StubHome} />
    <Tab.Screen name="WishlistTab" component={WishlistScreen} />
  </Tab.Navigator>
);

const StubSignIn = () => (
  <View>
    <Text>E2E_SIGNIN_SCREEN</Text>
  </View>
);

const StubHome = () => (
  <View>
    <Text>E2E_HOME_TAB</Text>
  </View>
);

const StubLocationBooking = ({
  route,
}: {
  route: { params: { locationId: number; roomCount?: number } };
}) => (
  <View>
    <Text>{`BOOKING_PREFILL:${route.params.locationId}:${route.params.roomCount ?? 1}`}</Text>
  </View>
);

const createTestQc = () => {
  const qc = new QueryClient({
    defaultOptions: {
      queries: { retry: false, gcTime: 0 },
      mutations: { retry: false, gcTime: 0 },
    },
  });
  setLogoutCleanupHandler(() => qc.clear());
  return qc;
};

describe("UC-03 Mobile Location Discovery Offline E2E", () => {
  beforeEach(() => {
    jest.restoreAllMocks();
    act(() => {
      useAuthStore.setState({ user: null, isAuthenticated: false, isLoading: false });
    });
  });

  it("covers UC-03.1 explore filters + guest favorite redirect (Q-02=A) and Map GPS denied banner", async () => {
    const alertSpy = jest.spyOn(Alert, "alert").mockImplementation(() => {});
    const openSettingsSpy = jest
      .spyOn(Linking, "openSettings")
      .mockResolvedValue();
    (Location.requestForegroundPermissionsAsync as jest.Mock<any>).mockResolvedValue({
      status: "denied",
    });

    const getSpy = jest.spyOn(axiosClient, "get").mockImplementation(async (url, config) => {
      if (url === "/locations/location-types") {
        return { data: [{ id: 1, name: "Villa", code: "VILLA" }] } as never;
      }
      if (url === "/services") {
        return {
          data: [
            { id: 1, name: "Wifi", isActive: true },
            { id: 2, name: "Hồ bơi", isActive: true },
          ],
        } as never;
      }
      if (url === "/locations") {
        return {
          data: {
            data: [
              {
                id: 50,
                name: "Villa Hồ Tây E2E",
                price: 900000,
                averageRating: 0,
                isFavourite: false,
                address: { fullAddress: "Tây Hồ, Hà Nội", lat: 21.06, lng: 105.82 },
              },
            ],
            meta: { page: 1, limit: 10, total: 1, totalPages: 1 },
          },
        } as never;
      }
      throw new Error(`Unexpected GET ${url} ${JSON.stringify(config?.params)}`);
    });
    const postSpy = jest.spyOn(axiosClient, "post");

    const qc = createTestQc();
    render(
      <QueryClientProvider client={qc}>
        <NavigationContainer>
          <Stack.Navigator initialRouteName="LocationList">
            <Stack.Screen name="LocationList" component={LocationListScreen} />
            <Stack.Screen name="Auth" component={StubSignIn} />
          </Stack.Navigator>
        </NavigationContainer>
      </QueryClientProvider>
    );

    expect(await screen.findByText("Villa Hồ Tây E2E")).toBeTruthy();

    fireEvent.press(screen.getByTestId("open-filter-modal-btn"));
    fireEvent.press(screen.getByText("Wifi"));
    fireEvent.press(screen.getByTestId("guest-plus-btn"));
    fireEvent.press(screen.getByText("Áp Dụng Bộ Lọc"));

    await waitFor(() => {
      expect(getSpy).toHaveBeenCalledWith(
        "/locations",
        expect.objectContaining({
          params: expect.objectContaining({
            serviceIds: "1",
            guestCount: 1,
          }),
        })
      );
    });

    // Wait for filtered list cards to load back, then test guest favorite tap -> redirect with 0 POST calls (Q-02=A)
    const heartBtn = await screen.findByTestId("location-card-heart-btn");
    fireEvent.press(heartBtn);
    expect(postSpy).not.toHaveBeenCalled();
    expect(await screen.findByText("E2E_SIGNIN_SCREEN")).toBeTruthy();

    // Map GPS denial banner & Mở Cài đặt
    const qcMap = createTestQc();
    render(
      <QueryClientProvider client={qcMap}>
        <NavigationContainer>
          <Stack.Navigator initialRouteName="MainTabs">
            <Stack.Screen name="MainTabs" component={MapScreen} />
          </Stack.Navigator>
        </NavigationContainer>
      </QueryClientProvider>
    );

    const gpsBtn = await screen.findByTestId("map-gps-btn");
    fireEvent.press(gpsBtn);
    expect(
      await screen.findByText(/Bạn đã từ chối quyền vị trí/)
    ).toBeTruthy();
    fireEvent.press(screen.getByText("Mở Cài đặt"));
    expect(openSettingsSpy).toHaveBeenCalledTimes(1);
    alertSpy.mockRestore();
    openSettingsSpy.mockRestore();
  });

  it("covers UC-03.2 inline video WebView + honest detail + owner guard and UC-03.3 availability check -> LocationBooking", async () => {
    act(() => {
      useAuthStore.setState({
        user: { id: 99, email: "guest@example.com", role: "USER" } as any,
        isAuthenticated: true,
        isLoading: false,
      });
    });

    jest.spyOn(axiosClient, "get").mockImplementation(async (url, config) => {
      if (url === "/locations/12") {
        return {
          data: {
            id: 12,
            name: "Pine Resort E2E",
            price: 1000000,
            nightlyPrice: 1000000,
            hourlyPrice: 200000,
            minHours: 2,
            bufferMinutes: 30,
            quantity: 3,
            averageRating: 0,
            isFavourite: false,
            isActive: true,
            isLocked: false,
            owner: { id: 5, fullName: "Lê Minh Host", phoneNumber: "090888999" },
            media: [{ id: 1, type: "VIDEO", url: "/uploads/tour.mp4" }],
            services: [],
          },
        } as never;
      }
      if (url === "/location-questions/location/12") {
        return {
          data: { data: [], meta: { page: 1, limit: 10, total: 0, totalPages: 0 } },
        } as never;
      }
      if (url === "/locations/12/related") {
        return { data: { data: [], meta: { page: 1, limit: 10, total: 0, totalPages: 1 } } } as never;
      }
      if (url === "/booking/available-rooms") {
        const qp = config?.params as Record<string, unknown> | undefined;
        return {
          data: {
            availableRooms: 3,
            bookingType: qp?.bookingType || "NIGHTLY",
            unitPrice: 1000000,
            durationUnits: 1,
            roomCount: qp?.roomCount ?? 1,
            estimatedTotal: 1000000,
            depositAmount: 150000,
          },
        } as never;
      }
      throw new Error(`Unexpected GET ${url}`);
    });

    const qc = createTestQc();
    render(
      <QueryClientProvider client={qc}>
        <NavigationContainer>
          <Stack.Navigator initialRouteName="LocationDetail">
            <Stack.Screen
              name="LocationDetail"
              component={LocationDetailScreen}
              initialParams={{ locationId: 12 }}
            />
            <Stack.Screen
              name="LocationBooking"
              component={StubLocationBooking as React.ComponentType<object>}
            />
          </Stack.Navigator>
        </NavigationContainer>
      </QueryClientProvider>
    );

    expect(await screen.findByText("Pine Resort E2E")).toBeTruthy();
    expect(screen.getByText("Chưa có đánh giá")).toBeTruthy();
    expect(screen.getByText(/Lê Minh Host/)).toBeTruthy();

    fireEvent.press(screen.getByTestId("video-slide-trigger-0"));
    expect(screen.getByTestId("inline-video-modal")).toBeTruthy();
    fireEvent.press(screen.getByTestId("close-video-modal-btn"));

    // The day after tomorrow, with its rooms already on show
    const [, , checkIn] = await screen.findAllByLabelText(/, còn 3 phòng$/);
    fireEvent.press(checkIn);
    expect(await screen.findByText("Còn 3 phòng cho cả kỳ")).toBeTruthy();
    expect(screen.getByText(/150\.000/)).toBeTruthy();

    fireEvent.press(screen.getByTestId("availability-book-btn"));
    expect(await screen.findByText("BOOKING_PREFILL:12:1")).toBeTruthy();
  });

  it("covers UC-03.5 wishlist unavailable card warning + enabled unfavourite + 'Khám phá ngay'", async () => {
    const alertSpy = jest.spyOn(Alert, "alert").mockImplementation(() => {});
    act(() => {
      useAuthStore.setState({
        user: { id: 1, email: "u@example.com", role: "USER" } as any,
        isAuthenticated: true,
        isLoading: false,
      });
    });

    let wishlistData = [
      {
        id: 77,
        name: "Locked Favorite Villa",
        price: 800000,
        averageRating: 0,
        isFavourite: true,
        isActive: false,
        isLocked: true,
      },
    ];

    jest.spyOn(axiosClient, "get").mockImplementation(async (url) => {
      if (url === "/locations") {
        return {
          data: {
            data: wishlistData,
            meta: { page: 1, limit: 10, total: wishlistData.length, totalPages: 1 },
          },
        } as never;
      }
      throw new Error(`Unexpected GET ${url}`);
    });

    jest.spyOn(axiosClient, "post").mockImplementation(async (url) => {
      if (url === "/locations/77/toggle-favourite") {
        wishlistData = [];
        return { data: { isFavourite: false } } as never;
      }
      throw new Error(`Unexpected POST ${url}`);
    });

    const qc = createTestQc();
    render(
      <QueryClientProvider client={qc}>
        <NavigationContainer>
          <Stack.Navigator initialRouteName="MainTabs">
            <Stack.Screen name="MainTabs" component={WishlistTabWrapper} />
            <Stack.Screen name="LocationDetail" component={LocationDetailScreen} />
          </Stack.Navigator>
        </NavigationContainer>
      </QueryClientProvider>
    );

    expect(await screen.findByText("Locked Favorite Villa")).toBeTruthy();
    expect(screen.getByText("Hiện không khả dụng")).toBeTruthy();

    fireEvent.press(screen.getByText("Locked Favorite Villa"));
    expect(alertSpy).toHaveBeenCalledWith(
      "Địa điểm không khả dụng",
      expect.any(String)
    );

    fireEvent.press(screen.getByTestId("location-card-heart-btn"));
    expect(await screen.findByText("Khám phá ngay")).toBeTruthy();
    fireEvent.press(screen.getByText("Khám phá ngay"));
    expect(await screen.findByText("E2E_HOME_TAB")).toBeTruthy();
    alertSpy.mockRestore();
  });
});
