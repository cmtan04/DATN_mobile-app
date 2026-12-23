import React from "react";
import { Alert } from "react-native";
import { describe, it, expect, jest, beforeEach } from "@jest/globals";
import { render, fireEvent, waitFor } from "@testing-library/react-native";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { axiosClient } from "@/shared/api/axiosClient";
import { ChangePasswordScreen } from "./ChangePasswordScreen";

const createNav = () =>
  ({
    navigate: jest.fn(),
    canGoBack: jest.fn(() => true),
    goBack: jest.fn(),
  }) as unknown as React.ComponentProps<typeof ChangePasswordScreen>["navigation"];

describe("US3: ChangePasswordScreen", () => {
  beforeEach(() => {
    jest.restoreAllMocks();
  });

  it("blocks weak passwords (missing digit/letter) before calling POST /users/me/change-password", () => {
    const alertSpy = jest.spyOn(Alert, "alert").mockImplementation(() => {});
    const postSpy = jest.spyOn(axiosClient, "post");
    const qc = new QueryClient({
      defaultOptions: { mutations: { retry: false, gcTime: 0 }, queries: { retry: false, gcTime: 0 } },
    });

    const { getByPlaceholderText, getByText } = render(
      <QueryClientProvider client={qc}>
        <ChangePasswordScreen
          navigation={createNav()}
          route={{ key: "CP-1", name: "ChangePassword" }}
        />
      </QueryClientProvider>
    );

    fireEvent.changeText(getByPlaceholderText("Nhập mật khẩu hiện tại"), "OldPass1");
    fireEvent.changeText(getByPlaceholderText("Tối thiểu 6 ký tự"), "onlyletters");
    fireEvent.changeText(getByPlaceholderText("Nhập lại mật khẩu mới"), "onlyletters");
    fireEvent.press(getByText("Cập nhật mật khẩu"));

    expect(postSpy).not.toHaveBeenCalled();
    expect(alertSpy).toHaveBeenCalled();
  });

  it("submits currentPassword, newPassword & confirmPassword, resets fields, and extracts backend errors", async () => {
    const alertSpy = jest.spyOn(Alert, "alert").mockImplementation(() => {});
    const postSpy = jest
      .spyOn(axiosClient, "post")
      .mockRejectedValueOnce({
        response: { data: { message: "Mật khẩu hiện tại không đúng" } },
      })
      .mockResolvedValueOnce({ data: { message: "OK" } } as never);

    const qc = new QueryClient({
      defaultOptions: { mutations: { retry: false, gcTime: 0 }, queries: { retry: false, gcTime: 0 } },
    });
    const nav = createNav();
    const { getByPlaceholderText, getByText } = render(
      <QueryClientProvider client={qc}>
        <ChangePasswordScreen
          navigation={nav}
          route={{ key: "CP-2", name: "ChangePassword" }}
        />
      </QueryClientProvider>
    );

    fireEvent.changeText(getByPlaceholderText("Nhập mật khẩu hiện tại"), "Wrong123");
    fireEvent.changeText(getByPlaceholderText("Tối thiểu 6 ký tự"), "NewPass123");
    fireEvent.changeText(getByPlaceholderText("Nhập lại mật khẩu mới"), "NewPass123");
    fireEvent.press(getByText("Cập nhật mật khẩu"));

    await waitFor(() => {
      expect(alertSpy).toHaveBeenCalledWith(
        "Đổi mật khẩu thất bại",
        "Mật khẩu hiện tại không đúng"
      );
    });

    fireEvent.changeText(getByPlaceholderText("Nhập mật khẩu hiện tại"), "OldPass1");
    fireEvent.press(getByText("Cập nhật mật khẩu"));

    await waitFor(() => {
      expect(postSpy).toHaveBeenLastCalledWith("/users/me/change-password", {
        currentPassword: "OldPass1",
        newPassword: "NewPass123",
        confirmPassword: "NewPass123",
      });
    });

    expect(getByPlaceholderText("Nhập mật khẩu hiện tại").props.value).toBe("");
    expect(getByPlaceholderText("Tối thiểu 6 ký tự").props.value).toBe("");
    expect(getByPlaceholderText("Nhập lại mật khẩu mới").props.value).toBe("");
  });

  it("lets the user reveal what they typed", () => {
    const { getByPlaceholderText, getAllByLabelText } = render(
      <QueryClientProvider client={new QueryClient()}>
        <ChangePasswordScreen
          navigation={createNav()}
          route={{ key: "CP-3", name: "ChangePassword" }}
        />
      </QueryClientProvider>
    );
    const newPassword = () => getByPlaceholderText("Tối thiểu 6 ký tự");
    expect(newPassword().props.secureTextEntry).toBe(true);
    fireEvent.press(getAllByLabelText("Hiện mật khẩu")[1]);
    expect(newPassword().props.secureTextEntry).toBe(false);
  });
});
