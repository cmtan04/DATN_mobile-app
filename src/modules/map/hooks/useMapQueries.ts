import { useQuery } from "@tanstack/react-query";
import {
  LOCATION_CATALOG_KEYS,
  locationCatalog,
  normalizeLocationFilters,
} from "@/shared/api/locationCatalog";
import { LocationRadiusSearchParam } from "@/shared/types/location";
import { mapService } from "../services/mapService";

export const mapKeys = {
  all: ["map"] as const,
  nearby: (params: LocationRadiusSearchParam) =>
    [...mapKeys.all, "nearby", normalizeLocationFilters(params)] as const,
};

export const useNearbyLocationsQuery = (params: LocationRadiusSearchParam) => {
  const normalized = normalizeLocationFilters(params) ?? params;

  return useQuery({
    queryKey: mapKeys.nearby(normalized),
    queryFn: () =>
      mapService.getNearbyLocations({
        ...normalized,
        page: normalized.page ?? 1,
        limit: normalized.limit ?? 50,
      }),
    enabled:
      Number.isFinite(params.lat) &&
      Number.isFinite(params.lng) &&
      params.radiusKm > 0,
    staleTime: 1000 * 60 * 3, // 3 phút
  });
};

export const useMapLocationTypesQuery = () => {
  return useQuery({
    queryKey: LOCATION_CATALOG_KEYS.types(),
    queryFn: () => locationCatalog.getLocationTypes(),
    staleTime: 1000 * 60 * 60,
  });
};

export const useMapServicesQuery = () => {
  return useQuery({
    queryKey: LOCATION_CATALOG_KEYS.services(),
    queryFn: () => locationCatalog.getServices(),
    staleTime: 1000 * 60 * 30,
  });
};
