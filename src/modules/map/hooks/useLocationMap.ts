import { useState, useEffect, useRef, useMemo, useCallback } from "react";
import * as Location from "expo-location";
import {
  DEFAULT_MAP_ADDRESS,
  DEFAULT_MAP_CENTER,
  DEFAULT_RADIUS_KM,
  MAP_SEARCH_DEBOUNCE_MS,
  POPULAR_VIETNAM_PLACES,
} from "../constants";
import { LocationFilterParams } from "@/shared/types/location";
import { LocationSearchResult, MapCoordinates } from "../types";
import { mapService } from "../services/mapService";
import { useNearbyLocationsQuery } from "./useMapQueries";
import { extractValidMarkers } from "../utils/mapUtils";

export interface UseLocationMapOptions {
  initialLat?: number;
  initialLng?: number;
  initialTitle?: string;
  initialLocationId?: number;
}

export const useLocationMap = (options?: UseLocationMapOptions) => {
  const hasCustomInitial =
    Number.isFinite(options?.initialLat) &&
    Number.isFinite(options?.initialLng);

  const [center, setCenter] = useState<MapCoordinates>(() =>
    hasCustomInitial
      ? { lat: options!.initialLat!, lng: options!.initialLng! }
      : DEFAULT_MAP_CENTER
  );

  const [addressLabel, setAddressLabel] = useState<string>(
    options?.initialTitle || DEFAULT_MAP_ADDRESS
  );

  const [radiusKm, setRadiusKm] = useState<number>(DEFAULT_RADIUS_KM);
  const [filterParams, setFilterParams] = useState<LocationFilterParams>({});
  const [selectedLocationId, setSelectedLocationId] = useState<number | null>(
    options?.initialLocationId ?? null
  );

  // State cho ô tìm kiếm địa chỉ
  const [searchQuery, setSearchQuery] = useState<string>(
    options?.initialTitle || ""
  );
  const [searchResults, setSearchResults] = useState<LocationSearchResult[]>(
    []
  );
  const [isSearching, setIsSearching] = useState<boolean>(false);
  const [isDropdownOpen, setIsDropdownOpen] = useState<boolean>(false);
  const [isLocatingGps, setIsLocatingGps] = useState<boolean>(false);
  const [locationPermissionDenied, setLocationPermissionDenied] =
    useState<boolean>(false);

  const skipNextDebounceRef = useRef<boolean>(Boolean(options?.initialTitle));
  const reverseAbortRef = useRef<AbortController | null>(null);

  // Đồng bộ khi route params từ LocationDetail truyền tọa độ mới vào MapTab
  useEffect(() => {
    if (
      Number.isFinite(options?.initialLat) &&
      Number.isFinite(options?.initialLng)
    ) {
      setCenter({ lat: options!.initialLat!, lng: options!.initialLng! });
      if (options?.initialTitle) {
        skipNextDebounceRef.current = true;
        setSearchQuery(options.initialTitle);
        setAddressLabel(options.initialTitle);
      }
      if (options?.initialLocationId) {
        setSelectedLocationId(options.initialLocationId);
      }
    }
  }, [
    options?.initialLat,
    options?.initialLng,
    options?.initialTitle,
    options?.initialLocationId,
  ]);

  // Debounced Autocomplete Search
  useEffect(() => {
    if (skipNextDebounceRef.current) {
      skipNextDebounceRef.current = false;
      return;
    }

    const trimmed = searchQuery.trim();
    if (trimmed.length < 2) {
      setSearchResults([]);
      setIsSearching(false);
      return;
    }

    const controller = new AbortController();
    const timer = setTimeout(async () => {
      try {
        setIsSearching(true);
        const results = await mapService.searchPlaces(
          trimmed,
          controller.signal
        );
        setSearchResults(results);
        setIsDropdownOpen(true);
      } catch (err) {
        if (!(err instanceof Error && err.name === "AbortError")) {
          setSearchResults([]);
        }
      } finally {
        setIsSearching(false);
      }
    }, MAP_SEARCH_DEBOUNCE_MS);

    return () => {
      controller.abort();
      clearTimeout(timer);
    };
  }, [searchQuery]);

  // Giải mã tọa độ khi chạm trên bản đồ hoặc lấy GPS
  const resolveCoordinateAddress = useCallback(async (coords: MapCoordinates) => {
    setCenter(coords);
    setAddressLabel(`${coords.lat.toFixed(4)}, ${coords.lng.toFixed(4)}`);

    if (reverseAbortRef.current) {
      reverseAbortRef.current.abort();
    }
    const controller = new AbortController();
    reverseAbortRef.current = controller;

    try {
      const resolved = await mapService.reverseGeocode(
        coords,
        controller.signal
      );
      setAddressLabel(resolved.fullAddress);
      skipNextDebounceRef.current = true;
      setSearchQuery(resolved.fullAddress);
    } catch {
      // Giữ nguyên tọa độ nếu lỗi mạng
    }
  }, []);

  // Chọn một địa điểm từ dropdown gợi ý
  const handleSelectSearchResult = useCallback(
    (item: LocationSearchResult) => {
      setCenter(item.position);
      setAddressLabel(item.displayName);
      skipNextDebounceRef.current = true;
      setSearchQuery(item.displayName);
      setIsDropdownOpen(false);
      setSelectedLocationId(null);
    },
    []
  );

  // Mở danh sách địa danh phổ biến khi bấm vào ô tìm kiếm trống
  const handleFocusSearch = useCallback(() => {
    if (searchQuery.trim().length < 2) {
      setSearchResults(POPULAR_VIETNAM_PLACES.slice(0, 6));
    }
    setIsDropdownOpen(true);
  }, [searchQuery]);

  const handleClearSearch = useCallback(() => {
    skipNextDebounceRef.current = true;
    setSearchQuery("");
    setSearchResults(POPULAR_VIETNAM_PLACES.slice(0, 6));
    setIsDropdownOpen(false);
  }, []);

  // Định vị GPS hiện tại của thiết bị
  const requestCurrentLocation = useCallback(async () => {
    try {
      setIsLocatingGps(true);
      setIsDropdownOpen(false);
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== "granted") {
        setLocationPermissionDenied(true);
        await resolveCoordinateAddress(DEFAULT_MAP_CENTER);
        return;
      }

      setLocationPermissionDenied(false);
      const pos = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      });

      await resolveCoordinateAddress({
        lat: pos.coords.latitude,
        lng: pos.coords.longitude,
      });
      setSelectedLocationId(null);
    } catch {
      await resolveCoordinateAddress(DEFAULT_MAP_CENTER);
    } finally {
      setIsLocatingGps(false);
    }
  }, [resolveCoordinateAddress]);

  // Query danh sách homestay trong bán kính
  const {
    data: nearbyResponse,
    isLoading,
    isFetching,
    isError,
    refetch,
  } = useNearbyLocationsQuery({
    lat: center.lat,
    lng: center.lng,
    radiusKm,
    keyword: filterParams.keyword,
    locationTypeId: filterParams.locationTypeId,
    guestCount: filterParams.guestCount,
    minPrice: filterParams.minPrice,
    maxPrice: filterParams.maxPrice,
    minArea: filterParams.minArea,
    maxArea: filterParams.maxArea,
    serviceIds: filterParams.serviceIds,
    sortBy: filterParams.sortBy,
    sortOrder: filterParams.sortOrder,
  });

  const locations = useMemo(
    () => nearbyResponse?.data ?? [],
    [nearbyResponse?.data]
  );

  const markers = useMemo(() => extractValidMarkers(locations), [locations]);

  const selectedLocation = useMemo(
    () =>
      locations.find((item) => item.id === selectedLocationId) ?? null,
    [locations, selectedLocationId]
  );

  // Chuyển qua lại giữa các homestay trên bản đồ
  const handleCycleLocation = useCallback(
    (direction: "prev" | "next") => {
      if (locations.length === 0) return;
      const currentIndex = locations.findIndex(
        (item) => item.id === selectedLocationId
      );
      if (currentIndex === -1) {
        setSelectedLocationId(locations[0].id);
        return;
      }
      const nextIndex =
        direction === "next"
          ? (currentIndex + 1) % locations.length
          : (currentIndex - 1 + locations.length) % locations.length;
      const target = locations[nextIndex];
      setSelectedLocationId(target.id);
    },
    [locations, selectedLocationId]
  );

  return {
    center,
    addressLabel,
    radiusKm,
    setRadiusKm,
    filterParams,
    setFilterParams,
    locations,
    markers,
    totalCount: nearbyResponse?.meta?.total ?? locations.length,
    selectedLocationId,
    setSelectedLocationId,
    selectedLocation,
    isLoading,
    isFetching,
    isError,
    refetch,
    // Search & GPS
    searchQuery,
    setSearchQuery,
    searchResults,
    isSearching,
    isDropdownOpen,
    setIsDropdownOpen,
    isLocatingGps,
    locationPermissionDenied,
    handleSelectSearchResult,
    handleFocusSearch,
    handleClearSearch,
    requestCurrentLocation,
    resolveCoordinateAddress,
    handleCycleLocation,
  };
};
