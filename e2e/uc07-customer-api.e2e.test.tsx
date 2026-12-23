import React from "react";
import { Alert, Linking } from "react-native";
import { afterEach, beforeEach, describe, expect, it, jest } from "@jest/globals";
import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react-native";
import { NavigationContainer } from "@react-navigation/native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { resetMockSecureStore } from "../src/test/setup";
import { RootStackParamList } from "@/app/navigation/types";
import { BookingTicketScreen } from "@/modules/booking/screens/BookingTicketScreen";
import { LocationQuestionsSection } from "@/modules/location/components/LocationQuestionsSection";
import { MyBookingsScreen } from "@/modules/user/screens/MyBookingsScreen";
import { NotificationsScreen } from "@/modules/user/screens/NotificationsScreen";
import { axiosClient } from "@/shared/api/axiosClient";
import { mobileMockAdapter, resetMobileMockData } from "@/shared/services/mock/mobileMockAdapter";
import { useAuthStore } from "@/shared/stores/authStore";

jest.mock("react-native-qrcode-svg", () => () => null);
jest.mock("expo-clipboard", () => ({ setStringAsync: jest.fn(async () => true) }));

const Stack = createNativeStackNavigator<RootStackParamList>();
const Questions = () => (
  <LocationQuestionsSection locationId={1} isOwner={false} onSignIn={jest.fn()} />
);

const open = (initial: "Notifications" | "MyBookings" | "LocationDetail") =>
  render(
    <QueryClientProvider
      client={
        new QueryClient({
          defaultOptions: { queries: { retry: false, gcTime: 0 }, mutations: { gcTime: 0 } },
        })
      }
    >
      <NavigationContainer>
        <Stack.Navigator initialRouteName={initial}>
          <Stack.Screen name="Notifications" component={NotificationsScreen} />
          <Stack.Screen name="MyBookings" component={MyBookingsScreen} />
          <Stack.Screen name="BookingTicket" component={BookingTicketScreen} />
          <Stack.Screen name="LocationDetail" component={Questions} />
        </Stack.Navigator>
      </NavigationContainer>
    </QueryClientProvider>
  );

const cardOf = async (code: string) => {
  let node = await screen.findByText(`#${code}`);
  while (within(node).queryByText("Xem chi tiết") === null) {
    if (!node.parent) throw new Error("No card for " + code);
    node = node.parent;
  }
  return within(node);
};

const fillAccount = async () => {
  fireEvent.changeText(await screen.findByLabelText("Tìm ngân hàng"), "vietcom");
  fireEvent.press(screen.getAllByLabelText(/^Chọn ngân hàng/)[0]);
  fireEvent.changeText(screen.getByLabelText("Số tài khoản nhận tiền"), "0123456789");
  fireEvent.changeText(screen.getByLabelText("Tên chủ tài khoản"), "Nguyen Van A");
};

describe("Customer API sync, offline", () => {
  const originalAdapter = axiosClient.defaults.adapter;

  beforeEach(() => {
    resetMockSecureStore();
    resetMobileMockData();
    axiosClient.defaults.adapter = mobileMockAdapter;
    jest.spyOn(Alert, "alert").mockImplementation(() => {});
    act(() => {
      useAuthStore.setState({
        user: { id: 101, email: "cust@example.com", userRole: 2 },
        isAuthenticated: true,
        isLoading: false,
      });
    });
  });

  afterEach(() => {
    jest.restoreAllMocks();
    axiosClient.defaults.adapter = originalAdapter;
  });

  it("goes from the refund alert to sending a new account", async () => {
    open("Notifications");
    fireEvent.press(await screen.findByTestId("notification-item-3"));
    const card = await cardOf("SHB-DEMO-503");
    expect(card.getByText("Lý do cần cập nhật: Sai tên chủ tài khoản")).toBeTruthy();
    fireEvent.press(card.getByText("Cập nhật tài khoản"));
    await fillAccount();
    fireEvent.press(screen.getByLabelText("Gửi tài khoản nhận tiền"));
    await waitFor(async () =>
      expect((await cardOf("SHB-DEMO-503")).getByText(/^Chờ duyệt hoàn tiền/)).toBeTruthy()
    );
  });

  it("cancels a paid booking with a bank from the list", async () => {
    open("MyBookings");
    fireEvent.press((await cardOf("SHB-DEMO-501")).getByText("Hủy đơn"));
    await fillAccount();
    fireEvent.press(screen.getByText("Xác nhận hủy phòng"));
    await waitFor(async () =>
      expect((await cardOf("SHB-DEMO-501")).getByText(/^Chờ duyệt hoàn tiền/)).toBeTruthy()
    );
  });

  it("answers a no-show report and shows the hours of an hourly stay", async () => {
    open("MyBookings");
    expect((await cardOf("SHB-DEMO-502")).getByText(/^14:00 – 17:00, /)).toBeTruthy();
    fireEvent.press((await cardOf("SHB-DEMO-504")).getByText("Tôi đã đến"));
    fireEvent.changeText(screen.getByLabelText("Mô tả việc bạn đã đến"), "Tôi đến lúc 15:00");
    fireEvent.press(screen.getByLabelText("Gửi phản hồi đã đến"));
    await waitFor(async () =>
      expect(
        (await cardOf("SHB-DEMO-504")).getByText("Đang chờ quản trị viên xem xét")
      ).toBeTruthy()
    );
  });

  it("calls the host from the ticket", async () => {
    const openUrl = jest.spyOn(Linking, "openURL").mockResolvedValue(true);
    open("MyBookings");
    fireEvent.press((await cardOf("SHB-DEMO-501")).getByText(/vé/i));
    fireEvent.press(await screen.findByLabelText("Gọi chủ phòng 0987654321"));
    expect(openUrl).toHaveBeenCalledWith("tel:0987654321");
  });

  it("asks a public question", async () => {
    open("LocationDetail");
    expect(await screen.findByText("Có, bãi đỗ miễn phí ngay trước nhà.")).toBeTruthy();
    fireEvent.changeText(screen.getByLabelText("Nội dung câu hỏi"), "Phòng có bếp không?");
    fireEvent.press(screen.getByLabelText("Gửi câu hỏi"));
    expect(await screen.findByText("Phòng có bếp không?")).toBeTruthy();
    expect(screen.getByText("Đang chờ chủ phòng trả lời")).toBeTruthy();
  });
});
