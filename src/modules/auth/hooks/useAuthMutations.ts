import { useMutation } from "@tanstack/react-query";
import { authService } from "../services/authService";
import { userService } from "@/modules/user/services/userService";
import { secureStorage } from "@/shared/services/secureStore";
import { useAuthStore } from "@/shared/stores/authStore";
import {
  ADMIN_PORTAL_BLOCKED_MESSAGE,
  isClientPortalUser,
} from "@/shared/utils/authValidation";
import {
  LoginRequest,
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

export const useLoginMutation = () => {
  const setAuth = useAuthStore((state) => state.setAuth);

  return useMutation<AuthResponse, Error, LoginRequest>({
    mutationFn: async (payload: LoginRequest) => {
      const data = await authService.login({
        ...payload,
        audience: "client",
      });

      if (!data.accessToken) {
        throw new Error(
          data.message || "Không nhận được phiên đăng nhập từ máy chủ."
        );
      }

      await secureStorage.setTokens(
        data.accessToken,
        data.refreshToken || ""
      );

      let user = data.user;
      if (!user) {
        try {
          user = await userService.getMe();
        } catch (profileErr) {
          await secureStorage.clearAllSessionData();
          throw profileErr;
        }
      }

      if (!isClientPortalUser(user)) {
        await secureStorage.clearAllSessionData();
        throw new Error(ADMIN_PORTAL_BLOCKED_MESSAGE);
      }

      await setAuth(user, data.accessToken, data.refreshToken || "");
      return { ...data, user };
    },
    // Its variables hold the password.
    gcTime: 0,
  });
};

export const useRegisterMutation = () => {
  return useMutation<AuthResponse, Error, RegisterRequest>({
    mutationFn: (payload: RegisterRequest) => authService.register(payload),
  });
};

export const useVerifyEmailMutation = () => {
  return useMutation<AuthMessageResponse, Error, VerifyEmailRequest>({
    mutationFn: (payload: VerifyEmailRequest) =>
      authService.verifyEmail(payload),
  });
};

export const useOwnerRegisterMutation = () => {
  return useMutation<OwnerRegisterResponse, Error, OwnerRegisterRequest>({
    mutationFn: (payload: OwnerRegisterRequest) =>
      authService.ownerRegister(payload),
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
