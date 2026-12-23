// ==========================================
// LOCATION & HOMESTAY TYPES
// ==========================================

export type LocationSortBy = "price" | "area" | "averageRating" | "createdAt";
export type LocationSortOrder = "ASC" | "DESC";

export interface LocationAddress {
  id?: number;
  fullAddress: string;
  lat?: number;
  lng?: number;
  province?: string;
  district?: string;
  country?: string;
  region?: string;
  normalFullAddress?: string;
}

export interface LocationType {
  id: number;
  name: string;
  code: string; // "HOMESTAY" | "VILLA" | "HOTEL" | "ALL"
  typeUnit?: string; // "căn" | "phòng"
  canHaveMultiRoom?: boolean;
  isActive?: boolean;
}

export interface LocationMedia {
  id: number;
  type: "IMAGE" | "VIDEO" | string;
  url: string;
  displayOrder?: number;
}

export interface LocationOwner {
  id: number;
  fullName: string | null;
  avatarUrl?: string | null;
  email?: string;
}

export interface LocationServiceItem {
  id?: number;
  name: string;
  isFree?: boolean;
  price?: number;
  priceUnit?: string;
  isActive?: boolean;
}

export interface ServiceCatalogItem {
  id: number;
  name: string;
  icon?: string | null;
  isActive?: boolean;
}

export interface LocationQuestion {
  id: number;
  content: string;
  answer: string | null;
  answeredAt: string | null;
  createdAt: string;
  isMine: boolean;
  asker: { fullName: string | null; avatarUrl: string | null };
}

export interface GetLocationQuestionsResponse {
  data: LocationQuestion[];
  meta: { page: number; limit: number; total: number; totalPages: number };
}

export interface LocationReview {
  id: number;
  userName: string;
  userAvatar?: string;
  rating: number;
  content: string;
  createdAt: string;
}

export interface LocationListItem {
  id: number;
  name: string;
  description?: string | null;
  price: number;
  priceUnit?: string;
  area?: number;
  maxGuestCount?: number;
  averageRating?: number;
  reviewCount?: number;
  isFavourite?: boolean;
  isActive?: boolean;
  isLocked?: boolean;
  address?: LocationAddress | null;
  type?: LocationType | null;
  thumbnailMedia?: LocationMedia | null;
}

export type LocationItem = LocationListItem;

export interface LocationDetail {
  id: number;
  name: string;
  description?: string | null;
  owner: LocationOwner | null;
  price: number;
  priceUnit?: string;
  hourlyPrice?: number | null;
  nightlyPrice?: number | null;
  minHours?: number;
  bufferMinutes?: number;
  quantity?: number;
  area?: number;
  maxGuestCount?: number;
  averageRating?: number;
  reviewCount?: number;
  isFavourite?: boolean;
  isActive?: boolean;
  isLocked?: boolean;
  createdAt?: string;
  updatedAt?: string;
  address?: LocationAddress | null;
  type?: LocationType | null;
  media: LocationMedia[];
  services: LocationServiceItem[];
  reviews?: LocationReview[];
}

export interface GetLocationsQuery {
  page?: number;
  limit?: number;
  guestCount?: number;
  quantity?: number;
  startDate?: string;
  endDate?: string;
  minPrice?: number;
  maxPrice?: number;
  minArea?: number;
  maxArea?: number;
  locationTypeId?: number;
  serviceIds?: number[] | string;
  keyword?: string;
  sortBy?: LocationSortBy;
  sortOrder?: LocationSortOrder;
  lat?: number;
  lng?: number;
  radiusKm?: number;
  isFavourite?: boolean;
}

export interface LocationFilterParams {
  page?: number;
  limit?: number;
  keyword?: string;
  locationTypeId?: number;
  minPrice?: number;
  maxPrice?: number;
  minArea?: number;
  maxArea?: number;
  guestCount?: number;
  serviceIds?: number[];
  sortBy?: LocationSortBy;
  sortOrder?: LocationSortOrder;
  isFavourite?: boolean;
  lat?: number;
  lng?: number;
  radiusKm?: number;
}

export interface GetLocationsResponse {
  data: LocationListItem[];
  meta: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export interface LocationRadiusSearchParam {
  lat: number;
  lng: number;
  radiusKm: number;
  page?: number;
  limit?: number;
  keyword?: string;
  locationTypeId?: number;
  guestCount?: number;
  minPrice?: number;
  maxPrice?: number;
  minArea?: number;
  maxArea?: number;
  serviceIds?: number[];
  sortBy?: LocationSortBy;
  sortOrder?: LocationSortOrder;
}

export interface ToggleFavoriteResponse {
  isFavourite: boolean;
  message?: string;
}
