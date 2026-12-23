import React from "react";
import { describe, it, expect, jest, beforeEach } from "@jest/globals";
import { render, fireEvent, waitFor } from "@testing-library/react-native";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  resetMockSecureStore,
  seedMockSecureStore,
  getMockSecureStoreSnapshot,
} from "../../../test/setup";
import { axiosClient } from "@/shared/api/axiosClient";
import { useAuthStore } from "@/shared/stores/authStore";
import { ADMIN_PORTAL_BLOCKED_MESSAGE } from "@/shared/utils/authValidation";
import { SignInScreen } from "./SignInScreen";

const appNavigation = { canGoBack: () => true, goBack: jest.fn() };
const createTestNavigation = () =>
  ({
    navigate: jest.fn(),
    getParent: () => appNavigation,
    setParams: jest.fn(),
  }) as unknown as React.ComponentProps<typeof SignInScreen>["navigation"];

const createTestRoute = (params?: { email?: string }) =>
  ({
    key: "SignIn-1",
    name: "SignIn",
    params,
  }) as React.ComponentProps<typeof SignInScreen>["route"];

const renderSignIn = (routeParams?: { email?: string }) => {
  const qc = new QueryClient({
    defaultOptions: {
      mutations: { retry: false, gcTime: 0 },
      queries: { retry: false, gcTime: 0 },
    },
  });
  const navigation = createTestNavigation();
  const route = createTestRoute(routeParams);
  const view = render(
    <QueryClientProvider client={qc}>
      <SignInScreen navigation={navigation} route={route} />
    </QueryClientProvider>
  );
  return { ...view, navigation };
};

describe("US1: SignInScreen & authStore client scope", () => {
  beforeEach(() => {
    resetMockSecureStore();
    jest.restoreAllMocks();
    useAuthStore.setState({ user: null, isAuthenticated: false, isLoading: false });
  });

  it("sends audience='client', fetches GET /users/me when user omitted, and commits auth", async () => {
    const postSpy = jest.spyOn(axiosClient, "post").mockResolvedValueOnce({
      data: { accessToken: "acc-1", refreshToken: "ref-1", message: "OK" },
    } as never);
    const getSpy = jest.spyOn(axiosClient, "get").mockResolvedValueOnce({
      data: {
        id: 7,
        email: "khach@example.com",
        userRole: 2,
        ownerRequestStatus: 0,
        status: "ACTIVE",
        profile: { fullName: "Khách", phoneNumber: "0912345678" },
      },
    } as never);

    const { getByPlaceholderText, getByText } = renderSignIn({
      email: "khach@example.com",
    });

    fireEvent.changeText(getByPlaceholderText("••••••••"), "Pass1234");
    fireEvent.press(getByText("Đăng Nhập"));

    await waitFor(() => {
      expect(useAuthStore.getState().isAuthenticated).toBe(true);
    });

    expect(postSpy).toHaveBeenCalledWith("/auth/sign-in", {
      email: "khach@example.com",
      password: "Pass1234",
      rememberMe: true,
      audience: "client",
    });
    expect(getSpy).toHaveBeenCalledWith("/users/me");
    expect(useAuthStore.getState().user?.email).toBe("khach@example.com");
    expect(appNavigation.goBack).toHaveBeenCalled();
  });

  it("rejects Admin (userRole === 0) on login and wipes temporary tokens", async () => {
    jest.spyOn(axiosClient, "post").mockResolvedValueOnce({
      data: { accessToken: "admin-acc", refreshToken: "admin-ref" },
    } as never);
    jest.spyOn(axiosClient, "get").mockResolvedValueOnce({
      data: {
        id: 1,
        email: "admin@example.com",
        userRole: 0,
        profile: { fullName: "Admin", phoneNumber: "0912345678" },
      },
    } as never);

    const { getByPlaceholderText, getByText } = renderSignIn();
    fireEvent.changeText(getByPlaceholderText("nhap.email@example.com"), "admin@example.com");
    fireEvent.changeText(getByPlaceholderText("••••••••"), "Pass1234");
    fireEvent.press(getByText("Đăng Nhập"));

    await waitFor(() => {
      expect(getByText(ADMIN_PORTAL_BLOCKED_MESSAGE)).toBeTruthy();
    });

    expect(useAuthStore.getState().isAuthenticated).toBe(false);
    expect(getMockSecureStoreSnapshot().accessToken).toBeUndefined();
    expect(getMockSecureStoreSnapshot().refreshToken).toBeUndefined();
  });

  it("cleans up temporary tokens in catch if GET /users/me fails after sign-in", async () => {
    jest.spyOn(axiosClient, "post").mockResolvedValueOnce({
      data: { accessToken: "tmp-acc", refreshToken: "tmp-ref" },
    } as never);
    jest.spyOn(axiosClient, "get").mockRejectedValueOnce({
      response: { data: { message: "Không thể tải hồ sơ người dùng" } },
    });

    const { getByPlaceholderText, getByText } = renderSignIn();
    fireEvent.changeText(getByPlaceholderText("nhap.email@example.com"), "u@example.com");
    fireEvent.changeText(getByPlaceholderText("••••••••"), "Pass1234");
    fireEvent.press(getByText("Đăng Nhập"));

    await waitFor(() => {
      expect(getByText("Không thể tải hồ sơ người dùng")).toBeTruthy();
    });

    expect(getMockSecureStoreSnapshot().accessToken).toBeUndefined();
    expect(useAuthStore.getState().isAuthenticated).toBe(false);
  });

  it("rejects restored Admin session inside authStore.initializeAuth", async () => {
    seedMockSecureStore({
      accessToken: "admin-boot-acc",
      refreshToken: "admin-boot-ref",
      fcmPushToken: "push-boot",
    });
    jest.spyOn(axiosClient, "get").mockResolvedValueOnce({
      data: { id: 1, email: "admin@stayhub.vn", userRole: 0 },
    } as never);

    await useAuthStore.getState().initializeAuth();

    expect(useAuthStore.getState().isAuthenticated).toBe(false);
    expect(useAuthStore.getState().user).toBeNull();
    expect(getMockSecureStoreSnapshot().accessToken).toBeUndefined();
    expect(getMockSecureStoreSnapshot().fcmPushToken).toBeUndefined();
  });

  it("offers unverified-email shortcut to OtpVerify (REG, autoSend) for BE 'Email is not verified' and navigates to OwnerRegister", async () => {
    jest.spyOn(axiosClient, "post").mockRejectedValueOnce({
      response: { data: { message: "Email is not verified" } },
    });

    const { getByPlaceholderText, getByText, navigation } = renderSignIn();
    fireEvent.changeText(getByPlaceholderText("nhap.email@example.com"), "new@example.com");
    fireEvent.changeText(getByPlaceholderText("••••••••"), "Pass1234");
    fireEvent.press(getByText("Đăng Nhập"));

    await waitFor(() => {
      expect(getByText("Xác thực email ngay")).toBeTruthy();
    });

    fireEvent.press(getByText("Xác thực email ngay"));
    expect(navigation.navigate).toHaveBeenCalledWith("OtpVerify", {
      email: "new@example.com",
      purpose: "REG",
      autoSend: true,
    });

    fireEvent.press(getByText(/Đăng ký Chủ nhà ngay/i));
    expect(navigation.navigate).toHaveBeenCalledWith("OwnerRegister");
  });
});
