import { Platform } from "react-native";
import * as Device from "expo-device";
import * as Notifications from "expo-notifications";
import { axiosClient } from "@/shared/api/axiosClient";
import {
  DeviceTokenPlatform,
  RegisterDeviceTokenRequest,
} from "@/shared/types";
import { secureStorage } from "./secureStore";

const MAX_DEVICE_TOKEN_LENGTH = 512;
let handlerConfigured = false;

const normalizeDeviceToken = (raw: unknown): string | null => {
  if (typeof raw !== "string") return null;
  const trimmed = raw.trim();
  if (!trimmed || trimmed.length > MAX_DEVICE_TOKEN_LENGTH) {
    return null;
  }
  return trimmed;
};

const getSupportedNativePlatform = (): DeviceTokenPlatform | null => {
  if (Platform.OS === "android" || Platform.OS === "ios") {
    return Platform.OS;
  }
  return null;
};

/** Cấu hình hiển thị thông báo khi ứng dụng đang mở (foreground) */
export const configureNotificationHandler = (): void => {
  if (handlerConfigured) return;
  handlerConfigured = true;

  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: true,
      shouldSetBadge: true,
    }),
  });
};

/** Tạo Notification Channel mặc định trên Android */
export const ensureAndroidChannel = async (): Promise<void> => {
  if (Platform.OS !== "android") return;
  await Notifications.setNotificationChannelAsync("default", {
    name: "Thông báo đặt phòng",
    importance: Notifications.AndroidImportance.MAX,
    vibrationPattern: [0, 250, 250, 250],
    lightColor: "#FF5A5F",
  });
};

/**
 * Xin quyền và lấy Native Device Push Token (FCM trên Android / APNs trên iOS).
 * Trả về null an toàn nếu chạy trên iOS simulator, bị từ chối quyền hoặc thiếu cấu hình Firebase.
 */
export const registerForPushNotificationsAsync = async (): Promise<
  string | null
> => {
  if (!Device.isDevice && Platform.OS !== "android") {
    return null;
  }

  await ensureAndroidChannel();

  const { status: existingStatus } = await Notifications.getPermissionsAsync();
  let finalStatus = existingStatus;

  if (existingStatus !== "granted") {
    const { status } = await Notifications.requestPermissionsAsync();
    finalStatus = status;
  }

  if (finalStatus !== "granted") {
    return null;
  }

  try {
    const tokenResponse = await Notifications.getDevicePushTokenAsync();
    const token = normalizeDeviceToken(tokenResponse.data);
    if (!token) {
      return null;
    }

    await secureStorage.setPushToken(token);
    return token;
  } catch {
    // Chưa có google-services.json hoặc Firebase chưa khởi tạo -> bỏ qua an toàn
    return null;
  }
};

/**
 * Đồng bộ FCM device token lên Backend với provider: "fcm".
 * Không ghi log raw token và trả về boolean để không làm gián đoạn ứng dụng khi lỗi mạng.
 */
export const syncDeviceTokenWithBackend = async (
  rawToken: string
): Promise<boolean> => {
  const token = normalizeDeviceToken(rawToken);
  const platform = getSupportedNativePlatform();
  if (!token || !platform) {
    return false;
  }

  const payload: RegisterDeviceTokenRequest = {
    token,
    platform,
    provider: "fcm",
  };

  try {
    await axiosClient.post("/notifications/device-token", payload);
    return true;
  } catch {
    return false;
  }
};
