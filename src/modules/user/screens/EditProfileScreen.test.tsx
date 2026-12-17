import React from "react";
import { Alert } from "react-native";
import { describe, it, expect, jest, beforeEach } from "@jest/globals";
import { render, fireEvent, waitFor, act } from "@testing-library/react-native";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import * as ImagePicker from "expo-image-picker";
import { axiosClient } from "@/shared/api/axiosClient";
import { useAuthStore } from "@/shared/stores/authStore";
import { EditProfileScreen } from "./EditProfileScreen";
import { ProfileScreen } from "./ProfileScreen";

const mockRootNavigate = jest.fn();
jest.mock("@react-navigation/native", () => ({
  useNavigation: () => ({ navigate: mockRootNavigate }),
}));

const renderWithQuery = (ui: React.ReactElement) => {
  const qc = new QueryClient({
    defaultOptions: { mutations: { retry: false, gcTime: 0 }, queries: { retry: false, gcTime: 0 } },
  });
  return render(<QueryClientProvider client={qc}>{ui}</QueryClientProvider>);
};

describe("US4: ProfileScreen & EditProfileScreen", () => {
  beforeEach(() => {
    jest.restoreAllMocks();
    mockRootNavigate.mockReset();
    useAuthStore.setState({
      user: {
        id: 5,
        email: "customer@example.com",
        userRole: 2,
        ownerRequestStatus: 0,
        status: "ACTIVE",
        profile: {
          fullName: "Nguyễn Khách",
          phoneNumber: "0912345678",
          avatarUrl: "https://cdn.example.com/old.jpg",
        },
      },
      isAuthenticated: true,
      isLoading: false,
    });
  });

  it("ProfileScreen omits Admin label, hides Owner upgrade from Owner, and shows guest OwnerRegister link", () => {
    const { getByText, queryByText, rerender } = renderWithQuery(<ProfileScreen />);
    expect(getByText("Thành viên")).toBeTruthy();
    expect(getByText("Đăng ký trở thành Chủ nhà")).toBeTruthy();

    act(() => {
      useAuthStore.setState({
        user: {
          id: 6,
          email: "owner@example.com",
          userRole: 1,
          ownerRequestStatus: 2,
          status: "ACTIVE",
          profile: { fullName: "Chủ Nhà", phoneNumber: "0912345679" },
        },
        isAuthenticated: true,
      });
    });
    rerender(
      <QueryClientProvider
        client={new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: 0 } } })}
      >
        <ProfileScreen />
      </QueryClientProvider>
    );
    expect(getByText("Chủ nhà / Đối tác")).toBeTruthy();
    expect(queryByText("Quản trị viên")).toBeNull();
    expect(queryByText("Đăng ký trở thành Chủ nhà")).toBeNull();

    act(() => {
      useAuthStore.setState({ user: null, isAuthenticated: false });
    });
    rerender(
      <QueryClientProvider
        client={new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: 0 } } })}
      >
        <ProfileScreen />
      </QueryClientProvider>
    );
    fireEvent.press(getByText("Đăng ký trở thành Chủ nhà"));
    expect(mockRootNavigate).toHaveBeenCalledWith("Auth", { screen: "OwnerRegister" });
  });

  it("EditProfileScreen keeps email read-only, has no bio, validates PHONE_REGEX, skips no-op PATCH, and handles uploads cleanly", async () => {
    const alertSpy = jest.spyOn(Alert, "alert").mockImplementation(() => {});
    const patchSpy = jest.spyOn(axiosClient, "patch").mockResolvedValueOnce({
      data: {
        id: 5,
        email: "customer@example.com",
        userRole: 2,
        ownerRequestStatus: 0,
        status: "ACTIVE",
        profile: {
          fullName: "Nguyễn Khách Mới",
          phoneNumber: "+84987654321",
          avatarUrl: "https://cdn.example.com/old.jpg",
        },
      },
    } as never);
    const sigSpy = jest.spyOn(axiosClient, "post");

    const nav = {
      goBack: jest.fn(),
      navigate: jest.fn(),
    } as unknown as React.ComponentProps<typeof EditProfileScreen>["navigation"];

    const {
      getByDisplayValue,
      getByPlaceholderText,
      getByTestId,
      getByText,
      queryByPlaceholderText,
    } = renderWithQuery(
        <EditProfileScreen
          navigation={nav}
          route={{ key: "EP-1", name: "EditProfile" }}
        />
      );

    expect(getByDisplayValue("customer@example.com").props.editable).toBe(false);
    expect(queryByPlaceholderText(/tiểu sử|bio/i)).toBeNull();

    // Unchanged save skips PATCH /users/me cleanly
    fireEvent.press(getByText("Lưu thay đổi"));
    expect(patchSpy).not.toHaveBeenCalled();

    // Denied gallery permission degrades gracefully without calling upload signature
    jest
      .spyOn(ImagePicker, "requestMediaLibraryPermissionsAsync")
      .mockResolvedValueOnce({ granted: false, status: "denied" } as never);
    fireEvent.press(getByTestId("avatar-picker-btn"));
    await waitFor(() => {
      expect(alertSpy).toHaveBeenCalledWith(
        "Cần quyền truy cập ảnh",
        expect.stringContaining("quyền thư viện ảnh")
      );
    });
    expect(sigSpy).not.toHaveBeenCalled();

    // Oversized image > 5 MB blocked BEFORE POST /upload/signature
    jest
      .spyOn(ImagePicker, "requestMediaLibraryPermissionsAsync")
      .mockResolvedValueOnce({ granted: true, status: "granted" } as never);
    jest.spyOn(ImagePicker, "launchImageLibraryAsync").mockResolvedValueOnce({
      canceled: false,
      assets: [
        {
          uri: "file:///big.jpg",
          mimeType: "image/jpeg",
          fileSize: 6 * 1024 * 1024,
        },
      ],
    } as never);
    fireEvent.press(getByTestId("avatar-picker-btn"));
    await waitFor(() => {
      expect(alertSpy).toHaveBeenCalledWith("Upload thất bại", expect.stringMatching(/5\s*MB/i));
    });
    expect(sigSpy).not.toHaveBeenCalled();

    // Invalid phone blocked before PATCH
    fireEvent.changeText(getByPlaceholderText("Nhập số điện thoại"), "123");
    fireEvent.press(getByText("Lưu thay đổi"));
    expect(patchSpy).not.toHaveBeenCalled();

    // Valid edit calls PATCH /users/me and syncs authStore
    fireEvent.changeText(getByPlaceholderText("Nhập họ tên"), "  Nguyễn Khách Mới  ");
    fireEvent.changeText(getByPlaceholderText("Nhập số điện thoại"), "+84987654321");
    fireEvent.press(getByText("Lưu thay đổi"));

    await waitFor(() => {
      expect(patchSpy).toHaveBeenCalledWith("/users/me", {
        fullName: "Nguyễn Khách Mới",
        phoneNumber: "+84987654321",
        avatarUrl: "https://cdn.example.com/old.jpg",
      });
    });
    expect(useAuthStore.getState().user?.profile?.fullName).toBe("Nguyễn Khách Mới");
  });
});
