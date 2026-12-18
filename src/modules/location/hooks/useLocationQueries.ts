import {
  useQuery,
  useInfiniteQuery,
  useMutation,
  useQueryClient,
} from "@tanstack/react-query";
import { AxiosError } from "axios";
import {
  LOCATION_CATALOG_KEYS,
  normalizeLocationFilters,
} from "@/shared/api/locationCatalog";
import { locationService } from "../services/locationService";
import { LocationFilterParams, GetLocationsResponse } from "../types";

export const locationKeys = LOCATION_CATALOG_KEYS;

const isHttpNotFound = (error: unknown): boolean => {
  const axiosError = error as AxiosError | undefined;
  return axiosError?.response?.status === 404;
};

export const useLocationsQuery = (params?: LocationFilterParams) => {
  const normalizedParams = normalizeLocationFilters(params);
  return useQuery({
    queryKey: locationKeys.list(normalizedParams),
    queryFn: () => locationService.getLocations(normalizedParams),
    staleTime: 1000 * 60 * 5, // 5 phút
  });
};

export const useInfiniteLocationsQuery = (
  params?: Omit<LocationFilterParams, "page">,
  options?: { enabled?: boolean }
) => {
  const normalizedParams = normalizeLocationFilters(params);
  return useInfiniteQuery({
    queryKey: locationKeys.infinite(normalizedParams),
    queryFn: ({ pageParam = 1 }) =>
      locationService.getLocations({
        ...normalizedParams,
        page: pageParam as number,
      }),
    initialPageParam: 1,
    getNextPageParam: (lastPage: GetLocationsResponse) => {
      const { page, totalPages } = lastPage.meta;
      return page < totalPages ? page + 1 : undefined;
    },
    enabled: options?.enabled ?? true,
    staleTime: 1000 * 60 * 5,
  });
};

export const useLocationTypesQuery = () => {
  return useQuery({
    queryKey: locationKeys.types(),
    queryFn: () => locationService.getLocationTypes(),
    staleTime: 1000 * 60 * 60, // 1 giờ
  });
};

export const useServicesQuery = () => {
  return useQuery({
    queryKey: locationKeys.services(),
    queryFn: () => locationService.getServices(),
    staleTime: 1000 * 60 * 30, // 30 phút
  });
};

export const useLocationDetailQuery = (id: number) => {
  return useQuery({
    queryKey: locationKeys.detail(id),
    queryFn: () => locationService.getLocationDetail(id),
    enabled: Boolean(id),
    retry: (failureCount, error) =>
      isHttpNotFound(error) ? false : failureCount < 2,
    staleTime: 1000 * 60 * 5,
  });
};

export const useRelatedLocationsQuery = (id: number) => {
  return useQuery({
    queryKey: locationKeys.related(id),
    queryFn: () => locationService.getRelatedLocations(id),
    enabled: Boolean(id),
    staleTime: 1000 * 60 * 5,
  });
};

export const useToggleFavoriteMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (locationId: number) =>
      locationService.toggleFavorite(locationId),
    onSuccess: (_, locationId) => {
      queryClient.invalidateQueries({ queryKey: locationKeys.lists() });
      queryClient.invalidateQueries({ queryKey: locationKeys.all });
      queryClient.invalidateQueries({
        queryKey: locationKeys.detail(locationId),
      });
    },
  });
};
