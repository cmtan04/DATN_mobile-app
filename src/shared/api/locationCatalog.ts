import { axiosClient } from "@/shared/api/axiosClient";
import {
  GetLocationsQuery,
  GetLocationsResponse,
  LocationFilterParams,
  LocationType,
  ServiceCatalogItem,
  ToggleFavoriteResponse,
} from "@/shared/types/location";

export const normalizeServiceIds = (
  serviceIds?: number[] | string
): number[] | undefined => {
  if (!serviceIds) {
    return undefined;
  }

  const rawValues = Array.isArray(serviceIds)
    ? serviceIds
    : serviceIds.split(",").map((part) => Number(part.trim()));

  const unique = Array.from(
    new Set(
      rawValues.filter(
        (id) => typeof id === "number" && Number.isInteger(id) && id > 0
      )
    )
  ).sort((a, b) => a - b);

  return unique.length > 0 ? unique : undefined;
};

export const normalizeLocationFilters = <
  T extends LocationFilterParams | GetLocationsQuery
>(
  params?: T
): T | undefined => {
  if (!params) {
    return undefined;
  }

  const cleanedEntries = Object.entries(params).filter(([, value]) => {
    if (value === undefined || value === null) return false;
    if (typeof value === "string" && value.trim() === "") return false;
    if (Array.isArray(value) && value.length === 0) return false;
    return true;
  });

  const normalized = Object.fromEntries(cleanedEntries) as Record<
    string,
    unknown
  >;

  const normalizedServices = normalizeServiceIds(
    params.serviceIds as number[] | string | undefined
  );
  if (normalizedServices) {
    normalized.serviceIds = normalizedServices;
  } else {
    delete normalized.serviceIds;
  }

  return normalized as T;
};

export const toLocationQueryParams = (
  params?: LocationFilterParams | GetLocationsQuery
): Record<string, unknown> | undefined => {
  const normalized = normalizeLocationFilters(params);
  if (!normalized) {
    return undefined;
  }

  const query: Record<string, unknown> = { ...normalized };
  if (Array.isArray(normalized.serviceIds) && normalized.serviceIds.length > 0) {
    query.serviceIds = normalized.serviceIds.join(",");
  }

  return query;
};

export const LOCATION_CATALOG_KEYS = {
  all: ["locations"] as const,
  lists: () => [...LOCATION_CATALOG_KEYS.all, "list"] as const,
  list: (params?: LocationFilterParams | GetLocationsQuery) =>
    [...LOCATION_CATALOG_KEYS.lists(), normalizeLocationFilters(params)] as const,
  infinite: (params?: LocationFilterParams | GetLocationsQuery) =>
    [
      ...LOCATION_CATALOG_KEYS.all,
      "infinite",
      normalizeLocationFilters(params),
    ] as const,
  details: () => [...LOCATION_CATALOG_KEYS.all, "detail"] as const,
  detail: (id: number) => [...LOCATION_CATALOG_KEYS.details(), id] as const,
  related: (id: number) => [...LOCATION_CATALOG_KEYS.all, "related", id] as const,
  types: () => [...LOCATION_CATALOG_KEYS.all, "types"] as const,
  services: () => ["services", "active"] as const,
};

export const locationCatalog = {
  getLocations: async (
    params?: LocationFilterParams | GetLocationsQuery
  ): Promise<GetLocationsResponse> => {
    const response = await axiosClient.get<GetLocationsResponse>("/locations", {
      // The server rejects the list without page and limit
      params: { page: 1, limit: 10, ...toLocationQueryParams(params) },
    });
    return response.data;
  },

  getLocationTypes: async (): Promise<LocationType[]> => {
    const response = await axiosClient.get<LocationType[]>(
      "/locations/location-types"
    );
    return response.data.filter((type) => type.isActive !== false);
  },

  getServices: async (): Promise<ServiceCatalogItem[]> => {
    const response = await axiosClient.get<ServiceCatalogItem[]>("/services");
    const list = Array.isArray(response.data) ? response.data : [];
    return list.filter((item) => item.isActive !== false);
  },

  toggleFavorite: async (id: number): Promise<ToggleFavoriteResponse> => {
    const response = await axiosClient.post<ToggleFavoriteResponse>(
      `/locations/${id}/toggle-favourite`
    );
    return response.data;
  },
};
