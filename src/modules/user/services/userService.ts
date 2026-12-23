import { axiosClient } from "@/shared/api/axiosClient";
import { uploadImageToCloudinary } from "@/shared/services/mediaUpload";
import {
  ChangePasswordPayload,
  NotificationItem,
  NotificationListResponse,
  OwnerRequestPayload,
  UpdateCurrentUserPayload,
  User,
} from "@/shared/types";
import { normalizeNotificationListResponse } from "../utils/notificationUtils";

export const userService = {
  getMe: async (): Promise<User> => {
    const response = await axiosClient.get<User>("/users/me");
    return response.data;
  },

  updateMe: async (payload: UpdateCurrentUserPayload): Promise<User> => {
    const response = await axiosClient.patch<User>("/users/me", payload);
    return response.data;
  },

  changePassword: async (
    payload: ChangePasswordPayload
  ): Promise<{ message: string }> => {
    const response = await axiosClient.post<{ message: string }>(
      "/users/me/change-password",
      payload
    );
    return response.data;
  },

  submitOwnerRequest: async (payload: OwnerRequestPayload): Promise<User> => {
    const response = await axiosClient.post<User>(
      "/users/me/owner-request",
      payload
    );
    return response.data;
  },

  getMyNotifications: async (page = 1): Promise<NotificationListResponse> => {
    const response = await axiosClient.get<NotificationListResponse | NotificationItem[]>(
      "/notifications/me",
      { params: { includeUnreadCount: true, ...(page > 1 && { page }) } }
    );
    return normalizeNotificationListResponse(response.data);
  },

  markNotificationRead: async (id: number): Promise<NotificationItem> => {
    const response = await axiosClient.patch<NotificationItem>(
      `/notifications/${id}/read`
    );
    return response.data;
  },

  markAllNotificationsRead: async (): Promise<{ updated: number }> => {
    const response = await axiosClient.patch<{ updated: number }>(
      "/notifications/read-all"
    );
    return response.data;
  },

  uploadAvatarToCloudinary: async (
    uri: string,
    mimeType?: string | null,
    size?: number | null,
    fileName?: string | null
  ): Promise<string> => {
    return uploadImageToCloudinary({
      uri,
      mimeType,
      size,
      fileName,
    });
  },
};
