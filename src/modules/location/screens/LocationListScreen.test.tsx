import { describe, it, expect, jest, beforeEach } from "@jest/globals";
import React from "react";
import { fireEvent, render, screen } from "@testing-library/react-native";
import { LocationListScreen } from "./LocationListScreen";
import {
  useInfiniteLocationsQuery,
  useLocationTypesQuery,
  useServicesQuery,
} from "../hooks/useLocationQueries";

jest.mock("../hooks/useLocationQueries", () => ({
  useInfiniteLocationsQuery: jest.fn(),
  useLocationTypesQuery: jest.fn(),
  useServicesQuery: jest.fn(),
}));

jest.mock("@/shared/hooks/useFavoriteAction", () => ({
  useFavoriteAction: () => ({
    toggleFavorite: jest.fn(),
    isPending: false,
  }),
}));

const mockNavigation = {
  goBack: jest.fn(),
  navigate: jest.fn(),
} as any;

describe("LocationListScreen", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    (useLocationTypesQuery as jest.Mock<any>).mockReturnValue({
      data: [{ id: 1, name: "Homestay", code: "HOMESTAY" }],
    });
    (useServicesQuery as jest.Mock<any>).mockReturnValue({
      data: [
        { id: 1, name: "Wifi", isActive: true },
        { id: 2, name: "Bãi đỗ xe", isActive: true },
      ],
    });
  });

  it("applies serviceIds, guestCount, minArea/maxArea filters and clears active pills", () => {
    (useInfiniteLocationsQuery as jest.Mock<any>).mockReturnValue({
      data: {
        pages: [
          {
            data: [],
            meta: { page: 1, limit: 10, total: 0, totalPages: 1 },
          },
        ],
      },
      isLoading: false,
      isError: false,
      isFetchingNextPage: false,
      hasNextPage: false,
      fetchNextPage: jest.fn(),
      refetch: jest.fn(),
      isRefetching: false,
    });

    render(
      <LocationListScreen
        navigation={mockNavigation}
        route={{ key: "LocationList", name: "LocationList", params: undefined }}
      />
    );

    fireEvent.press(screen.getByTestId("open-filter-modal-btn"));
    fireEvent.press(screen.getByText("Wifi"));
    fireEvent.press(screen.getByText("50 - 100 m²"));
    fireEvent.press(screen.getByTestId("guest-plus-btn"));
    fireEvent.press(screen.getByText("Áp Dụng Bộ Lọc"));

    expect(useInfiniteLocationsQuery).toHaveBeenLastCalledWith(
      expect.objectContaining({
        serviceIds: [1],
        guestCount: 1,
        minArea: 50,
        maxArea: 100,
      })
    );
    expect(screen.getByText("1 khách")).toBeTruthy();
    expect(screen.getByText("Wifi")).toBeTruthy();
  });

  it("shows error state with 'Thử lại' button and refetches on press", () => {
    const refetch = jest.fn();
    (useInfiniteLocationsQuery as jest.Mock<any>).mockReturnValue({
      data: undefined,
      isLoading: false,
      isError: true,
      error: new Error("Network Error"),
      isFetchingNextPage: false,
      hasNextPage: false,
      fetchNextPage: jest.fn(),
      refetch,
      isRefetching: false,
    });

    render(
      <LocationListScreen
        navigation={mockNavigation}
        route={{ key: "LocationList", name: "LocationList", params: undefined }}
      />
    );

    const retryBtn = screen.getByText("Thử lại");
    expect(retryBtn).toBeTruthy();
    fireEvent.press(retryBtn);
    expect(refetch).toHaveBeenCalledTimes(1);
  });
});
