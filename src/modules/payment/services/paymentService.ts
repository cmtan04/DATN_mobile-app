import { axiosClient } from "@/shared/api/axiosClient";
import {
  CancelBookingRequest,
  CancelBookingResponse,
  CheckoutPaymentRequest,
  CheckoutPaymentResponse,
} from "@/shared/types";

export const paymentService = {
  checkoutPayment: async (
    payload: CheckoutPaymentRequest
  ): Promise<CheckoutPaymentResponse> => {
    const response = await axiosClient.post<CheckoutPaymentResponse>(
      "/transactions/checkout",
      payload
    );
    return response.data;
  },

  cancelBooking: async (
    payload: CancelBookingRequest
  ): Promise<CancelBookingResponse> => {
    const response = await axiosClient.post<CancelBookingResponse>(
      "/transactions/cancel-booking",
      payload
    );
    return response.data;
  },
};
