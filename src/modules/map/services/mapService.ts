import { locationCatalog } from "@/shared/api/locationCatalog";
import {
  GetLocationsResponse,
  LocationRadiusSearchParam,
} from "@/shared/types/location";
import {
  GOONG_API_KEY,
  LOCATIONIQ_API_KEY,
  POPULAR_VIETNAM_PLACES,
} from "../constants";
import {
  LocationSearchResult,
  MapCoordinates,
  StructuredAddress,
} from "../types";

const REVERSE_CACHE_MAX_SIZE = 100;
/** The most the server sends at once. */
const NEARBY_PAGE_SIZE = 100;
// ponytail: 500 markers at most, so the map stays smooth; cluster them to show more.
const MAX_NEARBY_PAGES = 5;
const reverseCache = new Map<string, StructuredAddress>();

const getReverseCacheKey = (lat: number, lng: number): string =>
  `${lat.toFixed(4)},${lng.toFixed(4)}`;

const normalizeSearchText = (value: string): string =>
  value
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .trim();

const filterPopularPlaces = (keyword: string): LocationSearchResult[] => {
  const norm = normalizeSearchText(keyword);
  if (!norm) {
    return POPULAR_VIETNAM_PLACES.slice(0, 6);
  }
  return POPULAR_VIETNAM_PLACES.filter((item) =>
    normalizeSearchText(item.displayName).includes(norm)
  );
};

interface LocationIqAutocompleteItem {
  place_id?: string | number;
  osm_id?: string | number;
  display_name?: string;
  lat?: string | number;
  lon?: string | number;
}

interface LocationIqReverseResponse {
  display_name?: string;
  address?: {
    state?: string;
    province?: string;
    city?: string;
    suburb?: string;
    city_district?: string;
    county?: string;
    country?: string;
  };
}

interface GoongAutoCompleteResponse {
  status?: string;
  predictions?: Array<{
    place_id: string;
    description: string;
  }>;
}

interface GoongPlaceDetailResponse {
  result?: {
    geometry?: {
      location?: {
        lat: number;
        lng: number;
      };
    };
  };
}

interface GoongGeocodeResponse {
  status?: string;
  results?: Array<{
    formatted_address?: string;
    name?: string;
    compound?: {
      province?: string;
      district?: string;
      commune?: string;
    };
  }>;
}

export const mapService = {
  /**
   * Lấy danh sách homestay trong bán kính xung quanh tọa độ tâm
   */
  getNearbyLocations: async (
    params: LocationRadiusSearchParam
  ): Promise<GetLocationsResponse> => {
    const getPage = (page: number) =>
      locationCatalog.getLocations({ ...params, page, limit: NEARBY_PAGE_SIZE });

    const first = await getPage(1);
    const pages = Math.min(
      Math.ceil(first.meta.total / NEARBY_PAGE_SIZE),
      MAX_NEARBY_PAGES
    );
    if (pages <= 1) return first;

    // Some places are better than none, so a failed page is left out.
    const rest = await Promise.allSettled(
      Array.from({ length: pages - 1 }, (_, index) => getPage(index + 2))
    );
    // A place added in between moves others to the next page, so ids can repeat.
    const byId = new Map(
      [first, ...rest.flatMap((r) => (r.status === "fulfilled" ? [r.value] : []))]
        .flatMap(({ data }) => data)
        .map((item) => [item.id, item])
    );
    return { ...first, data: [...byId.values()] };
  },

  /**
   * Tìm kiếm gợi ý địa điểm theo từ khóa (LocationIQ -> Goong -> Popular Vietnam Places)
   */
  searchPlaces: async (
    keyword: string,
    signal?: AbortSignal
  ): Promise<LocationSearchResult[]> => {
    const trimmed = keyword.trim();
    if (!trimmed) {
      return POPULAR_VIETNAM_PLACES.slice(0, 6);
    }

    const localMatches = filterPopularPlaces(trimmed);

    // 1. Thử gọi LocationIQ Autocomplete
    if (LOCATIONIQ_API_KEY) {
      try {
        const url = new URL("https://api.locationiq.com/v1/autocomplete");
        url.searchParams.set("key", LOCATIONIQ_API_KEY);
        url.searchParams.set("q", trimmed);
        url.searchParams.set("limit", "6");
        url.searchParams.set("countrycodes", "vn");
        url.searchParams.set("accept-language", "vi");
        url.searchParams.set("format", "json");

        const res = await fetch(url.toString(), {
          headers: { Accept: "application/json" },
          signal,
        });

        if (res.ok) {
          const data = (await res.json()) as LocationIqAutocompleteItem[];
          if (Array.isArray(data) && data.length > 0) {
            const parsed: LocationSearchResult[] = [];
            data.forEach((item, idx) => {
              const lat = Number(item.lat);
              const lng = Number(item.lon);
              if (
                item.display_name &&
                Number.isFinite(lat) &&
                Number.isFinite(lng)
              ) {
                parsed.push({
                  id: String(item.place_id ?? item.osm_id ?? `liq-${idx}`),
                  displayName: item.display_name,
                  position: { lat, lng },
                });
              }
            });
            if (parsed.length > 0) {
              return parsed;
            }
          }
        }
      } catch (err) {
        if (err instanceof Error && err.name === "AbortError") {
          throw err;
        }
      }
    }

    // 2. Thử gọi Goong Maps AutoComplete & Place Detail
    if (GOONG_API_KEY) {
      try {
        const url = new URL("https://rsapi.goong.io/Place/AutoComplete");
        url.searchParams.set("input", trimmed);
        url.searchParams.set("api_key", GOONG_API_KEY);
        url.searchParams.set("limit", "5");

        const res = await fetch(url.toString(), {
          headers: { Accept: "application/json" },
          signal,
        });

        if (res.ok) {
          const data = (await res.json()) as GoongAutoCompleteResponse;
          if (
            data.status === "OK" &&
            Array.isArray(data.predictions) &&
            data.predictions.length > 0
          ) {
            const detailed = await Promise.all(
              data.predictions.slice(0, 5).map(async (pred) => {
                try {
                  const detailUrl = new URL(
                    "https://rsapi.goong.io/Place/Detail"
                  );
                  detailUrl.searchParams.set("place_id", pred.place_id);
                  detailUrl.searchParams.set("api_key", GOONG_API_KEY);
                  const detailRes = await fetch(detailUrl.toString(), {
                    headers: { Accept: "application/json" },
                    signal,
                  });
                  if (detailRes.ok) {
                    const detailData =
                      (await detailRes.json()) as GoongPlaceDetailResponse;
                    const loc = detailData.result?.geometry?.location;
                    if (
                      loc &&
                      Number.isFinite(loc.lat) &&
                      Number.isFinite(loc.lng)
                    ) {
                      return {
                        id: pred.place_id,
                        displayName: pred.description,
                        position: { lat: loc.lat, lng: loc.lng },
                      };
                    }
                  }
                } catch {
                  return null;
                }
                return null;
              })
            );

            const validGoong = detailed.filter(
              (item): item is LocationSearchResult => item !== null
            );
            if (validGoong.length > 0) {
              return validGoong;
            }
          }
        }
      } catch (err) {
        if (err instanceof Error && err.name === "AbortError") {
          throw err;
        }
      }
    }

    // 3. Fallback danh sách địa danh phổ biến tại Việt Nam
    return localMatches;
  },

  /**
   * Giải mã tọa độ thành địa chỉ có cấu trúc (kèm LRU Cache)
   */
  reverseGeocode: async (
    position: MapCoordinates,
    signal?: AbortSignal
  ): Promise<StructuredAddress> => {
    const cacheKey = getReverseCacheKey(position.lat, position.lng);
    const cached = reverseCache.get(cacheKey);
    if (cached) {
      return cached;
    }

    const saveToCache = (addr: StructuredAddress): StructuredAddress => {
      if (reverseCache.size >= REVERSE_CACHE_MAX_SIZE) {
        const firstKey = reverseCache.keys().next().value;
        if (firstKey) {
          reverseCache.delete(firstKey);
        }
      }
      reverseCache.set(cacheKey, addr);
      return addr;
    };

    // 1. Thử LocationIQ Reverse
    if (LOCATIONIQ_API_KEY) {
      try {
        const url = new URL("https://us1.locationiq.com/v1/reverse");
        url.searchParams.set("key", LOCATIONIQ_API_KEY);
        url.searchParams.set("lat", String(position.lat));
        url.searchParams.set("lon", String(position.lng));
        url.searchParams.set("format", "json");
        url.searchParams.set("accept-language", "vi");

        const res = await fetch(url.toString(), {
          headers: { Accept: "application/json" },
          signal,
        });

        if (res.ok) {
          const data = (await res.json()) as LocationIqReverseResponse;
          if (data.display_name) {
            return saveToCache({
              fullAddress: data.display_name,
              province:
                data.address?.state ||
                data.address?.province ||
                data.address?.city ||
                "",
              district:
                data.address?.suburb ||
                data.address?.city_district ||
                data.address?.county ||
                "",
              country: data.address?.country || "Việt Nam",
            });
          }
        }
      } catch (err) {
        if (err instanceof Error && err.name === "AbortError") {
          throw err;
        }
      }
    }

    // 2. Thử Goong Reverse Geocode
    if (GOONG_API_KEY) {
      try {
        const url = new URL("https://rsapi.goong.io/Geocode");
        url.searchParams.set("latlng", `${position.lat},${position.lng}`);
        url.searchParams.set("api_key", GOONG_API_KEY);

        const res = await fetch(url.toString(), {
          headers: { Accept: "application/json" },
          signal,
        });

        if (res.ok) {
          const data = (await res.json()) as GoongGeocodeResponse;
          const first = data.results?.[0];
          if (data.status === "OK" && first) {
            return saveToCache({
              fullAddress:
                first.formatted_address ||
                first.name ||
                `${position.lat.toFixed(5)}, ${position.lng.toFixed(5)}`,
              province: first.compound?.province || "",
              district:
                first.compound?.district || first.compound?.commune || "",
              country: "Việt Nam",
            });
          }
        }
      } catch (err) {
        if (err instanceof Error && err.name === "AbortError") {
          throw err;
        }
      }
    }

    // 3. Fallback tọa độ thô
    return saveToCache({
      fullAddress: `${position.lat.toFixed(5)}, ${position.lng.toFixed(5)}`,
      province: "",
      district: "",
      country: "Việt Nam",
    });
  },
};
