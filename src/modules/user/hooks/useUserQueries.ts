import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { userService } from "../services/userService";
import {
  ChangePasswordPayload,
  OwnerRequestPayload,
  UpdateCurrentUserPayload,
  User,
} from "@/shared/types";
import { useAuthStore } from "@/shared/stores/authStore";

export const userKeys = {
  all: ["user"] as const,
  me: () => [...userKeys.all, "me"] as const,
  notifications: () => [...userKeys.all, "notifications"] as const,
};

export const useCurrentUser = (enabled = true) => {
  return useQuery({
    queryKey: userKeys.me(),
    queryFn: () => userService.getMe(),
    enabled,
  });
};

export const useUpdateProfile = () => {
  const queryClient = useQueryClient();
  const setUser = useAuthStore((s) => s.setUser);
  return useMutation({
    mutationFn: (payload: UpdateCurrentUserPayload) =>
      userService.updateMe(payload),
    onSuccess: (updatedUser) => {
      setUser(updatedUser);
      queryClient.invalidateQueries({ queryKey: userKeys.me() });
    },
  });
};

export const useChangePassword = () => {
  return useMutation({
    mutationFn: (payload: ChangePasswordPayload) =>
      userService.changePassword(payload),
  });
};

export const useOwnerRequest = () => {
  const queryClient = useQueryClient();
  const setUser = useAuthStore((s) => s.setUser);
  return useMutation<User, Error, OwnerRequestPayload>({
    mutationFn: (payload: OwnerRequestPayload) =>
      userService.submitOwnerRequest(payload),
    onSuccess: (updatedUser) => {
      setUser(updatedUser);
      queryClient.setQueryData(userKeys.me(), updatedUser);
      queryClient.invalidateQueries({ queryKey: userKeys.me() });
    },
  });
};

export const useNotifications = (enabled = true) => {
  return useQuery({
    queryKey: userKeys.notifications(),
    queryFn: () => userService.getMyNotifications(),
    enabled,
  });
};

export const useMarkNotificationRead = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => userService.markNotificationRead(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: userKeys.notifications() });
    },
  });
};
