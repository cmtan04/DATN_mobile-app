import { axiosClient } from "@/shared/api/axiosClient";
import { locationCatalog } from "@/shared/api/locationCatalog";
import {
  LocationFilterParams,
  GetLocationsResponse,
  LocationType,
  LocationDetail,
  ServiceCatalogItem,
  ToggleFavoriteResponse,
} from "../types";

export const locationService = {
  getLocations: async (
    params?: LocationFilterParams
  ): Promise<GetLocationsResponse> => {
    return locationCatalog.getLocations(params);
  },

  getLocationTypes: async (): Promise<LocationType[]> => {
    return locationCatalog.getLocationTypes();
  },

  getServices: async (): Promise<ServiceCatalogItem[]> => {
    return locationCatalog.getServices();
  },

  getLocationDetail: async (id: number): Promise<LocationDetail> => {
    const response = await axiosClient.get<LocationDetail>(`/locations/${id}`);
    return response.data;
  },

  getRelatedLocations: async (id: number): Promise<GetLocationsResponse> => {
    const response = await axiosClient.get<GetLocationsResponse>(
      `/locations/${id}/related`
    );
    return response.data;
  },

  toggleFavorite: async (id: number): Promise<ToggleFavoriteResponse> => {
    return locationCatalog.toggleFavorite(id);
  },
};
