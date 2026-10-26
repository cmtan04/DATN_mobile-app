import { MapCoordinates, LocationSearchResult } from "@/shared/types";

export const DEFAULT_MAP_CENTER: MapCoordinates = {
  lat: 21.0285,
  lng: 105.8542,
};

export const DEFAULT_MAP_ADDRESS = "Hoàn Kiếm, Hà Nội, Việt Nam";

export const DEFAULT_RADIUS_KM = 5;
export const RADIUS_OPTIONS_KM = [2, 5, 10, 20, 50] as const;

export const MAP_SEARCH_DEBOUNCE_MS = 400;

export const GOONG_API_KEY = process.env.EXPO_PUBLIC_GOONG_API_KEY;

export const LOCATIONIQ_API_KEY = process.env.EXPO_PUBLIC_LOCATIONIQ_API_KEY;

export const POPULAR_VIETNAM_PLACES: LocationSearchResult[] = [
  {
    id: "vn-dalat",
    displayName: "Thành phố Đà Lạt, Lâm Đồng",
    position: { lat: 11.9404, lng: 108.4583 },
  },
  {
    id: "vn-hanoi",
    displayName: "Quận Hoàn Kiếm, Hà Nội",
    position: { lat: 21.0285, lng: 105.8542 },
  },
  {
    id: "vn-danang",
    displayName: "Thành phố Đà Nẵng",
    position: { lat: 16.0544, lng: 108.2022 },
  },
  {
    id: "vn-phuquoc",
    displayName: "Đảo Phú Quốc, Kiên Giang",
    position: { lat: 10.2899, lng: 103.984 },
  },
  {
    id: "vn-sapa",
    displayName: "Thị xã Sa Pa, Lào Cai",
    position: { lat: 22.3364, lng: 103.8438 },
  },
  {
    id: "vn-nhatrang",
    displayName: "Thành phố Nha Trang, Khánh Hòa",
    position: { lat: 12.2388, lng: 109.1967 },
  },
  {
    id: "vn-hoian",
    displayName: "Phố cổ Hội An, Quảng Nam",
    position: { lat: 15.8801, lng: 108.338 },
  },
  {
    id: "vn-vungtau",
    displayName: "Thành phố Vũng Tàu, Bà Rịa - Vũng Tàu",
    position: { lat: 10.346, lng: 107.0843 },
  },
  {
    id: "vn-halong",
    displayName: "Thành phố Hạ Long, Quảng Ninh",
    position: { lat: 20.9599, lng: 107.0425 },
  },
  {
    id: "vn-ninhbinh",
    displayName: "Tràng An, Ninh Bình",
    position: { lat: 20.2506, lng: 105.9745 },
  },
];
