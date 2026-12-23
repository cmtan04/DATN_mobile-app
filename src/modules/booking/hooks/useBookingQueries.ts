import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { bookingService } from "../services/bookingService";
import {
  CreateBookingRequest,
  GetAvailableRoomsRequest,
  GetUserBookingsParams,
} from "@/shared/types";

export const bookingKeys = {
  all: ["bookings"] as const,
  availableRooms: (params: GetAvailableRoomsRequest) =>
    [...bookingKeys.all, "availableRooms", params] as const,
  myBookingsRoot: () => [...bookingKeys.all, "me"] as const,
  myBookings: (params?: GetUserBookingsParams) =>
    [...bookingKeys.all, "me", params] as const,
};

export const useAvailableRooms = (
  params: GetAvailableRoomsRequest,
  enabled = true
) => {
  return useQuery({
    queryKey: bookingKeys.availableRooms(params),
    queryFn: () => bookingService.getAvailableRooms(params),
    enabled:
      enabled &&
      Boolean(params.locationId) &&
      (params.bookingType === "HOURLY"
        ? Boolean(params.startTime && params.endTime)
        : Boolean(params.startDate && params.endDate)),
  });
};

export const useCreateBooking = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: CreateBookingRequest) =>
      bookingService.createBooking(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: bookingKeys.all });
    },
  });
};

export const useClaimArrival = () =>
  useMutation({
    mutationFn: ({ bookingCode, note }: { bookingCode: string; note: string }) =>
      bookingService.claimArrival(bookingCode, note),
  });

export const useMyBookings = (
  params?: GetUserBookingsParams,
  enabled = true
) => {
  return useQuery({
    queryKey: bookingKeys.myBookings(params),
    queryFn: () => bookingService.getMyBookings(params),
    enabled,
  });
};
