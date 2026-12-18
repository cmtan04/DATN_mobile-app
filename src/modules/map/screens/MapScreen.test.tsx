import { describe, it, expect, jest, beforeEach } from "@jest/globals";
import React from "react";
import { Linking } from "react-native";
import { fireEvent, render, screen } from "@testing-library/react-native";
import { MapScreen } from "./MapScreen";
import { useLocationMap } from "../hooks/useLocationMap";
import {
  useMapLocationTypesQuery,
  useMapServicesQuery,
} from "../hooks/useMapQueries";

jest.mock("@react-navigation/native", () => ({
  useNavigation: () => ({ navigate: jest.fn() }),
  useRoute: () => ({ params: {} }),
}));

jest.mock("../hooks/useLocationMap", () => ({
  useLocationMap: jest.fn(),
}));

jest.mock("../hooks/useMapQueries", () => ({
  useMapLocationTypesQuery: jest.fn(),
  useMapServicesQuery: jest.fn(),
}));

jest.mock("@/shared/hooks/useFavoriteAction", () => ({
  useFavoriteAction: () => ({
    toggleFavorite: jest.fn(),
    isPending: false,
  }),
}));

jest.mock("../components/LeafletMapView", () => ({
  LeafletMapView: () => null,
}));

jest.mock("../components/MapPreviewCard", () => ({
  MapPreviewCard: () => null,
}));

describe("MapScreen", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    (useMapLocationTypesQuery as jest.Mock<any>).mockReturnValue({
      data: [{ id: 1, name: "Homestay", code: "HOMESTAY" }],
    });
    (useMapServicesQuery as jest.Mock<any>).mockReturnValue({
      data: [{ id: 5, name: "Wifi", isActive: true }],
    });
  });

  it("renders GPS permission-denied banner with 'Mở Cài đặt' button and opens settings", () => {
    const openSettingsSpy = jest
      .spyOn(Linking, "openSettings")
      .mockResolvedValue();

    (useLocationMap as jest.Mock<any>).mockReturnValue({
      center: { lat: 21.0285, lng: 105.8542 },
      addressLabel: "Hà Nội",
      radiusKm: 10,
      setRadiusKm: jest.fn(),
      filterParams: {},
      setFilterParams: jest.fn(),
      locations: [],
      markers: [],
      totalCount: 0,
      selectedLocationId: null,
      setSelectedLocationId: jest.fn(),
      selectedLocation: null,
      isLoading: false,
      isFetching: false,
      searchQuery: "",
      setSearchQuery: jest.fn(),
      searchResults: [],
      isSearching: false,
      isDropdownOpen: false,
      setIsDropdownOpen: jest.fn(),
      isLocatingGps: false,
      locationPermissionDenied: true,
      handleSelectSearchResult: jest.fn(),
      handleFocusSearch: jest.fn(),
      handleClearSearch: jest.fn(),
      requestCurrentLocation: jest.fn(),
      resolveCoordinateAddress: jest.fn(),
      handleCycleLocation: jest.fn(),
    });

    render(<MapScreen />);

    expect(screen.getByText(/Bạn đã từ chối quyền vị trí/)).toBeTruthy();
    fireEvent.press(screen.getByText("Mở Cài đặt"));
    expect(openSettingsSpy).toHaveBeenCalledTimes(1);
    openSettingsSpy.mockRestore();
  });

  it("opens shared LocationFilterModal and updates map filters", () => {
    const setFilterParams = jest.fn();
    (useLocationMap as jest.Mock<any>).mockReturnValue({
      center: { lat: 21.0285, lng: 105.8542 },
      addressLabel: "Hà Nội",
      radiusKm: 10,
      setRadiusKm: jest.fn(),
      filterParams: {},
      setFilterParams,
      locations: [],
      markers: [],
      totalCount: 0,
      selectedLocationId: null,
      setSelectedLocationId: jest.fn(),
      selectedLocation: null,
      isLoading: false,
      isFetching: false,
      searchQuery: "",
      setSearchQuery: jest.fn(),
      searchResults: [],
      isSearching: false,
      isDropdownOpen: false,
      setIsDropdownOpen: jest.fn(),
      isLocatingGps: false,
      locationPermissionDenied: false,
      handleSelectSearchResult: jest.fn(),
      handleFocusSearch: jest.fn(),
      handleClearSearch: jest.fn(),
      requestCurrentLocation: jest.fn(),
      resolveCoordinateAddress: jest.fn(),
      handleCycleLocation: jest.fn(),
    });

    render(<MapScreen />);

    fireEvent.press(screen.getByTestId("map-open-filter-btn"));
    fireEvent.press(screen.getByText("Wifi"));
    fireEvent.press(screen.getByText("Áp Dụng Bộ Lọc"));

    expect(setFilterParams).toHaveBeenCalledWith(
      expect.objectContaining({
        serviceIds: [5],
      })
    );
  });
});
