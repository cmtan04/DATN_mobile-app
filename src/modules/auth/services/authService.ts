import { axiosClient } from "@/shared/api/axiosClient";
import {
  LoginRequest,
  RegisterRequest,
  GetOtpRequest,
  VerifyOtpRequest,
  ResetPasswordRequest,
  AuthResponse,
  AuthMessageResponse,
} from "@/shared/types";

export const authService = {
  login: async (payload: LoginRequest): Promise<AuthResponse> => {
    const response = await axiosClient.post<AuthResponse>("/auth/sign-in", payload);
    return response.data;
  },

  register: async (payload: RegisterRequest): Promise<AuthResponse> => {
    const response = await axiosClient.post<AuthResponse>("/auth/sign-up", payload);
    return response.data;
  },

  sendOtp: async (payload: GetOtpRequest): Promise<AuthMessageResponse> => {
    const response = await axiosClient.post<AuthMessageResponse>("/otp/send", payload);
    return response.data;
  },

  verifyOtp: async (payload: VerifyOtpRequest): Promise<AuthMessageResponse> => {
    const response = await axiosClient.post<AuthMessageResponse>("/otp/verify", payload);
    return response.data;
  },

  resetPassword: async (payload: ResetPasswordRequest): Promise<AuthMessageResponse> => {
    const response = await axiosClient.post<AuthMessageResponse>(
      "/auth/reset-password",
      payload
    );
    return response.data;
  },
};
