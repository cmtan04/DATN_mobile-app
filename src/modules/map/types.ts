import {
  MapCoordinates,
  LocationSearchResult,
  StructuredAddress,
} from "@/shared/types";

export type { MapCoordinates, LocationSearchResult, StructuredAddress };

export interface MapMarkerItem {
  id: number;
  name: string;
  price: number;
  shortPrice: string;
  lat: number;
  lng: number;
  isFavourite?: boolean;
}

export type WebViewMapMessage =
  | {
      type: "MARKER_PRESS";
      locationId: number;
    }
  | {
      type: "MAP_CLICK";
      lat: number;
      lng: number;
    }
  | {
      type: "MAP_READY";
    };
