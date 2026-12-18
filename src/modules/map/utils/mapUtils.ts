import { LocationListItem } from "@/shared/types/location";
import { MapMarkerItem } from "../types";

const EARTH_RADIUS_KM = 6371;

const toRad = (deg: number): number => (deg * Math.PI) / 180;

/**
 * Rút gọn giá tiền hiển thị trên badge Marker bản đồ:
 * 650000 -> "650k", 1200000 -> "1.2tr"
 */
export const formatShortPrice = (price: number): string => {
  if (!Number.isFinite(price) || price <= 0) {
    return "0đ";
  }

  if (price >= 1_000_000) {
    const millions = price / 1_000_000;
    const formatted = Number.isInteger(millions)
      ? String(millions)
      : millions.toFixed(1).replace(/\.0$/, "");
    return `${formatted}tr`;
  }

  if (price >= 1_000) {
    return `${Math.round(price / 1_000)}k`;
  }

  return `${price}đ`;
};

/**
 * Tính khoảng cách đường chim bay Haversine giữa 2 tọa độ (km)
 */
export const calculateDistanceKm = (
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number
): number => {
  if (
    !Number.isFinite(lat1) ||
    !Number.isFinite(lng1) ||
    !Number.isFinite(lat2) ||
    !Number.isFinite(lng2)
  ) {
    return 0;
  }

  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;

  return EARTH_RADIUS_KM * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
};

export const formatDistance = (distanceKm: number): string => {
  if (!Number.isFinite(distanceKm) || distanceKm < 0) {
    return "0 m";
  }
  if (distanceKm < 1) {
    return `${Math.round(distanceKm * 1000)} m`;
  }
  return `${distanceKm.toFixed(1)} km`;
};

export const parseCoordinate = (
  value?: string | number | null
): number | undefined => {
  const parsed =
    typeof value === "number" ? value : Number.parseFloat(String(value ?? ""));
  return Number.isFinite(parsed) ? parsed : undefined;
};

/**
 * Lọc danh sách địa điểm có tọa độ hợp lệ để hiển thị lên bản đồ
 */
export const extractValidMarkers = (
  locations: LocationListItem[]
): MapMarkerItem[] => {
  if (!Array.isArray(locations)) {
    return [];
  }

  const markers: MapMarkerItem[] = [];

  for (const item of locations) {
    const lat = parseCoordinate(item?.address?.lat);
    const lng = parseCoordinate(item?.address?.lng);

    if (lat === undefined || lng === undefined) {
      continue;
    }

    markers.push({
      id: item.id,
      name: item.name,
      price: item.price,
      shortPrice: formatShortPrice(item.price),
      lat,
      lng,
      isFavourite: item.isFavourite,
    });
  }

  return markers;
};
