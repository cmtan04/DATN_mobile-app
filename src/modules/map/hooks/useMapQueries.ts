import { useQuery } from "@tanstack/react-query";
import { mapService } from "../services/mapService";

export const mapKeys = {
  all: ["map"] as const,
  nearby: (lat: number, lng: number, radiusKm: number) =>
    [...mapKeys.all, "nearby", { lat, lng, radiusKm }] as const,
};

export const useNearbyLocationsQuery = ({
  lat,
  lng,
  radiusKm,
}: {
  lat: number;
  lng: number;
  radiusKm: number;
}) => {
  return useQuery({
    queryKey: mapKeys.nearby(lat, lng, radiusKm),
    queryFn: () =>
      mapService.getNearbyLocations({
        lat,
        lng,
        radiusKm,
        page: 1,
        limit: 50,
      }),
    enabled: Number.isFinite(lat) && Number.isFinite(lng) && radiusKm > 0,
    staleTime: 1000 * 60 * 3, // 3 phút
  });
};
