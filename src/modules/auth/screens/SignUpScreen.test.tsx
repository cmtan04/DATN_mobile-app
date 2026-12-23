import React from "react";
import { Alert } from "react-native";
import { describe, it, expect, jest, beforeEach } from "@jest/globals";
import { render, fireEvent, waitFor, act } from "@testing-library/react-native";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  resetMockSecureStore,
  getMockSecureStoreSnapshot,
} from "../../../test/setup";
import { axiosClient } from "@/shared/api/axiosClient";
import { useAuthStore } from "@/shared/stores/authStore";
import { SignUpScreen } from "./SignUpScreen";
import { OtpVerifyScreen } from "./OtpVerifyScreen";

const createNav = () =>
  ({
    navigate: jest.fn(),
    canGoBack: jest.fn(() => true),
    goBack: jest.fn(),
  }) as unknown as React.ComponentProps<typeof SignUpScreen>["navigation"];

describe("US6: SignUpScreen & OtpVerifyScreen (REG)", () => {
  beforeEach(() => {
    resetMockSecureStore();
    jest.restoreAllMocks();
    jest.useRealTimers();
    useAuthStore.setState({ user: null, isAuthenticated: false, isLoading: false });
  });

  it("blocks invalid phone or weak password and registers without storing tokens, routing to OtpVerify REG", async () => {
    const postSpy = jest.spyOn(axiosClient, "post").mockResolvedValueOnce({
      data: { message: "Đăng ký thành công. Vui lòng kiểm tra email." },
    } as never);
    const qc = new QueryClient({
      defaultOptions: { mutations: { retry: false, gcTime: 0 }, queries: { retry: false, gcTime: 0 } },
    });
    const nav = createNav();
    const { getByPlaceholderText, getByText, queryByText } = render(
      <QueryClientProvider client={qc}>
        <SignUpScreen
          navigation={nav}
          route={{ key: "SignUp-1", name: "SignUp" }}
        />
      </QueryClientProvider>
    );

    fireEvent.changeText(getByPlaceholderText("Ví dụ: Nguyễn Văn A"), "Nguyễn Văn An");
    fireEvent.changeText(getByPlaceholderText("nhap.email@example.com"), "an@example.com");
    fireEvent.changeText(getByPlaceholderText("0912345678"), "12345");
    fireEvent.changeText(getByPlaceholderText("Tối thiểu 6 ký tự"), "123456");
    fireEvent.changeText(getByPlaceholderText("Nhập lại mật khẩu"), "123456");
    fireEvent.press(getByText("Đăng Ký Tài Khoản"));

    expect(postSpy).not.toHaveBeenCalled();

    fireEvent.changeText(getByPlaceholderText("0912345678"), "+84912345678");
    fireEvent.changeText(getByPlaceholderText("Tối thiểu 6 ký tự"), "Pass1234");
    fireEvent.changeText(getByPlaceholderText("Nhập lại mật khẩu"), "Pass1234");
    fireEvent.press(getByText("Đăng Ký Tài Khoản"));

    // Agreeing to the terms is the guest's own act, never a default.
    expect(getByText("Bạn cần đồng ý với Điều khoản dịch vụ")).toBeTruthy();
    expect(postSpy).not.toHaveBeenCalled();

    fireEvent.press(getByText(/Tôi đồng ý với/));
    expect(queryByText("Bạn cần đồng ý với Điều khoản dịch vụ")).toBeNull();
    fireEvent.press(getByText("Đăng Ký Tài Khoản"));

    await waitFor(() => {
      expect(postSpy).toHaveBeenCalledWith("/auth/sign-up", {
        fullName: "Nguyễn Văn An",
        email: "an@example.com",
        phoneNumber: "+84912345678",
        password: "Pass1234",
      });
    });

    expect(useAuthStore.getState().isAuthenticated).toBe(false);
    expect(getMockSecureStoreSnapshot().accessToken).toBeUndefined();
    expect(nav.navigate).toHaveBeenCalledWith("OtpVerify", {
      email: "an@example.com",
      purpose: "REG",
    });
  });

  it("verifies email via POST /auth/verify-email, handles REG resend & autoSend, then navigates to SignIn", async () => {
    jest.useFakeTimers();
    const alertSpy = jest.spyOn(Alert, "alert").mockImplementation(() => {});
    const postSpy = jest
      .spyOn(axiosClient, "post")
      .mockResolvedValueOnce({ data: { success: true, message: "OTP sent" } } as never)
      .mockResolvedValueOnce({ data: { success: true, message: "Verified" } } as never)
      .mockResolvedValueOnce({ data: { success: true, message: "Resent" } } as never);

    const qc = new QueryClient({
      defaultOptions: { mutations: { retry: false, gcTime: 0 }, queries: { retry: false, gcTime: 0 } },
    });
    const nav = createNav() as unknown as React.ComponentProps<typeof OtpVerifyScreen>["navigation"];

    const { getByTestId, getByText } = render(
      <QueryClientProvider client={qc}>
        <OtpVerifyScreen
          navigation={nav}
          route={{
            key: "OtpVerify-1",
            name: "OtpVerify",
            params: { email: "an@example.com", purpose: "REG", autoSend: true },
          }}
        />
      </QueryClientProvider>
    );

    await waitFor(() => {
      expect(postSpy).toHaveBeenCalledWith("/otp/send", {
        email: "an@example.com",
        purpose: "REG",
      });
    });

    act(() => {
      jest.advanceTimersByTime(60_000);
    });

    await waitFor(() => {
      expect(getByText("Gửi lại mã OTP")).toBeTruthy();
    });

    fireEvent.press(getByText("Gửi lại mã OTP"));
    await waitFor(() => {
      expect(postSpy).toHaveBeenCalledTimes(2);
    });

    fireEvent.changeText(getByTestId("otp-input-0"), "654321");
    fireEvent.press(getByText("Xác Thực OTP"));

    await waitFor(() => {
      expect(postSpy).toHaveBeenCalledWith("/auth/verify-email", {
        email: "an@example.com",
        otp: "654321",
      });
    });

    expect(alertSpy).toHaveBeenCalled();
    const alertButtons = alertSpy.mock.calls[0]?.[2];
    alertButtons?.[0]?.onPress?.();
    expect(nav.navigate).toHaveBeenCalledWith("SignIn", { email: "an@example.com" });
    jest.useRealTimers();
  });
});
