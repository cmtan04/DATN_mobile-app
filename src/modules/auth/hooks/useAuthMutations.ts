import { useMutation } from "@tanstack/react-query";
import { authService } from "../services/authService";
import { useAuthStore } from "@/shared/stores/authStore";
import {
  LoginRequest,
  RegisterRequest,
  GetOtpRequest,
  VerifyOtpRequest,
  ResetPasswordRequest,
  AuthResponse,
  AuthMessageResponse,
} from "@/shared/types";

export const useLoginMutation = () => {
  const setAuth = useAuthStore((state) => state.setAuth);

  return useMutation<AuthResponse, Error, LoginRequest>({
    mutationFn: (payload: LoginRequest) => authService.login(payload),
    onSuccess: async (data) => {
      if (data.user && data.accessToken) {
        await setAuth(data.user, data.accessToken, data.refreshToken || "");
      }
    },
  });
};

export const useRegisterMutation = () => {
  const setAuth = useAuthStore((state) => state.setAuth);

  return useMutation<AuthResponse, Error, RegisterRequest>({
    mutationFn: (payload: RegisterRequest) => authService.register(payload),
    onSuccess: async (data) => {
      if (data.user && data.accessToken) {
        await setAuth(data.user, data.accessToken, data.refreshToken || "");
      }
    },
  });
};

export const useSendOtpMutation = () => {
  return useMutation<AuthMessageResponse, Error, GetOtpRequest>({
    mutationFn: (payload: GetOtpRequest) => authService.sendOtp(payload),
  });
};

export const useVerifyOtpMutation = () => {
  return useMutation<AuthMessageResponse, Error, VerifyOtpRequest>({
    mutationFn: (payload: VerifyOtpRequest) => authService.verifyOtp(payload),
  });
};

export const useResetPasswordMutation = () => {
  return useMutation<AuthMessageResponse, Error, ResetPasswordRequest>({
    mutationFn: (payload: ResetPasswordRequest) =>
      authService.resetPassword(payload),
  });
};
