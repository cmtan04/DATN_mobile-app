import React from "react";
import { Platform } from "react-native";
import { spawn, type ChildProcess } from "node:child_process";
import * as fs from "node:fs";
import * as http from "node:http";
import * as path from "node:path";
import { AxiosError, type AxiosResponse, type InternalAxiosRequestConfig } from "axios";
import { describe, it, expect, jest, beforeAll, afterAll, beforeEach } from "@jest/globals";
import { render, fireEvent, waitFor, act } from "@testing-library/react-native";
import { NavigationContainer } from "@react-navigation/native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import * as Device from "expo-device";
import * as Notifications from "expo-notifications";
import {
  resetMockSecureStore,
  getMockSecureStoreSnapshot,
} from "../src/test/setup";
import { RootStackParamList } from "@/app/navigation/types";
import { axiosClient } from "@/shared/api/axiosClient";
import {
  useAuthStore,
  setLogoutCleanupHandler,
} from "@/shared/stores/authStore";
import { authService } from "@/modules/auth/services/authService";
import { HomeScreen } from "@/modules/location/screens/HomeScreen";
import { NotificationsScreen } from "@/modules/user/screens/NotificationsScreen";
import {
  registerForPushNotificationsAsync,
  syncDeviceTokenWithBackend,
} from "@/shared/services/pushNotificationService";
import { NotificationItem } from "@/shared/types";

jest.mock("expo-notifications", () => ({
  AndroidImportance: { MAX: 5 },
  setNotificationHandler: jest.fn(),
  setNotificationChannelAsync: jest.fn(async () => undefined),
  getPermissionsAsync: jest.fn(async () => ({ status: "granted" })),
  requestPermissionsAsync: jest.fn(async () => ({ status: "granted" })),
  getDevicePushTokenAsync: jest.fn(async () => ({ data: "e2e-live-fcm-token" })),
  addNotificationReceivedListener: jest.fn(() => ({ remove: jest.fn() })),
  addNotificationResponseReceivedListener: jest.fn(() => ({ remove: jest.fn() })),
  getLastNotificationResponseAsync: jest.fn(async () => null),
}));

const describeLive = process.env.LIVE_E2E === "1" ? describe : describe.skip;

const BE_DATN_DIR =
  process.env.BE_DATN_DIR ?? path.resolve(__dirname, "../../be-datn");
const LIVE_PORT = Number(process.env.UC02_LIVE_PORT ?? 8092);
const LIVE_BASE_URL = `http://127.0.0.1:${LIVE_PORT}`;

const parseEnvFileSilently = (filePath: string): Record<string, string> => {
  if (!fs.existsSync(filePath)) return {};
  const raw = fs.readFileSync(filePath, "utf8");
  const out: Record<string, string> = {};
  for (const line of raw.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eq = trimmed.indexOf("=");
    if (eq <= 0) continue;
    const key = trimmed.slice(0, eq).trim();
    let val = trimmed.slice(eq + 1).trim();
    if (
      (val.startsWith("\"") && val.endsWith("\"")) ||
      (val.startsWith("'") && val.endsWith("'"))
    ) {
      val = val.slice(1, -1);
    }
    out[key] = val;
  }
  return out;
};

const liveHttpAdapter = (
  config: InternalAxiosRequestConfig
): Promise<AxiosResponse> =>
  new Promise((resolve, reject) => {
    const rawUrl = config.url?.startsWith("http")
      ? config.url
      : `${(config.baseURL || LIVE_BASE_URL).replace(/\/+$/, "")}/${(config.url || "").replace(/^\/+/, "")}`;
    const target = new URL(rawUrl);
    if (config.params && typeof config.params === "object") {
      for (const [k, v] of Object.entries(config.params as Record<string, unknown>)) {
        if (v !== undefined && v !== null) {
          target.searchParams.set(k, String(v));
        }
      }
    }
    const bodyStr =
      typeof config.data === "string"
        ? config.data
        : config.data !== undefined && config.data !== null
          ? JSON.stringify(config.data)
          : undefined;
    const reqHeaders: Record<string, string> = {};
    const configHeaders =
      typeof (config.headers as { toJSON?: () => Record<string, unknown> })?.toJSON === "function"
        ? (config.headers as { toJSON: () => Record<string, unknown> }).toJSON()
        : ((config.headers as unknown as Record<string, unknown>) || {});
    for (const [k, v] of Object.entries(configHeaders)) {
      if (v !== undefined && v !== null) reqHeaders[k] = String(v);
    }
    if (bodyStr && !reqHeaders["Content-Length"] && !reqHeaders["content-length"]) {
      reqHeaders["Content-Length"] = String(Buffer.byteLength(bodyStr));
    }

    const req = http.request(
      target,
      { method: (config.method || "GET").toUpperCase(), headers: reqHeaders },
      (res) => {
        const chunks: Buffer[] = [];
        res.on("data", (chunk: Buffer) => chunks.push(chunk));
        res.on("end", () => {
          const text = Buffer.concat(chunks).toString("utf8");
          let parsed: unknown = text;
          try {
            parsed = text ? JSON.parse(text) : {};
          } catch {
            // Preserve plain text body
          }
          const status = res.statusCode || 500;
          const axiosRes: AxiosResponse = {
            data: parsed,
            status,
            statusText: res.statusMessage || "",
            headers: res.headers,
            config,
            request: req,
          };
          if (status >= 200 && status < 300) {
            resolve(axiosRes);
          } else {
            reject(
              new AxiosError(
                `Request failed with status code ${status}`,
                status >= 500 ? "ERR_BAD_RESPONSE" : "ERR_BAD_REQUEST",
                config,
                req,
                axiosRes
              )
            );
          }
        });
      }
    );
    req.on("error", (err) => reject(err));
    if (bodyStr) req.write(bodyStr);
    req.end();
  });

const waitForHttpReady = async (baseUrl: string, timeoutMs = 30000): Promise<void> => {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    const ok = await new Promise<boolean>((resolve) => {
      const req = http.get(`${baseUrl}/locations/location-types`, (res) => {
        res.resume();
        resolve((res.statusCode ?? 500) < 500);
      });
      req.on("error", () => resolve(false));
      req.setTimeout(1000, () => {
        req.destroy();
        resolve(false);
      });
    });
    if (ok) return;
    await new Promise((r) => setTimeout(r, 300));
  }
  throw new Error(`Timed out waiting for be-datn at ${baseUrl}`);
};

const RootLiveStack = createNativeStackNavigator<RootStackParamList>();

const createLiveQueryClient = () => {
  const qc = new QueryClient({
    defaultOptions: {
      queries: { retry: false, gcTime: 0 },
      mutations: { retry: false, gcTime: 0 },
    },
  });
  setLogoutCleanupHandler(() => qc.clear());
  return qc;
};

describeLive("mobile-app UC-02 Live Full-Stack HTTP + MySQL E2E", () => {
  jest.setTimeout(90000);

  const ts = Date.now();
  const tempSchema = `datn_e2e_mob_uc02_${ts}`;
  const userAEmail = `e2e-uc02-mob-a-${ts}@example.com`;
  const userBEmail = `e2e-uc02-mob-b-${ts}@example.com`;
  const userPass = "MobileUc02Pass1!";

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  let mysqlConn: any = null;
  const busyEmail = `e2e-uc02-mob-busy-${ts}@example.com`;
  let serverProc: ChildProcess | null = null;
  let schemaCreated = false;
  let userAId = 0;
  let userBId = 0;
  let notifA1Id = 0;
  let notifB1Id = 0;
  const originalBaseUrl = axiosClient.defaults.baseURL;
  const originalAdapter = axiosClient.defaults.adapter;
  const originalOS = Platform.OS;

  beforeAll(async () => {
    const worktreeEnvPath = path.join(BE_DATN_DIR, ".env");
    const mainRepoEnvPath = path.resolve(__dirname, "../../be-datn/.env");
    const beEnv = {
      ...parseEnvFileSilently(mainRepoEnvPath),
      ...parseEnvFileSilently(worktreeEnvPath),
      ...process.env,
    };
    const dbHost = beEnv.DB_HOST || "127.0.0.1";
    const dbPort = Number(beEnv.DB_PORT || 3306);
    const dbUser = beEnv.DB_USERNAME || "root";
    const dbPassword = beEnv.DB_PASSWORD ?? "";

    // Reuse mysql2 & bcrypt from BE_DATN_DIR without touching protected mobile-app package.json
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const mysql = require(path.join(BE_DATN_DIR, "node_modules/mysql2/promise"));
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const bcrypt = require(path.join(BE_DATN_DIR, "node_modules/bcrypt"));

    mysqlConn = await mysql.createConnection({
      host: dbHost,
      port: dbPort,
      user: dbUser,
      password: dbPassword,
      charset: "utf8mb4",
    });
    await mysqlConn.query(`CREATE DATABASE \`${tempSchema}\``);
    schemaCreated = true;

    serverProc = spawn("node", ["dist/main.js"], {
      cwd: BE_DATN_DIR,
      env: {
        ...beEnv,
        PORT: String(LIVE_PORT),
        DB_HOST: dbHost,
        DB_PORT: String(dbPort),
        DB_USERNAME: dbUser,
        DB_PASSWORD: dbPassword,
        DB_DATABASE: tempSchema,
        TYPEORM_SYNC: "true",
      },
      stdio: ["ignore", "pipe", "pipe"],
    });

    await waitForHttpReady(LIVE_BASE_URL, 45000);
    await mysqlConn.query(`USE \`${tempSchema}\``);

    const passwordHash = await bcrypt.hash(userPass, 10);
    const seedUser = async (email: string, fullName: string): Promise<number> => {
      const [profileRes] = await mysqlConn.execute(
        "INSERT INTO tb_user_profile (fullName, phoneNumber, avatarUrl) VALUES (?, ?, ?)",
        [fullName, "0912345678", null]
      );
      const [userRes] = await mysqlConn.execute(
        "INSERT INTO tb_user_default (email, password, userRole, status, isEmailVerified, isApplyingForOwner, ownerRequestStatus, userProfileId) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
        [email, passwordHash, 2, 0, 1, 0, 0, profileRes.insertId]
      );
      return Number(userRes.insertId);
    };

    userAId = await seedUser(userAEmail, "E2E Mobile User A");
    userBId = await seedUser(userBEmail, "E2E Mobile User B");

    const [nA1] = await mysqlConn.execute(
      "INSERT INTO tb_notification (userId, title, message, isRead, type, eventKey) VALUES (?, ?, ?, ?, ?, ?)",
      [
        userAId,
        "Thanh toán BK-LIVE-1",
        "Đơn đặt phòng BK-LIVE-1 đã xác nhận.",
        0,
        "PAYMENT_SUCCEEDED",
        `e2e:${ts}:a1`,
      ]
    );
    notifA1Id = Number(nA1.insertId);

    await mysqlConn.execute(
      "INSERT INTO tb_notification (userId, title, message, isRead, type, eventKey) VALUES (?, ?, ?, ?, ?, ?)",
      [
        userAId,
        "Thông báo chung A",
        "Nội dung chung cho User A.",
        0,
        "GENERAL",
        `e2e:${ts}:a2`,
      ]
    );

    const [nB1] = await mysqlConn.execute(
      "INSERT INTO tb_notification (userId, title, message, isRead, type, eventKey) VALUES (?, ?, ?, ?, ?, ?)",
      [
        userBId,
        "Thông báo riêng User B",
        "Chỉ User B được phép xem.",
        0,
        "BOOKING_CANCELLED",
        `e2e:${ts}:b1`,
      ]
    );
    notifB1Id = Number(nB1.insertId);

    const busyId = await seedUser(busyEmail, "E2E Mobile Busy User");
    await mysqlConn.query(
      "INSERT INTO tb_notification (userId, title, message, isRead, type, eventKey) VALUES ?",
      [
        Array.from({ length: 130 }, (_, i) => [
          busyId,
          `Tin số ${i + 1}`,
          "E2E",
          0,
          "GENERAL",
          `e2e:${ts}:busy${i}`,
        ]),
      ]
    );

    axiosClient.defaults.baseURL = LIVE_BASE_URL;
    axiosClient.defaults.adapter = liveHttpAdapter;
  });

  afterAll(async () => {
    axiosClient.defaults.baseURL = originalBaseUrl;
    axiosClient.defaults.adapter = originalAdapter;
    Object.defineProperty(Platform, "OS", { value: originalOS, configurable: true });
    if (serverProc && !serverProc.killed) {
      serverProc.kill();
      await new Promise((r) => setTimeout(r, 300));
    }
    try {
      if (schemaCreated && mysqlConn) {
        await mysqlConn.query(`DROP DATABASE IF EXISTS \`${tempSchema}\``);
      }
    } finally {
      await mysqlConn?.end();
    }
  });

  beforeEach(() => {
    jest.restoreAllMocks();
    resetMockSecureStore();
    Object.defineProperty(Device, "isDevice", { value: true, configurable: true });
    Object.defineProperty(Platform, "OS", { value: "android", configurable: true });
    act(() => {
      useAuthStore.setState({ user: null, isAuthenticated: false, isLoading: false });
    });
  });

  it("reaches the notifications after the first 100", async () => {
    const auth = await authService.login({
      email: busyEmail,
      password: userPass,
      audience: "client",
    });
    const headers = { Authorization: `Bearer ${auth.accessToken}` };
    const me = (await axiosClient.get("/users/me", { headers })).data;
    await act(() =>
      useAuthStore.getState().setAuth(me, auth.accessToken!, auth.refreshToken!)
    );
    const tree = render(
      <QueryClientProvider client={createLiveQueryClient()}>
        <NavigationContainer>
          <RootLiveStack.Navigator>
            <RootLiveStack.Screen name="Notifications" component={NotificationsScreen} />
          </RootLiveStack.Navigator>
        </NavigationContainer>
      </QueryClientProvider>
    );
    const shown = () => tree.getByTestId("notifications-list").props.data.length;
    await waitFor(() => expect(shown()).toBe(100), { timeout: 15000 });
    fireEvent.press(tree.getByText("Xem thông báo cũ hơn"));
    await waitFor(() => expect(shown()).toBe(130), { timeout: 15000 });
    expect(tree.queryByText("Xem thông báo cũ hơn")).toBeNull();

    fireEvent.press(tree.getByRole("button", { name: "Đánh dấu tất cả là đã đọc" }));
    await waitFor(
      () =>
        expect(
          tree.queryAllByRole("button", { name: "Đánh dấu tất cả là đã đọc" }).length
        ).toBe(0),
      { timeout: 15000 }
    );
    const saved = await axiosClient.get("/notifications/me", {
      headers,
      params: { includeUnreadCount: true },
    });
    expect(saved.data.unreadCount).toBe(0);
    tree.unmount();
  });

  it("verifies UC-02.1, UC-02.2 (200/repeat/403/404 resync), UC-02.4 (FCM & deny), and multi-account isolation against live be-datn + MySQL", async () => {
    // 1. Login User A via real POST /auth/sign-in (audience: "client")
    const authA = await authService.login({
      email: userAEmail,
      password: userPass,
      audience: "client",
    });
    const meA = authA.user ?? (await axiosClient.get("/users/me", { headers: { Authorization: `Bearer ${authA.accessToken}` } }).then((r) => r.data));
    await act(async () => {
      await useAuthStore
        .getState()
        .setAuth(meA, authA.accessToken!, authA.refreshToken!);
    });

    // 2. UC-02.4 permission denied -> null & 0 rows in tb_user_device_token
    jest.spyOn(Notifications, "getPermissionsAsync").mockResolvedValueOnce({
      status: "undetermined",
    } as never);
    jest.spyOn(Notifications, "requestPermissionsAsync").mockResolvedValueOnce({
      status: "denied",
    } as never);
    expect(await registerForPushNotificationsAsync()).toBeNull();

    const [rowsBefore] = await mysqlConn.execute(
      "SELECT id FROM tb_user_device_token WHERE userId = ?",
      [userAId]
    );
    expect(rowsBefore).toHaveLength(0);

    // 3. UC-02.4 permission granted -> register with provider: "fcm" & verify DB row
    jest.spyOn(Notifications, "getPermissionsAsync").mockResolvedValueOnce({
      status: "granted",
    } as never);
    const deviceToken = `e2e-live-fcm-${ts}`;
    jest.spyOn(Notifications, "getDevicePushTokenAsync").mockResolvedValueOnce({
      data: deviceToken,
    } as never);

    const obtainedToken = await registerForPushNotificationsAsync();
    expect(obtainedToken).toBe(deviceToken);
    expect(await syncDeviceTokenWithBackend(obtainedToken!)).toBe(true);

    const [rowsAfterA] = await mysqlConn.execute(
      "SELECT userId, platform, provider FROM tb_user_device_token WHERE token = ?",
      [deviceToken]
    );
    expect(rowsAfterA).toHaveLength(1);
    expect(rowsAfterA[0]).toMatchObject({
      userId: userAId,
      platform: "android",
      provider: "fcm",
    });

    // 4. UC-02.1 + UC-02.2: HomeScreen badge -> NotificationsScreen -> mark read -> 403/404 resync
    const qc = createLiveQueryClient();
    const tree = render(
      <QueryClientProvider client={qc}>
        <NavigationContainer>
          <RootLiveStack.Navigator initialRouteName="MainTabs">
            <RootLiveStack.Screen name="MainTabs" component={HomeScreen} />
            <RootLiveStack.Screen
              name="Notifications"
              component={NotificationsScreen}
            />
          </RootLiveStack.Navigator>
        </NavigationContainer>
      </QueryClientProvider>
    );

    await waitFor(
      () =>
        expect(tree.getByTestId("home-notification-badge-text").props.children).toBe(
          "2"
        ),
      { timeout: 15000 }
    );

    fireEvent.press(tree.getByTestId("home-notification-bell"));
    await waitFor(() =>
      expect(tree.getByText("Thanh toán BK-LIVE-1")).toBeTruthy()
    );
    expect(tree.getByText("Thanh toán thành công")).toBeTruthy();
    expect(tree.getByText("Chung")).toBeTruthy();

    fireEvent.press(tree.getByTestId(`notification-item-${notifA1Id}`));
    await waitFor(
      () =>
        expect(tree.queryByTestId(`notification-unread-dot-${notifA1Id}`)).toBeNull(),
      { timeout: 15000 }
    );

    // Repeat tap on already-read item stays unreadCount = 1 in DB & cache
    fireEvent.press(tree.getByTestId(`notification-item-${notifA1Id}`));
    const cachedAfterRead = qc.getQueryData<{
      items: NotificationItem[];
      unreadCount: number;
    }>(["user", "notifications", userAId]);
    expect(cachedAfterRead?.unreadCount).toBe(1);

    // Inject User B's foreign notification ID into User A cache -> tap -> live 403 error & resync
    act(() => {
      qc.setQueryData(["user", "notifications", userAId], {
        items: [
          {
            id: notifB1Id,
            userId: userBId,
            type: "BOOKING_CANCELLED",
            title: "Foreign Item",
            message: "Should 403",
            isRead: false,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
          },
          ...(cachedAfterRead?.items ?? []),
        ],
        unreadCount: 2,
      });
    });

    await waitFor(() => expect(tree.getByText("Foreign Item")).toBeTruthy());
    fireEvent.press(tree.getByTestId(`notification-item-${notifB1Id}`));
    await waitFor(() =>
      expect(tree.getByTestId("notifications-error-banner")).toBeTruthy()
    );
    await waitFor(() => expect(tree.queryByText("Foreign Item")).toBeNull());

    // Inject non-existent ID -> tap -> live 404 error & resync
    const ghostId = 999999;
    act(() => {
      qc.setQueryData(["user", "notifications", userAId], {
        items: [
          {
            id: ghostId,
            userId: userAId,
            type: "GENERAL",
            title: "Ghost Item",
            message: "Should 404",
            isRead: false,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
          },
        ],
        unreadCount: 1,
      });
    });
    await waitFor(() => expect(tree.getByText("Ghost Item")).toBeTruthy());
    fireEvent.press(tree.getByTestId(`notification-item-${ghostId}`));
    await waitFor(() =>
      expect(tree.getByTestId("notifications-error-banner")).toBeTruthy()
    );
    await waitFor(() => expect(tree.queryByText("Ghost Item")).toBeNull());

    // 5. Logout User A -> zero local tokens/cache -> login User B -> strict isolation & token ownership transfer
    await act(async () => {
      await useAuthStore.getState().logout();
    });
    expect(getMockSecureStoreSnapshot().accessToken).toBeUndefined();
    expect(getMockSecureStoreSnapshot().fcmPushToken).toBeUndefined();
    // The server must stop sending User A's notifications to this phone.
    const [rowsAfterLogout] = await mysqlConn.execute(
      "SELECT id FROM tb_user_device_token WHERE token = ? AND deletedAt IS NULL",
      [deviceToken]
    );
    expect(rowsAfterLogout).toHaveLength(0);
    expect(qc.getQueryData(["user", "notifications", userAId])).toBeUndefined();
    expect(
      qc
        .getQueryCache()
        .findAll({ queryKey: ["user", "notifications"] })
        .every((q) => q.state.data === undefined)
    ).toBe(true);

    const authB = await authService.login({
      email: userBEmail,
      password: userPass,
      audience: "client",
    });
    const meB = authB.user ?? (await axiosClient.get("/users/me", { headers: { Authorization: `Bearer ${authB.accessToken}` } }).then((r) => r.data));
    await act(async () => {
      await useAuthStore
        .getState()
        .setAuth(meB, authB.accessToken!, authB.refreshToken!);
    });

    expect(await syncDeviceTokenWithBackend(deviceToken)).toBe(true);
    const [rowsAfterB] = await mysqlConn.execute(
      "SELECT userId, provider FROM tb_user_device_token WHERE token = ?",
      [deviceToken]
    );
    expect(rowsAfterB[0]).toMatchObject({ userId: userBId, provider: "fcm" });

    await waitFor(() =>
      expect(tree.getByText("Thông báo riêng User B")).toBeTruthy()
    );
    expect(tree.queryByText("Thanh toán BK-LIVE-1")).toBeNull();

    // 6. Opening the app without a network keeps User B signed in, and the session still works after
    const liveAdapter = axiosClient.defaults.adapter;
    axiosClient.defaults.adapter = () => Promise.reject(new Error("Network Error"));
    await act(() => useAuthStore.getState().initializeAuth());
    expect(useAuthStore.getState()).toMatchObject({
      isAuthenticated: true,
      user: { id: userBId },
    });

    axiosClient.defaults.adapter = liveAdapter;
    await act(() => useAuthStore.getState().initializeAuth());
    expect(useAuthStore.getState().user?.id).toBe(userBId);
  });
});
