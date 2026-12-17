import React from "react";
import { Alert } from "react-native";
import { describe, it, expect, jest, beforeEach } from "@jest/globals";
import { render, fireEvent, waitFor } from "@testing-library/react-native";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { axiosClient } from "@/shared/api/axiosClient";
import { ForgotPasswordScreen } from "./ForgotPasswordScreen";
import { OtpVerifyScreen } from "./OtpVerifyScreen";
import { ResetPasswordScreen } from "./ResetPasswordScreen";

const createNav = () => ({
  navigate: jest.fn(),
  canGoBack: jest.fn(() => true),
  goBack: jest.fn(),
});

const renderWithQuery = (ui: React.ReactElement) => {
  const qc = new QueryClient({
    defaultOptions: { mutations: { retry: false, gcTime: 0 }, queries: { retry: false, gcTime: 0 } },
  });
  return render(<QueryClientProvider client={qc}>{ui}</QueryClientProvider>);
};

describe("US5: ForgotPassword -> OtpVerify (RESET) -> ResetPassword flow", () => {
  beforeEach(() => {
    jest.restoreAllMocks();
  });

  it("sends purpose='RESET' from ForgotPasswordScreen and navigates to OtpVerify", async () => {
    const postSpy = jest.spyOn(axiosClient, "post").mockResolvedValueOnce({
      data: { success: true, message: "Đã gửi OTP" },
    } as never);
    const nav = createNav();
    const { getByPlaceholderText, getByText } = renderWithQuery(
      <ForgotPasswordScreen
        navigation={nav as unknown as React.ComponentProps<typeof ForgotPasswordScreen>["navigation"]}
        route={{ key: "FP-1", name: "ForgotPassword" }}
      />
    );

    fireEvent.changeText(getByPlaceholderText("nhap.email@example.com"), "user@example.com");
    fireEvent.press(getByText("Gửi Mã Xác Nhận"));

    await waitFor(() => {
      expect(postSpy).toHaveBeenCalledWith("/otp/send", {
        email: "user@example.com",
        purpose: "RESET",
      });
    });
    expect(nav.navigate).toHaveBeenCalledWith("OtpVerify", {
      email: "user@example.com",
      purpose: "RESET",
    });
  });

  it("blocks navigation without placeholder token if resetToken is missing, and navigates when real resetToken returns", async () => {
    const postSpy = jest
      .spyOn(axiosClient, "post")
      .mockResolvedValueOnce({ data: { success: true, message: "OK" } } as never)
      .mockResolvedValueOnce({
        data: { success: true, message: "OK", resetToken: "real-reset-jwt" },
      } as never);

    const nav = createNav();
    const { getByTestId, getByText } = renderWithQuery(
      <OtpVerifyScreen
        navigation={nav as unknown as React.ComponentProps<typeof OtpVerifyScreen>["navigation"]}
        route={{
          key: "Otp-1",
          name: "OtpVerify",
          params: { email: "user@example.com", purpose: "RESET" },
        }}
      />
    );

    fireEvent.changeText(getByTestId("otp-input-0"), "123456");
    fireEvent.press(getByText("Xác Thực OTP"));

    await waitFor(() => {
      expect(getByText(/Không nhận được mã đặt lại mật khẩu/i)).toBeTruthy();
    });
    expect(nav.navigate).not.toHaveBeenCalled();

    fireEvent.press(getByText("Xác Thực OTP"));
    await waitFor(() => {
      expect(postSpy).toHaveBeenLastCalledWith("/otp/verify", {
        email: "user@example.com",
        otp: "123456",
        purpose: "RESET",
      });
      expect(nav.navigate).toHaveBeenCalledWith("ResetPassword", {
        resetToken: "real-reset-jwt",
        email: "user@example.com",
      });
    });
  });

  it("enforces PASSWORD_REGEX on ResetPasswordScreen and navigates to SignIn with prefilled email", async () => {
    const alertSpy = jest.spyOn(Alert, "alert").mockImplementation(() => {});
    const postSpy = jest.spyOn(axiosClient, "post").mockResolvedValueOnce({
      data: { message: "OK" },
    } as never);
    const nav = createNav();
    const { getByPlaceholderText, getByText } = renderWithQuery(
      <ResetPasswordScreen
        navigation={nav as unknown as React.ComponentProps<typeof ResetPasswordScreen>["navigation"]}
        route={{
          key: "RP-1",
          name: "ResetPassword",
          params: { resetToken: "real-reset-jwt", email: "user@example.com" },
        }}
      />
    );

    fireEvent.changeText(getByPlaceholderText("Tối thiểu 6 ký tự"), "abcdef");
    fireEvent.changeText(getByPlaceholderText("Nhập lại mật khẩu mới"), "abcdef");
    fireEvent.press(getByText("Lưu Mật Khẩu Mới"));
    expect(postSpy).not.toHaveBeenCalled();

    fireEvent.changeText(getByPlaceholderText("Tối thiểu 6 ký tự"), "NewPass123");
    fireEvent.changeText(getByPlaceholderText("Nhập lại mật khẩu mới"), "NewPass123");
    fireEvent.press(getByText("Lưu Mật Khẩu Mới"));

    await waitFor(() => {
      expect(postSpy).toHaveBeenCalledWith("/auth/reset-password", {
        resetToken: "real-reset-jwt",
        password: "NewPass123",
      });
    });

    const buttons = alertSpy.mock.calls[0]?.[2];
    buttons?.[0]?.onPress?.();
    expect(nav.navigate).toHaveBeenCalledWith("SignIn", { email: "user@example.com" });
  });
});
