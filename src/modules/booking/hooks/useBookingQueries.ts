import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { bookingService } from "../services/bookingService";
import { ticketCache } from "../utils/ticketUtils";
import {
  BookingStatus,
  CreateBookingRequest,
  GetAvailableRoomsRequest,
  GetUserBookingsParams,
  GetUserBookingsResponse,
} from "@/shared/types";

export const bookingKeys = {
  all: ["bookings"] as const,
  availableRooms: (params: GetAvailableRoomsRequest) =>
    [...bookingKeys.all, "availableRooms", params] as const,
  myBookingsRoot: () => [...bookingKeys.all, "me"] as const,
  myBookings: (params?: GetUserBookingsParams) =>
    [...bookingKeys.all, "me", params] as const,
};

/** Asks the server about saved tickets that may no longer be valid, and forgets refused ones. */
export const forgetRefusedTickets = async (bookingCodes: string[]): Promise<void> => {
  if (bookingCodes.length === 0) return;
  const saved = await ticketCache.savedCodes();
  await Promise.all(
    bookingCodes
      .filter((code) => saved.includes(code))
      .map((code) =>
        bookingService.getBookingTicket(code).then(
          () => undefined,
          (err: { response?: { status?: number } }) =>
            [400, 403, 404].includes(err?.response?.status ?? 0)
              ? ticketCache.remove(code)
              : undefined
        )
      )
  );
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
  const queryClient = useQueryClient();
  return useQuery({
    queryKey: bookingKeys.myBookings(params),
    queryFn: async () => {
      const before = queryClient.getQueryData<GetUserBookingsResponse>(
        bookingKeys.myBookings(params)
      );
      const bookings = await bookingService.getMyBookings(params);
      // A saved ticket holds the host's phone number: drop it once the booking is over.
      const over = bookings.data
        .filter(
          ({ status }) =>
            status !== BookingStatus.CONFIRMED && status !== BookingStatus.CHECKED_IN
        )
        .map(({ bookingCode }) => bookingCode);
      if (over.length > 0) void ticketCache.remove(...over);
      // Under a status filter, a cancelled booking just leaves the list.
      const listed = new Set(bookings.data.map(({ bookingCode }) => bookingCode));
      void forgetRefusedTickets(
        (before?.data ?? [])
          .map(({ bookingCode }) => bookingCode)
          .filter((code) => !listed.has(code))
      );
      return bookings;
    },
    enabled,
  });
};
