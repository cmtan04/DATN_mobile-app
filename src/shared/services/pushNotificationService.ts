import { Platform } from "react-native";
import * as Device from "expo-device";
import * as Notifications from "expo-notifications";
import { axiosClient } from "@/shared/api/axiosClient";
import { secureStorage } from "./secureStore";

let handlerConfigured = false;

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
 * Trả về null an toàn nếu chạy trên simulator hoặc chưa cấu hình google-services.json.
 */
export const registerForPushNotificationsAsync = async (): Promise<
  string | null
> => {
  if (!Device.isDevice) {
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
    const token =
      typeof tokenResponse.data === "string"
        ? tokenResponse.data
        : String(tokenResponse.data);

    if (token) {
      await secureStorage.setPushToken(token);
      return token;
    }
    return null;
  } catch {
    // Chưa có google-services.json hoặc Firebase chưa khởi tạo -> bỏ qua an toàn
    return null;
  }
};

/**
 * Đồng bộ FCM device token lên Backend (chờ endpoint /notifications/device-token).
 * Bọc try/catch để không làm gián đoạn trải nghiệm khi BE chưa mở API.
 */
export const syncDeviceTokenWithBackend = async (
  token: string
): Promise<void> => {
  try {
    await axiosClient.post("/notifications/device-token", {
      token,
      platform: Platform.OS,
    });
  } catch {
    // Im lặng bỏ qua nếu BE chưa hỗ trợ endpoint hoặc lỗi mạng tạm thời
  }
};
