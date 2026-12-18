import { describe, it, expect, jest, beforeEach } from "@jest/globals";
import React from "react";
import { Alert } from "react-native";
import { fireEvent, render, screen } from "@testing-library/react-native";
import { WishlistScreen } from "./WishlistScreen";
import { useAuthStore } from "@/shared/stores/authStore";
import { useInfiniteLocationsQuery } from "@/modules/location/hooks/useLocationQueries";

const mockNavigate = jest.fn();
const mockToggleFavorite = jest.fn();

jest.mock("@react-navigation/native", () => ({
  useNavigation: () => ({ navigate: mockNavigate }),
}));

jest.mock("@/shared/stores/authStore", () => ({
  useAuthStore: jest.fn(),
}));

jest.mock("@/modules/location/hooks/useLocationQueries", () => ({
  useInfiniteLocationsQuery: jest.fn(),
}));

jest.mock(
  "@/shared/hooks/useFavoriteAction",
  () => ({
    useFavoriteAction: () => ({
      toggleFavorite: mockToggleFavorite,
      isPending: false,
    }),
  }),
  { virtual: true }
);

describe("WishlistScreen", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("disables wishlist query for guests and renders login prompt", () => {
    (useAuthStore as unknown as jest.Mock<any>).mockReturnValue({
      isAuthenticated: false,
    });
    (useInfiniteLocationsQuery as jest.Mock<any>).mockReturnValue({
      data: undefined,
      isLoading: false,
      isError: false,
      isRefetching: false,
      refetch: jest.fn(),
      fetchNextPage: jest.fn(),
      hasNextPage: false,
      isFetchingNextPage: false,
    });

    render(<WishlistScreen />);

    expect(useInfiniteLocationsQuery).toHaveBeenCalledWith(
      { isFavourite: true, limit: 10 },
      { enabled: false }
    );
    expect(screen.getByText("Đăng nhập ngay")).toBeTruthy();
  });

  it("badges unavailable saved favourites, warns on tap instead of navigating, and keeps unfavourite enabled", () => {
    const alertSpy = jest.spyOn(Alert, "alert").mockImplementation(() => {});
    (useAuthStore as unknown as jest.Mock<any>).mockReturnValue({
      isAuthenticated: true,
    });
    (useInfiniteLocationsQuery as jest.Mock<any>).mockReturnValue({
      data: {
        pages: [
          {
            data: [
              {
                id: 88,
                name: "Closed Villa",
                price: 1200000,
                averageRating: 0,
                isFavourite: true,
                isActive: false,
                isLocked: false,
              },
            ],
            meta: { page: 1, limit: 10, total: 1, totalPages: 1 },
          },
        ],
      },
      isLoading: false,
      isError: false,
      isRefetching: false,
      refetch: jest.fn(),
      fetchNextPage: jest.fn(),
      hasNextPage: false,
      isFetchingNextPage: false,
    });

    render(<WishlistScreen />);

    expect(screen.getByText("Hiện không khả dụng")).toBeTruthy();

    fireEvent.press(screen.getByText("Closed Villa"));
    expect(alertSpy).toHaveBeenCalledWith(
      "Địa điểm không khả dụng",
      expect.stringContaining("ngừng hoạt động")
    );
    expect(mockNavigate).not.toHaveBeenCalled();

    fireEvent.press(screen.getByTestId("location-card-heart-btn"));
    expect(mockToggleFavorite).toHaveBeenCalledWith(88);
    alertSpy.mockRestore();
  });

  it("renders 'Khám phá ngay' empty CTA and 'Thử lại' on error", () => {
    const refetch = jest.fn();
    (useAuthStore as unknown as jest.Mock<any>).mockReturnValue({
      isAuthenticated: true,
    });
    (useInfiniteLocationsQuery as jest.Mock<any>).mockReturnValue({
      data: undefined,
      isLoading: false,
      isError: true,
      error: new Error("Network Error"),
      isRefetching: false,
      refetch,
      fetchNextPage: jest.fn(),
      hasNextPage: false,
      isFetchingNextPage: false,
    });

    render(<WishlistScreen />);
    fireEvent.press(screen.getByText("Thử lại"));
    expect(refetch).toHaveBeenCalledTimes(1);

    (useInfiniteLocationsQuery as jest.Mock<any>).mockReturnValue({
      data: { pages: [{ data: [], meta: { page: 1, limit: 10, total: 0, totalPages: 1 } }] },
      isLoading: false,
      isError: false,
      isRefetching: false,
      refetch,
      fetchNextPage: jest.fn(),
      hasNextPage: false,
      isFetchingNextPage: false,
    });

    render(<WishlistScreen />);
    fireEvent.press(screen.getByText("Khám phá ngay"));
    expect(mockNavigate).toHaveBeenCalledWith("MainTabs", { screen: "HomeTab" });
  });
});
