import { describe, it, expect, jest, beforeEach } from "@jest/globals";
import { renderHook, act } from "@testing-library/react-native";
import * as Location from "expo-location";
import { useLocationMap } from "./useLocationMap";
import { useNearbyLocationsQuery } from "./useMapQueries";

jest.mock("expo-location", () => ({
  requestForegroundPermissionsAsync: jest.fn(),
  getCurrentPositionAsync: jest.fn(),
  Accuracy: { Balanced: 3 },
}));

jest.mock("./useMapQueries", () => ({
  useNearbyLocationsQuery: jest.fn(() => ({
    data: { data: [], meta: { page: 1, limit: 50, total: 0, totalPages: 1 } },
    isLoading: false,
    isFetching: false,
    isError: false,
    refetch: jest.fn(),
  })),
}));

jest.mock("../services/mapService", () => ({
  mapService: {
    searchPlaces: jest.fn(async () => []),
    reverseGeocode: jest.fn(async () => ({
      fullAddress: "Hà Nội, Việt Nam",
      province: "Hà Nội",
      district: "",
      country: "Việt Nam",
    })),
  },
}));

describe("useLocationMap", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("sets locationPermissionDenied=true when foreground location permission is denied and clears when granted", async () => {
    (Location.requestForegroundPermissionsAsync as jest.Mock<any>).mockResolvedValueOnce({
      status: "denied",
    });

    const { result } = renderHook(() => useLocationMap());

    await act(async () => {
      await result.current.requestCurrentLocation();
    });

    expect(result.current.locationPermissionDenied).toBe(true);

    (Location.requestForegroundPermissionsAsync as jest.Mock<any>).mockResolvedValueOnce({
      status: "granted",
    });
    (Location.getCurrentPositionAsync as jest.Mock<any>).mockResolvedValueOnce({
      coords: { latitude: 16.0544, longitude: 108.2022 },
    });

    await act(async () => {
      await result.current.requestCurrentLocation();
    });

    expect(result.current.locationPermissionDenied).toBe(false);
  });

  it("forwards full LocationRadiusSearchParam filters to useNearbyLocationsQuery", () => {
    const { result } = renderHook(() => useLocationMap());

    act(() => {
      result.current.setFilterParams({
        locationTypeId: 2,
        guestCount: 4,
        minPrice: 500000,
        maxPrice: 1000000,
        minArea: 50,
        maxArea: 100,
        serviceIds: [1, 3],
        sortBy: "price",
        sortOrder: "ASC",
      });
    });

    expect(useNearbyLocationsQuery).toHaveBeenLastCalledWith(
      expect.objectContaining({
        radiusKm: 5,
        locationTypeId: 2,
        guestCount: 4,
        minPrice: 500000,
        maxPrice: 1000000,
        minArea: 50,
        maxArea: 100,
        serviceIds: [1, 3],
        sortBy: "price",
        sortOrder: "ASC",
      })
    );
  });
});
