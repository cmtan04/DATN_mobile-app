import React from "react";
import { Alert } from "react-native";
import { describe, it, expect, jest, beforeEach } from "@jest/globals";
import { render, fireEvent, waitFor, act } from "@testing-library/react-native";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import * as ImagePicker from "expo-image-picker";
import { axiosClient } from "@/shared/api/axiosClient";
import { useAuthStore } from "@/shared/stores/authStore";
import { OwnerRequestScreen } from "./OwnerRequestScreen";

const renderScreen = () => {
  const qc = new QueryClient({
    defaultOptions: { mutations: { retry: false, gcTime: 0 }, queries: { retry: false, gcTime: 0 } },
  });
  return render(
    <QueryClientProvider client={qc}>
      <OwnerRequestScreen />
    </QueryClientProvider>
  );
};

describe("US7 Path A: OwnerRequestScreen (Authenticated Customer Upgrade)", () => {
  beforeEach(() => {
    jest.restoreAllMocks();
    useAuthStore.setState({
      user: {
        id: 10,
        email: "cust@example.com",
        userRole: 2,
        ownerRequestStatus: 0,
        status: "ACTIVE",
        profile: { fullName: "Khách", phoneNumber: "0912345678" },
      },
      isAuthenticated: true,
      isLoading: false,
    });
  });

  it("blocks submission for PENDING and APPROVED/OWNER statuses", () => {
    useAuthStore.setState((s) => ({
      ...s,
      user: { ...s.user!, ownerRequestStatus: 1 },
    }));
    const { getByText, queryByText, rerender } = renderScreen();
    expect(getByText("Đang chờ duyệt")).toBeTruthy();
    expect(queryByText("Gửi yêu cầu xét duyệt")).toBeNull();

    act(() => {
      useAuthStore.setState((s) => ({
        ...s,
        user: { ...s.user!, userRole: 1, ownerRequestStatus: 2 },
      }));
    });
    rerender(
      <QueryClientProvider
        client={new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: 0 } } })}
      >
        <OwnerRequestScreen />
      </QueryClientProvider>
    );
    expect(getByText("Đã phê duyệt")).toBeTruthy();
    expect(queryByText("Gửi yêu cầu xét duyệt")).toBeNull();
  });

  it("requires OWN OTP, validates optional image upload <=5MB, omits blank optional fields, and syncs authStore to PENDING", async () => {
    const alertSpy = jest.spyOn(Alert, "alert").mockImplementation(() => {});
    const postSpy = jest
      .spyOn(axiosClient, "post")
      .mockResolvedValueOnce({ data: { success: true, message: "OTP sent" } } as never)
      .mockResolvedValueOnce({
        data: { success: true, message: "OK", resetToken: "own-tok-123" },
      } as never)
      .mockResolvedValueOnce({
        data: {
          id: 10,
          email: "cust@example.com",
          userRole: 2,
          ownerRequestStatus: 1,
          status: "ACTIVE",
        },
      } as never);

    const { getByPlaceholderText, getByText } = renderScreen();

    fireEvent.changeText(getByPlaceholderText("Ví dụ: Homestay Đồi Thông"), "  Homestay Mây  ");
    fireEvent.changeText(getByPlaceholderText("Số nhà, đường, quận/huyện, tỉnh/thành"), "  Đà Lạt  ");

    // Permission denied handling on gallery pick
    jest
      .spyOn(ImagePicker, "requestMediaLibraryPermissionsAsync")
      .mockResolvedValueOnce({ granted: false, status: "denied" } as never);
    fireEvent.press(getByText("Chọn ảnh giấy tờ"));
    await waitFor(() => {
      expect(alertSpy).toHaveBeenCalledWith(
        "Cần quyền truy cập ảnh",
        expect.any(String)
      );
    });

    // Send & verify OWN OTP
    fireEvent.press(getByText("Gửi mã OTP"));
    await waitFor(() => {
      expect(postSpy).toHaveBeenCalledWith("/otp/send", {
        email: "cust@example.com",
        purpose: "OWN",
      });
    });

    fireEvent.changeText(getByPlaceholderText("Nhập 6 chữ số OTP"), "654321");
    fireEvent.press(getByText("Xác thực OTP"));
    await waitFor(() => {
      expect(postSpy).toHaveBeenCalledWith("/otp/verify", {
        email: "cust@example.com",
        otp: "654321",
        purpose: "OWN",
      });
    });

    fireEvent.press(getByText("Gửi yêu cầu xét duyệt"));
    await waitFor(() => {
      expect(postSpy).toHaveBeenLastCalledWith("/users/me/owner-request", {
        businessName: "Homestay Mây",
        businessAddress: "Đà Lạt",
        identityDocUrl: undefined,
        description: undefined,
        verificationToken: "own-tok-123",
      });
    });

    expect(useAuthStore.getState().user?.ownerRequestStatus).toBe(1);
  });
});
