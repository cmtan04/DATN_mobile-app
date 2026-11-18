import { axiosClient } from "@/shared/api/axiosClient";
import {
  CreateBookingRequest,
  CreateBookingResponse,
  GetAvailableRoomsRequest,
  GetAvailableRoomsResponse,
  GetUserBookingsParams,
  GetUserBookingsResponse,
} from "@/shared/types";

export const bookingService = {
  getAvailableRooms: async (
    params: GetAvailableRoomsRequest
  ): Promise<GetAvailableRoomsResponse> => {
    const response = await axiosClient.get<GetAvailableRoomsResponse>(
      "/booking/available-rooms",
      { params }
    );
    return response.data;
  },

  createBooking: async (
    payload: CreateBookingRequest
  ): Promise<CreateBookingResponse> => {
    const response = await axiosClient.post<CreateBookingResponse>(
      "/booking",
      payload
    );
    return response.data;
  },

  getMyBookings: async (
    params?: GetUserBookingsParams
  ): Promise<GetUserBookingsResponse> => {
    const response = await axiosClient.get<GetUserBookingsResponse>(
      "/booking/me",
      { params }
    );
    return response.data;
  },
};
