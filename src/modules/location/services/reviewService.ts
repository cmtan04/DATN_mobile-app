import { axiosClient } from "@/shared/api/axiosClient";

export interface LocationReviewItem {
  id: number;
  userId: number;
  locationId: number;
  bookingId: number;
  rating: number;
  comment: string | null;
  ownerReply: string | null;
  repliedAt?: string | null;
  isHidden: boolean;
  createdAt: string;
  updatedAt: string;
  userFullName: string | null;
  userAvatarUrl: string | null;
}

export interface GetLocationReviewsQuery {
  page?: number;
  limit?: number;
  rating?: number;
  hasReply?: boolean;
}

export interface GetLocationReviewsResponse {
  items: LocationReviewItem[];
  total: number;
  page: number;
  limit: number;
  averageRating: number;
  ratingBreakdown?: Record<string, number>;
}

export interface CreateLocationReviewPayload {
  bookingId: number;
  rating: number;
  comment: string;
}

export const reviewService = {
  getLocationReviews: async (
    locationId: number,
    query: GetLocationReviewsQuery = { page: 1, limit: 10 }
  ): Promise<GetLocationReviewsResponse> => {
    const response = await axiosClient.get<GetLocationReviewsResponse>(
      `/location-reviews/location/${locationId}`,
      { params: query }
    );
    return response.data;
  },

  createReview: async (
    payload: CreateLocationReviewPayload
  ): Promise<LocationReviewItem> => {
    const response = await axiosClient.post<LocationReviewItem>(
      "/location-reviews",
      payload
    );
    return response.data;
  },

  reportReview: async (
    reviewId: number,
    reason: string
  ): Promise<{ id: number; status: string }> => {
    const response = await axiosClient.post<{ id: number; status: string }>(
      `/location-reviews/${reviewId}/report`,
      { reason }
    );
    return response.data;
  },
};
