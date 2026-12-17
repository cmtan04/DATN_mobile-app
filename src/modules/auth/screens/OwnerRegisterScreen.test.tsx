import React from "react";
import { describe, it, expect, jest, beforeEach } from "@jest/globals";
import { render, fireEvent, waitFor } from "@testing-library/react-native";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { axiosClient } from "@/shared/api/axiosClient";
import { OwnerRegisterScreen } from "./OwnerRegisterScreen";

const createNav = () =>
  ({
    navigate: jest.fn(),
    canGoBack: jest.fn(() => true),
    goBack: jest.fn(),
  }) as unknown as React.ComponentProps<typeof OwnerRegisterScreen>["navigation"];

describe("US7 Path B: OwnerRegisterScreen (Guest Owner Sign-Up)", () => {
  beforeEach(() => {
    jest.restoreAllMocks();
  });

  it("validates fields, enforces OWN OTP with email-change invalidation, keeps doc URL-only, and renders applicationId confirmation", async () => {
    const postSpy = jest
      .spyOn(axiosClient, "post")
      .mockResolvedValueOnce({ data: { success: true, message: "OTP sent" } } as never)
      .mockResolvedValueOnce({
        data: { success: true, message: "OTP verified", resetToken: "own-guest-tok-1" },
      } as never)
      .mockResolvedValueOnce({ data: { success: true, message: "OTP sent 2" } } as never)
      .mockResolvedValueOnce({
        data: { success: true, message: "OTP verified 2", resetToken: "own-guest-tok-2" },
      } as never)
      .mockResolvedValueOnce({
        data: {
          message: "Đăng ký Chủ nhà thành công",
          applicationId: 99,
          ownerRequestStatus: 1,
        },
      } as never);

    const qc = new QueryClient({
      defaultOptions: { mutations: { retry: false, gcTime: 0 }, queries: { retry: false, gcTime: 0 } },
    });
    const nav = createNav();
    const { getByPlaceholderText, getByText, queryByText } = render(
      <QueryClientProvider client={qc}>
        <OwnerRegisterScreen
          navigation={nav}
          route={{ key: "OR-1", name: "OwnerRegister" }}
        />
      </QueryClientProvider>
    );

    // Must not expose ImagePicker upload button (URL-only per Q-02)
    expect(queryByText(/Chọn ảnh giấy tờ/i)).toBeNull();

    fireEvent.changeText(getByPlaceholderText("Ví dụ: Nguyễn Văn A"), "Chủ Villa");
    fireEvent.changeText(getByPlaceholderText("nhap.email@example.com"), "host1@example.com");
    fireEvent.changeText(getByPlaceholderText("0912345678"), "0912345678");
    fireEvent.changeText(getByPlaceholderText("6–255 ký tự (có chữ và số)"), "Host1234");
    fireEvent.changeText(getByPlaceholderText("Nhập lại mật khẩu"), "Host1234");
    fireEvent.changeText(getByPlaceholderText("Ví dụ: StayHub Villa Hội An"), "Villa Hội An");
    fireEvent.changeText(getByPlaceholderText("Địa chỉ kinh doanh đầy đủ"), "12 Trần Phú, Hội An");

    fireEvent.press(getByText("Gửi mã OTP"));
    await waitFor(() => {
      expect(postSpy).toHaveBeenCalledWith("/otp/send", {
        email: "host1@example.com",
        purpose: "OWN",
      });
    });

    fireEvent.changeText(getByPlaceholderText("Nhập 6 chữ số OTP"), "112233");
    fireEvent.press(getByText("Xác thực OTP"));
    await waitFor(() => {
      expect(getByText(/Đã xác thực Email OTP/i)).toBeTruthy();
    });

    // Changing email invalidates previously verified OWN OTP token
    fireEvent.changeText(getByPlaceholderText("nhap.email@example.com"), "host2@example.com");
    expect(queryByText(/Đã xác thực Email OTP/i)).toBeNull();

    // Must send and verify OTP again for the new email
    fireEvent.press(getByText("Gửi mã OTP"));
    await waitFor(() => {
      expect(postSpy).toHaveBeenCalledWith("/otp/send", {
        email: "host2@example.com",
        purpose: "OWN",
      });
    });
    fireEvent.changeText(getByPlaceholderText("Nhập 6 chữ số OTP"), "445566");
    fireEvent.press(getByText("Xác thực OTP"));
    await waitFor(() => {
      expect(getByText(/Đã xác thực Email OTP/i)).toBeTruthy();
    });

    fireEvent.press(getByText("Hoàn tất đăng ký Chủ nhà"));
    await waitFor(() => {
      expect(postSpy).toHaveBeenLastCalledWith("/auth/owner-register", {
        fullName: "Chủ Villa",
        email: "host2@example.com",
        phoneNumber: "0912345678",
        password: "Host1234",
        businessName: "Villa Hội An",
        businessAddress: "12 Trần Phú, Hội An",
        identityDocUrl: undefined,
        description: undefined,
        verificationToken: "own-guest-tok-2",
      });
    });

    expect(getByText(/#99/)).toBeTruthy();
    fireEvent.press(getByText("Đi tới Đăng nhập"));
    expect(nav.navigate).toHaveBeenCalledWith("SignIn", { email: "host2@example.com" });
  });
});
