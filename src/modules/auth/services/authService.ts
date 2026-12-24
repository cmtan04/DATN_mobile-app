import { axiosClient } from "@/shared/api/axiosClient";
import {
  AskUnlockInput,
  LoginRequest,
  UnlockRequest,
  RegisterRequest,
  GetOtpRequest,
  VerifyOtpRequest,
  VerifyEmailRequest,
  ResetPasswordRequest,
  OwnerRegisterRequest,
  OwnerRegisterResponse,
  AuthResponse,
  AuthMessageResponse,
} from "@/shared/types";

export const authService = {
  login: async (payload: LoginRequest): Promise<AuthResponse> => {
    const response = await axiosClient.post<AuthResponse>("/auth/sign-in", {
      ...payload,
      audience: "client",
    });
    return response.data;
  },

  askUnlock: async (payload: AskUnlockInput): Promise<UnlockRequest> => {
    const response = await axiosClient.post<UnlockRequest>("/auth/unlock-requests", payload);
    return response.data;
  },

  register: async (payload: RegisterRequest): Promise<AuthResponse> => {
    const response = await axiosClient.post<AuthResponse>("/auth/sign-up", payload);
    return response.data;
  },

  verifyEmail: async (
    payload: VerifyEmailRequest
  ): Promise<AuthMessageResponse> => {
    const response = await axiosClient.post<AuthMessageResponse>(
      "/auth/verify-email",
      payload
    );
    return response.data;
  },

  ownerRegister: async (
    payload: OwnerRegisterRequest
  ): Promise<OwnerRegisterResponse> => {
    const response = await axiosClient.post<OwnerRegisterResponse>(
      "/auth/owner-register",
      payload
    );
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
