import { axiosClient } from "@/shared/api/axiosClient";
import {
  LocationFilterParams,
  GetLocationsResponse,
  LocationType,
  LocationDetail,
  ToggleFavoriteResponse,
} from "../types";

export const locationService = {
  getLocations: async (
    params?: LocationFilterParams
  ): Promise<GetLocationsResponse> => {
    const response = await axiosClient.get<GetLocationsResponse>("/locations", {
      params,
    });
    return response.data;
  },

  getLocationTypes: async (): Promise<LocationType[]> => {
    const response = await axiosClient.get<LocationType[]>(
      "/locations/location-types"
    );
    return response.data;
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
    const response = await axiosClient.post<ToggleFavoriteResponse>(
      `/locations/${id}/toggle-favourite`
    );
    return response.data;
  },
};
