import { axiosClient } from "@/shared/api/axiosClient";
import {
  ArrivalClaimResponse,
  BookingTicketResponse,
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

  getBookingTicket: async (
    bookingCode: string
  ): Promise<BookingTicketResponse> => {
    const response = await axiosClient.get<BookingTicketResponse>(
      `/booking/${encodeURIComponent(bookingCode)}/ticket`
    );
    return response.data;
  },

  claimArrival: async (
    bookingCode: string,
    note: string
  ): Promise<ArrivalClaimResponse> => {
    const response = await axiosClient.post<ArrivalClaimResponse>(
      `/booking/${encodeURIComponent(bookingCode)}/arrival-claim`,
      { note }
    );
    return response.data;
  },
};
