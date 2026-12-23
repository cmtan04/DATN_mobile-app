import { Platform } from "react-native";
import { describe, it, expect, jest, beforeEach, afterEach } from "@jest/globals";
import * as Device from "expo-device";
import * as Notifications from "expo-notifications";
import { axiosClient } from "@/shared/api/axiosClient";
import { resetMockSecureStore, getMockSecureStoreSnapshot } from "@/test/setup";
import {
  registerForPushNotificationsAsync,
  syncDeviceTokenWithBackend,
} from "./pushNotificationService";

jest.mock("expo-notifications", () => ({
  AndroidImportance: { MAX: 5 },
  setNotificationHandler: jest.fn(),
  setNotificationChannelAsync: jest.fn(async () => undefined),
  getPermissionsAsync: jest.fn(async () => ({ status: "granted" })),
  requestPermissionsAsync: jest.fn(async () => ({ status: "granted" })),
  getDevicePushTokenAsync: jest.fn(async () => ({ data: "fcm-device-token-123" })),
  addNotificationReceivedListener: jest.fn(() => ({ remove: jest.fn() })),
  addNotificationResponseReceivedListener: jest.fn(() => ({ remove: jest.fn() })),
  getLastNotificationResponseAsync: jest.fn(async () => null),
}));

describe("pushNotificationService UC-02.4", () => {
  const originalOS = Platform.OS;

  beforeEach(() => {
    resetMockSecureStore();
    jest.restoreAllMocks();
    jest.clearAllMocks();
    Object.defineProperty(Device, "isDevice", { value: true, configurable: true });
    Object.defineProperty(Platform, "OS", { value: "android", configurable: true });
  });

  afterEach(() => {
    Object.defineProperty(Platform, "OS", { value: originalOS, configurable: true });
  });

  it("registers Android emulators, which receive FCM when they have Google Play", async () => {
    Object.defineProperty(Device, "isDevice", { value: false, configurable: true });
    jest.spyOn(Notifications, "getPermissionsAsync").mockResolvedValue({
      status: "granted",
    } as never);
    jest.spyOn(Notifications, "getDevicePushTokenAsync").mockResolvedValueOnce({
      data: "emulator-token",
    } as never);
    expect(await registerForPushNotificationsAsync()).toBe("emulator-token");
  });

  it("returns null when the device has no Google Play services", async () => {
    jest.spyOn(Notifications, "getPermissionsAsync").mockResolvedValue({
      status: "granted",
    } as never);
    jest
      .spyOn(Notifications, "getDevicePushTokenAsync")
      .mockRejectedValueOnce(new Error("SERVICE_NOT_AVAILABLE"));
    expect(await registerForPushNotificationsAsync()).toBeNull();
  });

  it("returns null gracefully on iOS simulators without calling permissions or backend", async () => {
    Object.defineProperty(Device, "isDevice", { value: false, configurable: true });
    Object.defineProperty(Platform, "OS", { value: "ios", configurable: true });
    const permSpy = jest.spyOn(Notifications, "getPermissionsAsync");
    const postSpy = jest.spyOn(axiosClient, "post");

    const token = await registerForPushNotificationsAsync();
    expect(token).toBeNull();
    expect(permSpy).not.toHaveBeenCalled();
    expect(postSpy).not.toHaveBeenCalled();
  });

  it("returns null gracefully without throwing when notification permission is denied", async () => {
    jest.spyOn(Notifications, "getPermissionsAsync").mockResolvedValueOnce({
      status: "undetermined",
    } as never);
    jest.spyOn(Notifications, "requestPermissionsAsync").mockResolvedValueOnce({
      status: "denied",
    } as never);
    const tokenSpy = jest.spyOn(Notifications, "getDevicePushTokenAsync");

    const token = await registerForPushNotificationsAsync();
    expect(token).toBeNull();
    expect(tokenSpy).not.toHaveBeenCalled();
    expect(getMockSecureStoreSnapshot().fcmPushToken).toBeUndefined();
  });

  it("trims valid string token, stores in secureStorage, and rejects non-string or >512 char tokens", async () => {
    jest.spyOn(Notifications, "getPermissionsAsync").mockResolvedValue({
      status: "granted",
    } as never);

    jest.spyOn(Notifications, "getDevicePushTokenAsync").mockResolvedValueOnce({
      data: "  fcm-token-abc  ",
    } as never);
    const valid = await registerForPushNotificationsAsync();
    expect(valid).toBe("fcm-token-abc");
    expect(getMockSecureStoreSnapshot().fcmPushToken).toBe("fcm-token-abc");

    jest.spyOn(Notifications, "getDevicePushTokenAsync").mockResolvedValueOnce({
      data: 12345,
    } as never);
    expect(await registerForPushNotificationsAsync()).toBeNull();

    jest.spyOn(Notifications, "getDevicePushTokenAsync").mockResolvedValueOnce({
      data: "x".repeat(513),
    } as never);
    expect(await registerForPushNotificationsAsync()).toBeNull();
  });

  it("syncs token with POST /notifications/device-token sending provider: 'fcm' and never logs raw token", async () => {
    const logSpy = jest.spyOn(console, "log").mockImplementation(() => {});
    const warnSpy = jest.spyOn(console, "warn").mockImplementation(() => {});
    const errSpy = jest.spyOn(console, "error").mockImplementation(() => {});
    const postSpy = jest.spyOn(axiosClient, "post").mockResolvedValueOnce({
      data: {
        id: 1,
        userId: 10,
        platform: "android",
        provider: "fcm",
        createdAt: "2026-12-18T00:00:00.000Z",
        updatedAt: "2026-12-18T00:00:00.000Z",
      },
    } as never);

    const secretToken = "super-secret-fcm-token-xyz";
    const ok = await syncDeviceTokenWithBackend(`  ${secretToken}  `);

    expect(ok).toBe(true);
    expect(postSpy).toHaveBeenCalledWith("/notifications/device-token", {
      token: secretToken,
      platform: "android",
      provider: "fcm",
    });

    const allLogs = [
      ...logSpy.mock.calls.flat(),
      ...warnSpy.mock.calls.flat(),
      ...errSpy.mock.calls.flat(),
    ].join(" ");
    expect(allLogs).not.toContain(secretToken);
  });

  it("skips sync on unsupported platform (web), empty token, or >512 chars and swallows backend error", async () => {
    const postSpy = jest.spyOn(axiosClient, "post");

    expect(await syncDeviceTokenWithBackend("   ")).toBe(false);
    expect(await syncDeviceTokenWithBackend("a".repeat(513))).toBe(false);

    Object.defineProperty(Platform, "OS", { value: "web", configurable: true });
    expect(await syncDeviceTokenWithBackend("valid-token")).toBe(false);
    expect(postSpy).not.toHaveBeenCalled();

    Object.defineProperty(Platform, "OS", { value: "ios", configurable: true });
    postSpy.mockRejectedValueOnce(new Error("403 forbidden"));
    expect(await syncDeviceTokenWithBackend("valid-token")).toBe(false);
    expect(postSpy).toHaveBeenCalledWith("/notifications/device-token", {
      token: "valid-token",
      platform: "ios",
      provider: "fcm",
    });
  });
});
