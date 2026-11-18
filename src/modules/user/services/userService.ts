import { axiosClient } from "@/shared/api/axiosClient";
import {
  ChangePasswordPayload,
  NotificationItem,
  UpdateCurrentUserPayload,
  User,
} from "@/shared/types";

interface UploadSignatureResponse {
  cloudName: string;
  apiKey: string;
  timestamp: number;
  signature: string;
  folder: string;
  resourceType: "image" | "video";
  uploadUrl: string;
}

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

  submitOwnerRequest: async (): Promise<{
    id?: number;
    ownerRequestStatus?: number;
    message?: string;
  }> => {
    const response = await axiosClient.post("/users/me/owner-request");
    return response.data;
  },

  getMyNotifications: async (): Promise<NotificationItem[]> => {
    const response = await axiosClient.get<NotificationItem[]>(
      "/notifications/me"
    );
    return response.data;
  },

  markNotificationRead: async (id: number): Promise<NotificationItem> => {
    const response = await axiosClient.patch<NotificationItem>(
      `/notifications/${id}/read`
    );
    return response.data;
  },

  uploadAvatarToCloudinary: async (
    uri: string,
    mimeType = "image/jpeg"
  ): Promise<string> => {
    const sigRes = await axiosClient.post<UploadSignatureResponse>(
      "/upload/signature",
      {
        resourceType: "image",
        purpose: "general",
      }
    );
    const sig = sigRes.data;

    const formData = new FormData();
    const filename = uri.split("/").pop() || `avatar_${Date.now()}.jpg`;
    formData.append("file", {
      uri,
      name: filename,
      type: mimeType,
    } as unknown as Blob);
    formData.append("api_key", sig.apiKey);
    formData.append("timestamp", String(sig.timestamp));
    formData.append("signature", sig.signature);
    formData.append("folder", sig.folder);

    const uploadRes = await fetch(sig.uploadUrl, {
      method: "POST",
      body: formData,
    });
    if (!uploadRes.ok) {
      throw new Error("Upload ảnh lên Cloudinary thất bại.");
    }
    const uploaded = (await uploadRes.json()) as { secure_url?: string };
    if (!uploaded.secure_url) {
      throw new Error("Không nhận được đường dẫn ảnh từ Cloudinary.");
    }
    return uploaded.secure_url;
  },
};
