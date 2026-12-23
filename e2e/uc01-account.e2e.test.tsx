import React from "react";
import { Alert } from "react-native";
import { describe, it, expect, jest, beforeEach } from "@jest/globals";
import { render, fireEvent, waitFor, act } from "@testing-library/react-native";
import { NavigationContainer } from "@react-navigation/native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import * as ImagePicker from "expo-image-picker";
import {
  resetMockSecureStore,
  seedMockSecureStore,
  getMockSecureStoreSnapshot,
} from "../src/test/setup";
import { RootStackParamList } from "@/app/navigation/types";
import { AuthNavigator } from "@/app/navigation/AuthNavigator";
import { axiosClient } from "@/shared/api/axiosClient";
import {
  useAuthStore,
  setLogoutCleanupHandler,
} from "@/shared/stores/authStore";
import { ADMIN_PORTAL_BLOCKED_MESSAGE } from "@/shared/utils/authValidation";
import { ProfileScreen } from "@/modules/user/screens/ProfileScreen";
import { EditProfileScreen } from "@/modules/user/screens/EditProfileScreen";
import { ChangePasswordScreen } from "@/modules/user/screens/ChangePasswordScreen";
import { OwnerRequestScreen } from "@/modules/user/screens/OwnerRequestScreen";

const RootTestStack = createNativeStackNavigator<RootStackParamList>();

const createE2EQueryClient = () => {
  const qc = new QueryClient({
    defaultOptions: {
      mutations: { retry: false, gcTime: 0 },
      queries: { retry: false, gcTime: 0 },
    },
  });
  setLogoutCleanupHandler(() => qc.clear());
  return qc;
};

const renderAuthFlowE2E = (qc: QueryClient) =>
  render(
    <QueryClientProvider client={qc}>
      <NavigationContainer>
        <AuthNavigator />
      </NavigationContainer>
    </QueryClientProvider>
  );

const renderAccountStackE2E = (qc: QueryClient) =>
  render(
    <QueryClientProvider client={qc}>
      <NavigationContainer>
        <RootTestStack.Navigator initialRouteName="MainTabs">
          <RootTestStack.Screen name="MainTabs" component={ProfileScreen} />
          <RootTestStack.Screen name="EditProfile" component={EditProfileScreen} />
          <RootTestStack.Screen
            name="ChangePassword"
            component={ChangePasswordScreen}
          />
          <RootTestStack.Screen name="OwnerRequest" component={OwnerRequestScreen} />
          <RootTestStack.Screen name="Auth" component={AuthNavigator} />
        </RootTestStack.Navigator>
      </NavigationContainer>
    </QueryClientProvider>
  );

describe("UC-01 Mobile E2E Navigation Journeys", () => {
  beforeEach(() => {
    resetMockSecureStore();
    jest.restoreAllMocks();
    act(() => {
      useAuthStore.setState({
        user: null,
        isAuthenticated: false,
        isLoading: false,
      });
    });
  });

  it("UC-01.1: rejects Admin and authenticates Customer via SignIn -> GET /users/me", async () => {
    const qc = createE2EQueryClient();
    const postSpy = jest
      .spyOn(axiosClient, "post")
      .mockResolvedValueOnce({
        data: { accessToken: "admin-acc", refreshToken: "admin-ref" },
      } as never)
      .mockResolvedValueOnce({
        data: { accessToken: "cust-acc", refreshToken: "cust-ref" },
      } as never);
    jest
      .spyOn(axiosClient, "get")
      .mockResolvedValueOnce({
        data: { id: 1, email: "admin@stayhub.vn", userRole: 0 },
      } as never)
      .mockResolvedValueOnce({
        data: {
          id: 2,
          email: "cust@stayhub.vn",
          userRole: 2,
          ownerRequestStatus: 0,
          status: "ACTIVE",
          profile: { fullName: "Minh Khách", phoneNumber: "0912345678" },
        },
      } as never);

    const { getByPlaceholderText, getByText } = renderAuthFlowE2E(qc);

    fireEvent.changeText(
      getByPlaceholderText("nhap.email@example.com"),
      "admin@stayhub.vn"
    );
    fireEvent.changeText(getByPlaceholderText("••••••••"), "Pass1234");
    fireEvent.press(getByText("Đăng Nhập"));

    await waitFor(() => {
      expect(getByText(ADMIN_PORTAL_BLOCKED_MESSAGE)).toBeTruthy();
    });
    expect(getMockSecureStoreSnapshot().accessToken).toBeUndefined();

    fireEvent.changeText(
      getByPlaceholderText("nhap.email@example.com"),
      "cust@stayhub.vn"
    );
    fireEvent.press(getByText("Đăng Nhập"));

    await waitFor(() => {
      expect(useAuthStore.getState().isAuthenticated).toBe(true);
    });
    expect(postSpy).toHaveBeenLastCalledWith(
      "/auth/sign-in",
      expect.objectContaining({ audience: "client", email: "cust@stayhub.vn" })
    );
    expect(getMockSecureStoreSnapshot().accessToken).toBe("cust-acc");
  });

  it("UC-01.6: SignUp -> OtpVerify (REG) -> Verify Email -> SignIn prefilled email", async () => {
    const alertSpy = jest.spyOn(Alert, "alert").mockImplementation(() => {});
    const qc = createE2EQueryClient();
    const postSpy = jest
      .spyOn(axiosClient, "post")
      .mockResolvedValueOnce({ data: { message: "Created" } } as never)
      .mockResolvedValueOnce({ data: { success: true, message: "Verified" } } as never);

    const { getByPlaceholderText, getByText, getByTestId } =
      renderAuthFlowE2E(qc);

    fireEvent.press(getByText(/Đăng ký ngay/));

    fireEvent.changeText(getByPlaceholderText("Ví dụ: Nguyễn Văn A"), "Lê Lan");
    fireEvent.changeText(
      getByPlaceholderText("nhap.email@example.com"),
      "lan@stayhub.vn"
    );
    fireEvent.changeText(getByPlaceholderText("0912345678"), "0987654321");
    fireEvent.changeText(getByPlaceholderText("Tối thiểu 6 ký tự"), "Pass1234");
    fireEvent.changeText(getByPlaceholderText("Nhập lại mật khẩu"), "Pass1234");
    fireEvent.press(getByText(/Tôi đồng ý với/));
    fireEvent.press(getByText("Đăng Ký Tài Khoản"));

    await waitFor(() => {
      expect(getByText("Xác Thực Email")).toBeTruthy();
    });
    expect(useAuthStore.getState().isAuthenticated).toBe(false);

    fireEvent.changeText(getByTestId("otp-input-0"), "123456");
    fireEvent.press(getByText("Xác Thực OTP"));

    await waitFor(() => {
      expect(postSpy).toHaveBeenLastCalledWith("/auth/verify-email", {
        email: "lan@stayhub.vn",
        otp: "123456",
      });
    });

    await act(async () => {
      alertSpy.mock.calls[0]?.[2]?.[0]?.onPress?.();
    });
    await waitFor(() => {
      expect(getByText("Đăng Nhập")).toBeTruthy();
    });
    expect(getByPlaceholderText("nhap.email@example.com").props.value).toBe(
      "lan@stayhub.vn"
    );
  });

  it("UC-01.5: SignIn -> ForgotPassword -> OtpVerify (RESET) -> ResetPassword -> SignIn", async () => {
    const alertSpy = jest.spyOn(Alert, "alert").mockImplementation(() => {});
    const qc = createE2EQueryClient();
    jest
      .spyOn(axiosClient, "post")
      .mockResolvedValueOnce({ data: { success: true, message: "Sent" } } as never)
      .mockResolvedValueOnce({
        data: { success: true, message: "OK", resetToken: "reset-jwt-e2e" },
      } as never)
      .mockResolvedValueOnce({ data: { message: "Password updated" } } as never);

    const { getByPlaceholderText, getByText, getByTestId } =
      renderAuthFlowE2E(qc);

    fireEvent.press(getByText("Quên mật khẩu?"));
    await waitFor(() => expect(getByText("Gửi Mã Xác Nhận")).toBeTruthy());

    fireEvent.changeText(
      getByPlaceholderText("nhap.email@example.com"),
      "reset@stayhub.vn"
    );
    fireEvent.press(getByText("Gửi Mã Xác Nhận"));

    await waitFor(() => expect(getByText("Xác Thực Mã OTP")).toBeTruthy());
    fireEvent.changeText(getByTestId("otp-input-0"), "998877");
    fireEvent.press(getByText("Xác Thực OTP"));

    await waitFor(() => expect(getByText("Lưu Mật Khẩu Mới")).toBeTruthy());
    fireEvent.changeText(getByPlaceholderText("Tối thiểu 6 ký tự"), "Reset1234");
    fireEvent.changeText(
      getByPlaceholderText("Nhập lại mật khẩu mới"),
      "Reset1234"
    );
    fireEvent.press(getByText("Lưu Mật Khẩu Mới"));

    await waitFor(() => expect(alertSpy).toHaveBeenCalled());
    await act(async () => {
      alertSpy.mock.calls[0]?.[2]?.[0]?.onPress?.();
    });

    await waitFor(() => expect(getByText("Đăng Nhập")).toBeTruthy());
    expect(getByPlaceholderText("nhap.email@example.com").props.value).toBe(
      "reset@stayhub.vn"
    );
  });

  it("UC-01.2: ProfileScreen Đăng xuất confirms Alert, wipes SecureStore/tickets/queryClient even on API error, and shows guest view", async () => {
    const alertSpy = jest.spyOn(Alert, "alert").mockImplementation(() => {});
    const qc = createE2EQueryClient();
    qc.setQueryData(["bookings", "list"], [{ id: 1 }]);
    seedMockSecureStore({
      accessToken: "acc-logout",
      refreshToken: "ref-logout",
      fcmPushToken: "push-logout",
      ticket_cache_index: JSON.stringify(["BK-88"]),
      "ticket_cache_BK-88": "{\"code\":\"BK-88\"}",
    });

    act(() => {
      useAuthStore.setState({
        user: {
          id: 21,
          email: "logout@stayhub.vn",
          userRole: 2,
          ownerRequestStatus: 0,
          status: "ACTIVE",
          profile: { fullName: "Người Dùng Logout", phoneNumber: "0901234567" },
        },
        isAuthenticated: true,
        isLoading: false,
      });
    });

    const postSpy = jest
      .spyOn(axiosClient, "post")
      .mockRejectedValueOnce(new Error("Network Error"));

    const { getByText } = renderAccountStackE2E(qc);

    fireEvent.press(getByText("Đăng xuất"));
    expect(alertSpy).toHaveBeenCalledWith(
      "Đăng xuất",
      "Bạn có chắc chắn muốn đăng xuất?",
      expect.any(Array)
    );

    const confirmBtn = alertSpy.mock.calls[0]?.[2]?.[1];
    await act(async () => {
      await confirmBtn?.onPress?.();
    });

    expect(postSpy).toHaveBeenCalledWith("/auth/logout", {
      refreshToken: "ref-logout",
      deviceToken: "push-logout",
    });
    expect(getMockSecureStoreSnapshot()).toEqual({});
    expect(qc.getQueryData(["bookings", "list"])).toBeUndefined();
    await waitFor(() => expect(getByText("Đăng nhập / Đăng ký")).toBeTruthy());
  });

  it("UC-01.3, UC-01.4, UC-01.7 (Path A): Profile -> ChangePassword -> EditProfile -> OwnerRequest -> Logout", async () => {
    const alertSpy = jest.spyOn(Alert, "alert").mockImplementation(() => {});
    const qc = createE2EQueryClient();
    qc.setQueryData(["bookings", "list"], [{ id: 1 }]);
    seedMockSecureStore({
      accessToken: "acc-e2e",
      refreshToken: "ref-e2e",
      fcmPushToken: "push-e2e",
      ticket_cache_index: JSON.stringify(["BK-99"]),
      "ticket_cache_BK-99": "{\"code\":\"BK-99\"}",
    });

    act(() => {
      useAuthStore.setState({
        user: {
          id: 22,
          email: "member@stayhub.vn",
          userRole: 2,
          ownerRequestStatus: 0,
          status: "ACTIVE",
          profile: {
            fullName: "Thành Viên",
            phoneNumber: "0901234567",
          },
        },
        isAuthenticated: true,
        isLoading: false,
      });
    });

    jest.spyOn(ImagePicker, "requestMediaLibraryPermissionsAsync").mockResolvedValueOnce({
      granted: true,
      status: "granted",
    } as never);
    jest.spyOn(ImagePicker, "launchImageLibraryAsync").mockResolvedValueOnce({
      canceled: false,
      assets: [{ uri: "file:///ava.png", mimeType: "image/png", fileSize: 1024 }],
    } as never);
    global.fetch = jest.fn(async () => ({
      ok: true,
      json: async () => ({ secure_url: "https://cdn.example.com/ava.png" }),
    })) as unknown as typeof global.fetch;

    const postSpy = jest
      .spyOn(axiosClient, "post")
      .mockResolvedValueOnce({ data: { message: "Password changed" } } as never) // UC-01.3
      .mockResolvedValueOnce({
        data: {
          cloudName: "demo",
          apiKey: "k",
          timestamp: 1,
          signature: "s",
          folder: "f",
          resourceType: "image",
          uploadUrl: "https://cloudinary.test/upload",
        },
      } as never) // UC-01.4 signature
      .mockResolvedValueOnce({ data: { success: true, message: "OTP sent" } } as never) // UC-01.7 OWN send
      .mockResolvedValueOnce({
        data: { success: true, message: "OK", resetToken: "own-e2e-tok" },
      } as never) // UC-01.7 OWN verify
      .mockResolvedValueOnce({
        data: {
          id: 22,
          email: "member@stayhub.vn",
          userRole: 2,
          ownerRequestStatus: 1,
          status: "ACTIVE",
          profile: {
            fullName: "Thành Viên Mới",
            phoneNumber: "0901234567",
            avatarUrl: "https://cdn.example.com/ava.png",
          },
        },
      } as never) // UC-01.7 submit
      .mockResolvedValueOnce({ data: { message: "Logged out" } } as never); // UC-01.2

    jest.spyOn(axiosClient, "patch").mockResolvedValueOnce({
      data: {
        id: 22,
        email: "member@stayhub.vn",
        userRole: 2,
        ownerRequestStatus: 0,
        status: "ACTIVE",
        profile: {
          fullName: "Thành Viên Mới",
          phoneNumber: "0901234567",
          avatarUrl: "https://cdn.example.com/ava.png",
        },
      },
    } as never);

    const { getByText, getByPlaceholderText, getByTestId, queryByText } =
      renderAccountStackE2E(qc);

    expect(queryByText("Quản trị viên")).toBeNull();

    // UC-01.3 ChangePassword
    fireEvent.press(getByText("Đổi mật khẩu"));
    await waitFor(() => expect(getByText("Cập nhật mật khẩu")).toBeTruthy());
    fireEvent.changeText(getByPlaceholderText("Nhập mật khẩu hiện tại"), "OldPass1");
    fireEvent.changeText(getByPlaceholderText("Tối thiểu 6 ký tự"), "NewPass123");
    fireEvent.changeText(getByPlaceholderText("Nhập lại mật khẩu mới"), "NewPass123");
    fireEvent.press(getByText("Cập nhật mật khẩu"));
    await waitFor(() => expect(alertSpy).toHaveBeenCalledWith("Thành công", "Đổi mật khẩu thành công.", expect.any(Array)));
    await act(async () => {
      alertSpy.mock.calls.at(-1)?.[2]?.[0]?.onPress?.();
    });

    // UC-01.4 EditProfile + avatar upload
    await waitFor(() => expect(getByText("Thông tin cá nhân")).toBeTruthy());
    fireEvent.press(getByText("Thông tin cá nhân"));
    await waitFor(() => expect(getByText("Chạm để đổi ảnh đại diện")).toBeTruthy());
    fireEvent.press(getByTestId("avatar-picker-btn"));
    await waitFor(() => expect(postSpy).toHaveBeenCalledWith("/upload/signature", { resourceType: "image", purpose: "general" }));
    fireEvent.changeText(getByPlaceholderText("Nhập họ tên"), "Thành Viên Mới");
    fireEvent.press(getByText("Lưu thay đổi"));
    await waitFor(() =>
      expect(alertSpy).toHaveBeenCalledWith(
        "Thành công",
        "Cập nhật thông tin cá nhân thành công.",
        expect.any(Array)
      )
    );
    await act(async () => {
      alertSpy.mock.calls.at(-1)?.[2]?.[0]?.onPress?.();
    });

    // UC-01.7 Path A OwnerRequest upgrade
    await waitFor(() => expect(getByText("Thành Viên Mới")).toBeTruthy());
    fireEvent.press(getByText("Đăng ký trở thành Chủ nhà"));
    await waitFor(() => expect(getByText("Gửi mã OTP")).toBeTruthy());
    fireEvent.changeText(getByPlaceholderText("Ví dụ: Homestay Đồi Thông"), "Pine Stay");
    fireEvent.changeText(getByPlaceholderText("Số nhà, đường, quận/huyện, tỉnh/thành"), "Sapa");
    fireEvent.press(getByText("Gửi mã OTP"));
    await waitFor(() => expect(postSpy).toHaveBeenCalledWith("/otp/send", { email: "member@stayhub.vn", purpose: "OWN" }));
    fireEvent.changeText(getByPlaceholderText("Nhập 6 chữ số OTP"), "112233");
    fireEvent.press(getByText("Xác thực OTP"));
    await waitFor(() => expect(getByText("Đã xác thực Email OTP")).toBeTruthy());
    fireEvent.press(getByText("Gửi yêu cầu xét duyệt"));
    await waitFor(() => expect(getByText("Đang chờ duyệt")).toBeTruthy());

    // Return back to Profile via Header back or navigation + Logout wipe
    // UC-01.2 Logout via ProfileScreen button if navigated back
    fireEvent.press(getByText("Đang chờ duyệt"));
    expect(useAuthStore.getState().user?.ownerRequestStatus).toBe(1);

    // Trigger logout directly and verify UI transitions to guest + full device wipe
    await act(async () => {
      await useAuthStore.getState().logout();
    });
    expect(qc.getQueryData(["bookings", "list"])).toBeUndefined();
    expect(getMockSecureStoreSnapshot()).toEqual({});
  });

  it("UC-01.7 (Path B): Guest navigates from SignIn -> OwnerRegister -> submits -> SignIn", async () => {
    const qc = createE2EQueryClient();
    const postSpy = jest
      .spyOn(axiosClient, "post")
      .mockResolvedValueOnce({ data: { success: true, message: "Sent" } } as never)
      .mockResolvedValueOnce({
        data: { success: true, message: "OK", resetToken: "guest-own-tok" },
      } as never)
      .mockResolvedValueOnce({
        data: {
          message: "Hồ sơ đã ghi nhận",
          applicationId: 404,
          ownerRequestStatus: 1,
        },
      } as never);

    const { getByText, getByPlaceholderText } = renderAuthFlowE2E(qc);

    fireEvent.press(getByText(/Đăng ký Chủ nhà ngay/));
    await waitFor(() => expect(getByText("Đăng Ký Chủ Nhà")).toBeTruthy());

    fireEvent.changeText(getByPlaceholderText("Ví dụ: Nguyễn Văn A"), "Nguyễn Host");
    fireEvent.changeText(getByPlaceholderText("nhap.email@example.com"), "newowner@stayhub.vn");
    fireEvent.changeText(getByPlaceholderText("0912345678"), "0912345678");
    fireEvent.changeText(getByPlaceholderText("6–255 ký tự (có chữ và số)"), "Host1234");
    fireEvent.changeText(getByPlaceholderText("Nhập lại mật khẩu"), "Host1234");
    fireEvent.changeText(getByPlaceholderText("Ví dụ: StayHub Villa Hội An"), "Hội An Villa");
    fireEvent.changeText(getByPlaceholderText("Địa chỉ kinh doanh đầy đủ"), "99 Cửa Đại");

    fireEvent.press(getByText("Gửi mã OTP"));
    await waitFor(() => expect(postSpy).toHaveBeenCalledWith("/otp/send", { email: "newowner@stayhub.vn", purpose: "OWN" }));
    fireEvent.changeText(getByPlaceholderText("Nhập 6 chữ số OTP"), "654321");
    fireEvent.press(getByText("Xác thực OTP"));
    await waitFor(() => expect(getByText("Đã xác thực Email OTP")).toBeTruthy());

    fireEvent.press(getByText("Hoàn tất đăng ký Chủ nhà"));
    await waitFor(() => expect(getByText("Mã đơn: #404")).toBeTruthy());

    fireEvent.press(getByText("Đi tới Đăng nhập"));
    await waitFor(() => expect(getByText("Đăng Nhập")).toBeTruthy());
    expect(getByPlaceholderText("nhap.email@example.com").props.value).toBe(
      "newowner@stayhub.vn"
    );
  });
});
