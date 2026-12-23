import { axiosClient } from "@/shared/api/axiosClient";
import {
  Bank,
  CancelBookingRequest,
  CancelBookingResponse,
  CheckoutPaymentRequest,
  CheckoutPaymentResponse,
  UpdateRefundAccountRequest,
  UpdateRefundAccountResponse,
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

  getBanks: async (): Promise<Bank[]> => {
    const response = await axiosClient.get<Bank[]>("/banks");
    return response.data;
  },

  updateRefundAccount: async (
    payload: UpdateRefundAccountRequest
  ): Promise<UpdateRefundAccountResponse> => {
    const response = await axiosClient.put<UpdateRefundAccountResponse>(
      "/transactions/refund-account",
      payload
    );
    return response.data;
  },
};
