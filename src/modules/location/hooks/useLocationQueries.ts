import {
  useQuery,
  useInfiniteQuery,
  useMutation,
  useQueryClient,
} from "@tanstack/react-query";
import { locationService } from "../services/locationService";
import {
  LocationFilterParams,
  GetLocationsResponse,
  LocationDetail,
} from "../types";

export const locationKeys = {
  all: ["locations"] as const,
  lists: () => [...locationKeys.all, "list"] as const,
  list: (params?: LocationFilterParams) =>
    [...locationKeys.lists(), params] as const,
  infinite: (params?: LocationFilterParams) =>
    [...locationKeys.all, "infinite", params] as const,
  details: () => [...locationKeys.all, "detail"] as const,
  detail: (id: number) => [...locationKeys.details(), id] as const,
  related: (id: number) => [...locationKeys.all, "related", id] as const,
  types: () => [...locationKeys.all, "types"] as const,
};

export const useLocationsQuery = (params?: LocationFilterParams) => {
  return useQuery({
    queryKey: locationKeys.list(params),
    queryFn: () => locationService.getLocations(params),
    staleTime: 1000 * 60 * 5, // 5 phút
  });
};

export const useInfiniteLocationsQuery = (
  params?: Omit<LocationFilterParams, "page">
) => {
  return useInfiniteQuery({
    queryKey: locationKeys.infinite(params),
    queryFn: ({ pageParam = 1 }) =>
      locationService.getLocations({ ...params, page: pageParam as number }),
    initialPageParam: 1,
    getNextPageParam: (lastPage: GetLocationsResponse) => {
      const { page, totalPages } = lastPage.meta;
      return page < totalPages ? page + 1 : undefined;
    },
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

export const useLocationDetailQuery = (id: number) => {
  return useQuery({
    queryKey: locationKeys.detail(id),
    queryFn: () => locationService.getLocationDetail(id),
    enabled: Boolean(id),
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
      // Invalidate queries to refresh lists and detail
      queryClient.invalidateQueries({ queryKey: locationKeys.lists() });
      queryClient.invalidateQueries({ queryKey: locationKeys.all });
      queryClient.invalidateQueries({
        queryKey: locationKeys.detail(locationId),
      });
    },
  });
};
