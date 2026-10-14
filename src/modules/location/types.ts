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
  code: string;
  typeUnit?: string;
  canHaveMultiRoom?: boolean;
}

export interface LocationMedia {
  id: number;
  type?: string;
  url: string;
  displayOrder?: number;
}

export interface LocationServiceItem {
  id?: number;
  name: string;
  isFree?: boolean;
  price?: number;
  priceUnit?: string;
  isActive?: boolean;
}

export interface LocationOwner {
  id: number;
  fullName: string;
  phoneNumber?: string;
  avatarUrl?: string;
  email?: string;
}

export interface LocationReview {
  id: number;
  userName: string;
  userAvatar?: string;
  rating: number;
  content: string;
  createdAt: string;
}

export interface LocationItem {
  id: number;
  name: string;
  description?: string;
  price: number;
  priceUnit?: string;
  area?: number;
  maxGuestCount?: number;
  averageRating?: number;
  reviewCount?: number;
  isFavourite?: boolean;
  address?: LocationAddress;
  type?: LocationType;
  thumbnailMedia?: LocationMedia;
}

export interface LocationDetail extends LocationItem {
  owner?: LocationOwner;
  media?: LocationMedia[];
  services?: LocationServiceItem[];
  reviews?: LocationReview[];
  createdAt?: string;
  updatedAt?: string;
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
  sortBy?: LocationSortBy;
  sortOrder?: LocationSortOrder;
  isFavourite?: boolean;
  lat?: number;
  lng?: number;
  radiusKm?: number;
}

export interface GetLocationsResponse {
  data: LocationItem[];
  meta: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export interface ToggleFavoriteResponse {
  isFavourite: boolean;
  message?: string;
}
