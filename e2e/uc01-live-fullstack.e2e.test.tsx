import React from "react";
import { Alert } from "react-native";
import { execFileSync } from "node:child_process";
import * as http from "node:http";
import * as path from "node:path";
import { AxiosError, type AxiosResponse, type InternalAxiosRequestConfig } from "axios";
import { describe, it, expect, jest, beforeEach, beforeAll, afterAll } from "@jest/globals";
import { render, fireEvent, waitFor, act } from "@testing-library/react-native";
import { NavigationContainer } from "@react-navigation/native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  resetMockSecureStore,
  getMockSecureStoreSnapshot,
} from "../src/test/setup";
import { RootStackParamList } from "@/app/navigation/types";
import { AuthNavigator } from "@/app/navigation/AuthNavigator";
import { axiosClient, BASE_URL } from "@/shared/api/axiosClient";
import {
  useAuthStore,
  setLogoutCleanupHandler,
} from "@/shared/stores/authStore";
import { ProfileScreen } from "@/modules/user/screens/ProfileScreen";
import { EditProfileScreen } from "@/modules/user/screens/EditProfileScreen";
import { ChangePasswordScreen } from "@/modules/user/screens/ChangePasswordScreen";
import { OwnerRequestScreen } from "@/modules/user/screens/OwnerRequestScreen";

const describeLive = process.env.LIVE_E2E === "1" ? describe : describe.skip;

const HELPER_PATH = path.resolve(
  __dirname,
  "../../be-datn/test/live-db-helper.cjs"
);

function dbHelper(...args: string[]): string {
  return execFileSync("node", [HELPER_PATH, ...args], {
    encoding: "utf8",
  }).trim();
}

const RootLiveStack = createNativeStackNavigator<RootStackParamList>();

const createLiveQueryClient = () => {
  const qc = new QueryClient({
    defaultOptions: {
      mutations: { retry: false, gcTime: 0 },
      queries: { retry: false, gcTime: 0 },
    },
  });
  setLogoutCleanupHandler(() => qc.clear());
  return qc;
};

const renderAuthStackLive = (qc: QueryClient) =>
  render(
    <QueryClientProvider client={qc}>
      <NavigationContainer>
        <AuthNavigator />
      </NavigationContainer>
    </QueryClientProvider>
  );

const renderAccountStackLive = (qc: QueryClient) =>
  render(
    <QueryClientProvider client={qc}>
      <NavigationContainer>
        <RootLiveStack.Navigator initialRouteName="MainTabs">
          <RootLiveStack.Screen name="MainTabs" component={ProfileScreen} />
          <RootLiveStack.Screen name="EditProfile" component={EditProfileScreen} />
          <RootLiveStack.Screen name="ChangePassword" component={ChangePasswordScreen} />
          <RootLiveStack.Screen name="OwnerRequest" component={OwnerRequestScreen} />
          <RootLiveStack.Screen name="Auth" component={AuthNavigator} />
        </RootLiveStack.Navigator>
      </NavigationContainer>
    </QueryClientProvider>
  );

const liveHttpAdapter = (
  config: InternalAxiosRequestConfig
): Promise<AxiosResponse> =>
  new Promise((resolve, reject) => {
    const rawUrl = config.url?.startsWith("http")
      ? config.url
      : `${(config.baseURL || "").replace(/\/+$/, "")}/${(config.url || "").replace(/^\/+/, "")}`;
    const target = new URL(rawUrl);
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
            // Leave raw string if not JSON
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

describeLive("mobile-app UC-01 Live Full-Stack HTTP + MySQL E2E", () => {
  jest.setTimeout(90000);

  const ts = Date.now();
  const prefix = `e2e-uc01-mob-${ts}-`;
  const adminEmail = `${prefix}admin@example.com`;
  const custEmail = `${prefix}cust@example.com`;
  const guestOwnerEmail = `${prefix}owner@example.com`;
  const initPass = "MobilePass1";
  const changedPass = "MobilePass2";
  const resetPass = "MobilePass3";

  beforeAll(() => {
    axiosClient.defaults.adapter = liveHttpAdapter;
    dbHelper("seed-user", adminEmail, initPass, "0", "1");
  });

  afterAll(() => {
    dbHelper("cleanup", prefix);
  });

  beforeEach(() => {
    jest.restoreAllMocks();
  });

  it("executes UC-01.6 -> UC-01.1 -> UC-01.4 -> UC-01.3 -> UC-01.7 Path A -> UC-01.2 -> UC-01.5 -> UC-01.7 Path B against live BE & MySQL", async () => {
    expect(BASE_URL).toContain("localhost:8089");

    const alertSpy = jest.spyOn(Alert, "alert").mockImplementation(() => {});
    resetMockSecureStore();
    act(() => {
      useAuthStore.setState({ user: null, isAuthenticated: false, isLoading: false });
    });

    // 1. UC-01.6: SignUp -> MySQL REG OTP -> POST /auth/verify-email -> SignIn prefilled
    const qcAuth = createLiveQueryClient();
    const authTree = renderAuthStackLive(qcAuth);

    fireEvent.press(authTree.getByText(/Đăng ký ngay/));
    fireEvent.changeText(authTree.getByPlaceholderText("Ví dụ: Nguyễn Văn A"), "Mobile Live User");
    fireEvent.changeText(authTree.getByPlaceholderText("nhap.email@example.com"), custEmail);
    fireEvent.changeText(authTree.getByPlaceholderText("0912345678"), "0912345678");
    fireEvent.changeText(authTree.getByPlaceholderText("Tối thiểu 6 ký tự"), initPass);
    fireEvent.changeText(authTree.getByPlaceholderText("Nhập lại mật khẩu"), initPass);
    fireEvent.press(authTree.getByText(/Tôi đồng ý với/));
    fireEvent.press(authTree.getByText("Đăng Ký Tài Khoản"));

    await waitFor(
      () => expect(authTree.getByText("Xác Thực Email")).toBeTruthy(),
      { timeout: 15000 }
    );
    expect(useAuthStore.getState().isAuthenticated).toBe(false);

    const regOtp = dbHelper("get-otp", custEmail, "REG");
    expect(regOtp).toMatch(/^\d{6}$/);

    fireEvent.changeText(authTree.getByTestId("otp-input-0"), regOtp);
    fireEvent.press(authTree.getByText("Xác Thực OTP"));

    await waitFor(() => expect(alertSpy).toHaveBeenCalled(), { timeout: 15000 });
    await act(async () => {
      alertSpy.mock.calls.at(-1)?.[2]?.[0]?.onPress?.();
    });
    await waitFor(() => expect(authTree.getByText("Đăng Nhập")).toBeTruthy());

    // 2. UC-01.1: Live BE rejects Admin login under audience='client', then permits verified Customer
    fireEvent.changeText(authTree.getByPlaceholderText("nhap.email@example.com"), adminEmail);
    fireEvent.changeText(authTree.getByPlaceholderText("••••••••"), initPass);
    fireEvent.press(authTree.getByText("Đăng Nhập"));

    await waitFor(
      () =>
        expect(
          authTree.getByText(/Quản trị viên|Admin accounts cannot sign in|not authorized/i)
        ).toBeTruthy(),
      { timeout: 15000 }
    );
    expect(getMockSecureStoreSnapshot().accessToken).toBeUndefined();

    fireEvent.changeText(authTree.getByPlaceholderText("nhap.email@example.com"), custEmail);
    fireEvent.changeText(authTree.getByPlaceholderText("••••••••"), initPass);
    fireEvent.press(authTree.getByText("Đăng Nhập"));

    await waitFor(
      () => expect(useAuthStore.getState().isAuthenticated).toBe(true),
      { timeout: 15000 }
    );
    expect(getMockSecureStoreSnapshot().accessToken).toBeTruthy();
    expect(useAuthStore.getState().user?.email).toBe(custEmail);
    authTree.unmount();

    // 3. Account Stack: UC-01.4 EditProfile -> UC-01.3 ChangePassword -> UC-01.7 Path A -> UC-01.2 Logout
    const qcAccount = createLiveQueryClient();
    const accountTree = renderAccountStackLive(qcAccount);

    // EditProfile
    fireEvent.press(accountTree.getByText("Thông tin cá nhân"));
    await waitFor(() => expect(accountTree.getByText("Lưu thay đổi")).toBeTruthy());
    fireEvent.changeText(accountTree.getByPlaceholderText("Nhập họ tên"), "Mobile Live Updated");
    fireEvent.changeText(accountTree.getByPlaceholderText("Nhập số điện thoại"), "+84987654321");
    fireEvent.press(accountTree.getByText("Lưu thay đổi"));

    await waitFor(
      () =>
        expect(alertSpy).toHaveBeenCalledWith(
          "Thành công",
          "Cập nhật thông tin cá nhân thành công.",
          expect.any(Array)
        ),
      { timeout: 15000 }
    );
    await act(async () => {
      alertSpy.mock.calls.at(-1)?.[2]?.[0]?.onPress?.();
    });

    const dbUserAfterPatch = JSON.parse(dbHelper("get-user", custEmail)) as {
      fullName: string;
      phoneNumber: string;
    };
    expect(dbUserAfterPatch.fullName).toBe("Mobile Live Updated");
    expect(dbUserAfterPatch.phoneNumber).toBe("+84987654321");

    // ChangePassword
    await waitFor(() => expect(accountTree.getByText("Đổi mật khẩu")).toBeTruthy());
    fireEvent.press(accountTree.getByText("Đổi mật khẩu"));
    await waitFor(() => expect(accountTree.getByText("Cập nhật mật khẩu")).toBeTruthy());
    fireEvent.changeText(accountTree.getByPlaceholderText("Nhập mật khẩu hiện tại"), initPass);
    fireEvent.changeText(accountTree.getByPlaceholderText("Tối thiểu 6 ký tự"), changedPass);
    fireEvent.changeText(accountTree.getByPlaceholderText("Nhập lại mật khẩu mới"), changedPass);
    fireEvent.press(accountTree.getByText("Cập nhật mật khẩu"));

    await waitFor(
      () =>
        expect(alertSpy).toHaveBeenCalledWith(
          "Thành công",
          "Đổi mật khẩu thành công.",
          expect.any(Array)
        ),
      { timeout: 15000 }
    );
    await act(async () => {
      alertSpy.mock.calls.at(-1)?.[2]?.[0]?.onPress?.();
    });

    // Logout -> live POST /auth/logout + full SecureStore wipe
    await waitFor(() => expect(accountTree.getByText("Đăng xuất")).toBeTruthy());
    fireEvent.press(accountTree.getByText("Đăng xuất"));
    const logoutBtn = alertSpy.mock.calls.at(-1)?.[2]?.[1];
    await act(async () => {
      await logoutBtn?.onPress?.();
    });
    expect(useAuthStore.getState().isAuthenticated).toBe(false);
    expect(getMockSecureStoreSnapshot()).toEqual({});
    accountTree.unmount();

    // 4. UC-01.5 ForgotPassword (RESET OTP from MySQL) -> ResetPassword -> Login -> OwnerRequest Path A & OwnerRegister Path B
    const qcReset = createLiveQueryClient();
    const resetTree = renderAuthStackLive(qcReset);

    fireEvent.press(resetTree.getByText("Quên mật khẩu?"));
    await waitFor(() => expect(resetTree.getByText("Gửi Mã Xác Nhận")).toBeTruthy());
    fireEvent.changeText(resetTree.getByPlaceholderText("nhap.email@example.com"), custEmail);
    fireEvent.press(resetTree.getByText("Gửi Mã Xác Nhận"));

    await waitFor(
      () => expect(resetTree.getByText("Xác Thực Mã OTP")).toBeTruthy(),
      { timeout: 15000 }
    );
    const resetOtp = dbHelper("get-otp", custEmail, "RESET");
    fireEvent.changeText(resetTree.getByTestId("otp-input-0"), resetOtp);
    fireEvent.press(resetTree.getByText("Xác Thực OTP"));

    await waitFor(
      () => expect(resetTree.getByText("Lưu Mật Khẩu Mới")).toBeTruthy(),
      { timeout: 15000 }
    );
    fireEvent.changeText(resetTree.getByPlaceholderText("Tối thiểu 6 ký tự"), resetPass);
    fireEvent.changeText(resetTree.getByPlaceholderText("Nhập lại mật khẩu mới"), resetPass);
    fireEvent.press(resetTree.getByText("Lưu Mật Khẩu Mới"));

    await waitFor(
      () =>
        expect(alertSpy).toHaveBeenCalledWith(
          "Thành Công",
          expect.any(String),
          expect.any(Array)
        ),
      { timeout: 15000 }
    );
    await act(async () => {
      alertSpy.mock.calls.at(-1)?.[2]?.[0]?.onPress?.();
    });
    await waitFor(() => expect(resetTree.getByText("Đăng Nhập")).toBeTruthy());

    // Log back in with reset password
    fireEvent.changeText(resetTree.getByPlaceholderText("••••••••"), resetPass);
    fireEvent.press(resetTree.getByText("Đăng Nhập"));
    await waitFor(
      () => expect(useAuthStore.getState().isAuthenticated).toBe(true),
      { timeout: 15000 }
    );
    resetTree.unmount();

    // UC-01.7 Path A Customer OwnerRequest live
    const qcOwnerA = createLiveQueryClient();
    const ownerATree = renderAccountStackLive(qcOwnerA);
    fireEvent.press(ownerATree.getByText("Đăng ký trở thành Chủ nhà"));
    await waitFor(() => expect(ownerATree.getByText("Gửi mã OTP")).toBeTruthy());
    fireEvent.changeText(ownerATree.getByPlaceholderText("Ví dụ: Homestay Đồi Thông"), "Pine Live Mobile");
    fireEvent.changeText(ownerATree.getByPlaceholderText("Số nhà, đường, quận/huyện, tỉnh/thành"), "Sapa, Lao Cai");
    fireEvent.press(ownerATree.getByText("Gửi mã OTP"));
    await waitFor(() => expect(dbHelper("get-otp", custEmail, "OWN")).toMatch(/^\d{6}$/), {
      timeout: 15000,
    });
    const ownOtpA = dbHelper("get-otp", custEmail, "OWN");
    fireEvent.changeText(ownerATree.getByPlaceholderText("Nhập 6 chữ số OTP"), ownOtpA);
    fireEvent.press(ownerATree.getByText("Xác thực OTP"));
    await waitFor(
      () => expect(ownerATree.getByText("Đã xác thực Email OTP")).toBeTruthy(),
      { timeout: 15000 }
    );
    fireEvent.press(ownerATree.getByText("Gửi yêu cầu xét duyệt"));
    await waitFor(
      () => expect(ownerATree.getByText("Đang chờ duyệt")).toBeTruthy(),
      { timeout: 15000 }
    );
    ownerATree.unmount();

    // Logout & test UC-01.7 Path B Guest OwnerRegister live
    await act(async () => {
      await useAuthStore.getState().logout();
    });
    const qcGuest = createLiveQueryClient();
    const guestTree = renderAuthStackLive(qcGuest);
    fireEvent.press(guestTree.getByText(/Đăng ký Chủ nhà ngay/));
    await waitFor(() => expect(guestTree.getByText("Đăng Ký Chủ Nhà")).toBeTruthy());

    fireEvent.changeText(guestTree.getByPlaceholderText("Ví dụ: Nguyễn Văn A"), "Host Live Mobile");
    fireEvent.changeText(guestTree.getByPlaceholderText("nhap.email@example.com"), guestOwnerEmail);
    fireEvent.changeText(guestTree.getByPlaceholderText("0912345678"), "0912345678");
    fireEvent.changeText(guestTree.getByPlaceholderText("6–255 ký tự (có chữ và số)"), initPass);
    fireEvent.changeText(guestTree.getByPlaceholderText("Nhập lại mật khẩu"), initPass);
    fireEvent.changeText(guestTree.getByPlaceholderText("Ví dụ: StayHub Villa Hội An"), "Hoi An Mobile Live");
    fireEvent.changeText(guestTree.getByPlaceholderText("Địa chỉ kinh doanh đầy đủ"), "88 Tran Phu, Hoi An");

    fireEvent.press(guestTree.getByText("Gửi mã OTP"));
    await waitFor(
      () => expect(dbHelper("get-otp", guestOwnerEmail, "OWN")).toMatch(/^\d{6}$/),
      { timeout: 15000 }
    );
    const ownOtpB = dbHelper("get-otp", guestOwnerEmail, "OWN");
    fireEvent.changeText(guestTree.getByPlaceholderText("Nhập 6 chữ số OTP"), ownOtpB);
    fireEvent.press(guestTree.getByText("Xác thực OTP"));
    await waitFor(
      () => expect(guestTree.getByText("Đã xác thực Email OTP")).toBeTruthy(),
      { timeout: 15000 }
    );
    fireEvent.press(guestTree.getByText("Hoàn tất đăng ký Chủ nhà"));
    await waitFor(
      () => expect(guestTree.getByText(/Mã đơn: #\d+/)).toBeTruthy(),
      { timeout: 15000 }
    );
  });
});
