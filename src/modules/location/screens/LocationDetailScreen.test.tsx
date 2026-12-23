import { describe, it, expect, jest, beforeEach } from "@jest/globals";
import React from "react";
import { Alert, Linking, ScrollView } from "react-native";
import { fireEvent, render as renderUi, screen } from "@testing-library/react-native";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { LocationDetailScreen } from "./LocationDetailScreen";
import {
  useLocationDetailQuery,
  useRelatedLocationsQuery,
} from "../hooks/useLocationQueries";
import { useAuthStore } from "@/shared/stores/authStore";
import { questionService } from "../services/questionService";

jest.mock("../hooks/useLocationQueries", () => ({
  useLocationDetailQuery: jest.fn(),
  useRelatedLocationsQuery: jest.fn(),
}));

jest.mock("@/shared/hooks/useFavoriteAction", () => ({
  useFavoriteAction: () => ({
    toggleFavorite: jest.fn(),
    isPending: false,
  }),
}));

jest.mock("@/shared/stores/authStore", () => ({
  useAuthStore: jest.fn(),
}));

jest.mock("react-native-webview", () => ({
  WebView: () => null,
}));

jest.mock("../components/AmenitiesGrid", () => ({
  AmenitiesGrid: () => null,
}));

jest.mock("../components/LocationCard", () => ({
  LocationCard: () => null,
}));

const render = (ui: React.ReactElement) =>
  renderUi(
    <QueryClientProvider
      client={new QueryClient({ defaultOptions: { queries: { gcTime: 0 } } })}
    >
      {ui}
    </QueryClientProvider>
  );

const mockNavigation = {
  goBack: jest.fn(),
  navigate: jest.fn(),
  push: jest.fn(),
} as any;

describe("LocationDetailScreen", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    jest.spyOn(questionService, "getLocationQuestions").mockResolvedValue({
      data: [],
      meta: { page: 1, limit: 10, total: 0, totalPages: 0 },
    });
    (useAuthStore as unknown as jest.Mock<any>).mockReturnValue({
      user: { id: 99, role: "USER" },
      isAuthenticated: true,
    });
    (useRelatedLocationsQuery as jest.Mock<any>).mockReturnValue({
      data: { data: [] },
    });
  });

  it("renders honest rating ('Chưa có đánh giá'), real host, quantity, and hourly/nightly rules with no fake defaults", () => {
    (useLocationDetailQuery as jest.Mock<any>).mockReturnValue({
      isLoading: false,
      isError: false,
      data: {
        id: 12,
        name: "Dalat Pine Villa",
        description: "Quiet villa",
        price: 1200000,
        priceUnit: "đêm",
        hourlyPrice: 200000,
        nightlyPrice: 1200000,
        minHours: 2,
        bufferMinutes: 30,
        quantity: 4,
        area: 120,
        maxGuestCount: 8,
        averageRating: 0,
        reviewCount: undefined,
        isFavourite: false,
        isActive: true,
        isLocked: false,
        owner: {
          id: 5,
          fullName: "Trần Thị Minh",
          avatarUrl: "/uploads/host.jpg",
        },
        address: { fullAddress: "Đà Lạt, Lâm Đồng" },
        type: { id: 2, name: "Villa", code: "VILLA" },
        media: [],
        services: [],
      },
    });

    render(
      <LocationDetailScreen
        navigation={mockNavigation}
        route={{
          key: "LocationDetail",
          name: "LocationDetail",
          params: { locationId: 12 },
        }}
      />
    );

    expect(screen.getByText("Chưa có đánh giá")).toBeTruthy();
    expect(screen.queryByText("5.0")).toBeNull();
    expect(screen.queryByText("(24 đánh giá)")).toBeNull();
    expect(screen.queryByText(/Nguyễn Văn Chủ/)).toBeNull();
    expect(screen.queryByText(/Superhost/)).toBeNull();

    expect(screen.getByText(/Trần Thị Minh/)).toBeTruthy();
    expect(screen.getByText(/72 giờ trước giờ nhận phòng/)).toBeTruthy();
    expect(screen.getByText("Hỏi đáp với chủ phòng")).toBeTruthy();
    expect(screen.getByText("4 phòng")).toBeTruthy();
    expect(screen.getByText(/Tối thiểu 2 giờ/)).toBeTruthy();
  });

  it("prices an hourly-only place per hour and never opens the nightly booking", () => {
    (useLocationDetailQuery as jest.Mock<any>).mockReturnValue({
      isLoading: false,
      isError: false,
      data: {
        id: 12,
        name: "Phòng họp",
        price: 150000,
        priceUnit: "VND/giờ",
        hourlyPrice: 150000,
        nightlyPrice: null,
        isActive: true,
        isLocked: false,
        owner: { id: 5, fullName: "Chủ" },
        address: null,
        type: null,
        media: [],
        services: [],
      },
    });
    render(
      <LocationDetailScreen
        navigation={mockNavigation}
        route={{
          key: "LocationDetail",
          name: "LocationDetail",
          params: { locationId: 12 },
        }}
      />
    );
    expect(screen.getByText("Giá mỗi giờ")).toBeTruthy();
    expect(screen.queryByText("Giá theo đêm")).toBeNull();
    expect(screen.queryByText(/\/ đêm/)).toBeNull();

    fireEvent(screen.getByTestId("detail-availability"), "layout", {
      nativeEvent: { layout: { y: 640 } },
    });
    fireEvent.press(screen.getByText("Chọn giờ thuê"));
    const scroll = screen.UNSAFE_getAllByType(ScrollView)[0].instance as any;
    expect(scroll.scrollTo).toHaveBeenCalledWith({ y: 640 });
    expect(mockNavigation.navigate).not.toHaveBeenCalled();
  });

  it("blocks self-booking when owner.id equals authenticated user.id", () => {
    (useAuthStore as unknown as jest.Mock<any>).mockReturnValue({
      user: { id: 5, role: "OWNER" },
      isAuthenticated: true,
    });
    (useLocationDetailQuery as jest.Mock<any>).mockReturnValue({
      isLoading: false,
      isError: false,
      data: {
        id: 12,
        name: "My Villa",
        price: 1000000,
        averageRating: 4.5,
        reviewCount: 2,
        isActive: true,
        isLocked: false,
        owner: { id: 5, fullName: "Chính Chủ" },
        address: null,
        type: null,
        media: [],
        services: [],
      },
    });

    render(
      <LocationDetailScreen
        navigation={mockNavigation}
        route={{
          key: "LocationDetail",
          name: "LocationDetail",
          params: { locationId: 12 },
        }}
      />
    );

    expect(screen.getByText(/Đây là chỗ ở của bạn/)).toBeTruthy();
    const bookBtn = screen.getByTestId("detail-book-now-btn");
    expect(bookBtn.props.accessibilityState?.disabled).toBe(true);
    fireEvent.press(bookBtn);
    expect(mockNavigation.navigate).not.toHaveBeenCalledWith(
      "LocationBooking",
      expect.anything()
    );
  });

  it("renders 404/unavailable view with 'Địa điểm hiện không khả dụng' and 'Quay lại'", () => {
    (useLocationDetailQuery as jest.Mock<any>).mockReturnValue({
      isLoading: false,
      isError: true,
      error: { response: { status: 404 } },
      data: undefined,
    });

    render(
      <LocationDetailScreen
        navigation={mockNavigation}
        route={{
          key: "LocationDetail",
          name: "LocationDetail",
          params: { locationId: 999 },
        }}
      />
    );

    expect(screen.getByText("Địa điểm hiện không khả dụng")).toBeTruthy();
    fireEvent.press(screen.getByText("Quay lại"));
    expect(mockNavigation.goBack).toHaveBeenCalledTimes(1);
  });

  const nightlyOnly = {
    id: 12,
    name: "Resort",
    price: 1200000,
    hourlyPrice: null,
    nightlyPrice: 1200000,
    minHours: 1,
    isActive: true,
    isLocked: false,
    owner: { id: 5, fullName: "Chủ" },
    address: null,
    type: null,
    media: [],
    services: [],
  };
  const renderNightlyOnly = (overrides = {}) => {
    (useLocationDetailQuery as jest.Mock<any>).mockReturnValue({
      isLoading: false,
      isError: false,
      data: { ...nightlyOnly, ...overrides },
    });
    render(
      <LocationDetailScreen
        navigation={mockNavigation}
        route={{
          key: "LocationDetail",
          name: "LocationDetail",
          params: { locationId: 12 },
        }}
      />
    );
  };

  it("hides the minimum hours when the place has no hourly rental", () => {
    renderNightlyOnly();
    expect(screen.getByText("Giá theo đêm")).toBeTruthy();
    expect(screen.queryByText("Thời gian thuê tối thiểu")).toBeNull();
  });

  it.each([
    ["booking", () => screen.getByTestId("detail-book-now-btn")],
    ["asking the host", () => screen.getByText("Hỏi chủ phòng")],
  ])("asks guests to sign in before %s", (_action, button) => {
    (useAuthStore as unknown as jest.Mock<any>).mockReturnValue({
      user: null,
      isAuthenticated: false,
    });
    const alertSpy = jest.spyOn(Alert, "alert").mockImplementation(() => {});
    renderNightlyOnly();
    fireEvent.press(button());

    expect(mockNavigation.navigate).not.toHaveBeenCalled();
    expect(alertSpy).toHaveBeenCalledTimes(1);
    const buttons = alertSpy.mock.calls[0][2];
    buttons?.find((b) => b.text === "Đăng nhập")?.onPress?.();
    expect(mockNavigation.navigate).toHaveBeenCalledWith("Auth", {
      screen: "SignIn",
    });
  });

  it.each([
    [
      { fullAddress: "Đà Lạt", lat: 11.94, lng: 108.45 },
      `${encodeURIComponent("Nhà A/B & C")}/@11.94,108.45,17z`,
    ],
    [
      { fullAddress: "12 Trần Phú, Đà Lạt" },
      encodeURIComponent("12 Trần Phú, Đà Lạt"),
    ],
  ])("opens the place in Google Maps, not the in-app map", (address, path) => {
    const open = jest.spyOn(Linking, "openURL").mockResolvedValue(true);
    renderNightlyOnly({ name: "Nhà A/B & C", address });
    fireEvent.press(screen.getByText("Xem bản đồ"));

    expect(open).toHaveBeenCalledWith(
      `https://www.google.com/maps/search/${path}`
    );
    expect(mockNavigation.navigate).not.toHaveBeenCalled();
  });
});
