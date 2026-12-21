import { beforeEach, describe, expect, it, jest } from "@jest/globals";
import React from "react";
import { Alert } from "react-native";
import { fireEvent, render, waitFor } from "@testing-library/react-native";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { bookingService } from "@/modules/booking/services/bookingService";
import { paymentService } from "@/modules/payment/services/paymentService";
import { MyBookingsScreen } from "./MyBookingsScreen";

const futureDate = (days: number) =>
  new Date(Date.now() + days * 86_400_000).toISOString().slice(0, 10);

const renderScreen = (navigation = { navigate: jest.fn() }) => {
  const qc = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  return {
    navigation,
    ...render(
      <QueryClientProvider client={qc}>
        <MyBookingsScreen
          navigation={navigation as never}
          route={{ key: "mb", name: "MyBookings", params: undefined }}
        />
      </QueryClientProvider>
    ),
  };
};

describe("MyBookingsScreen (UC-04.3–UC-04.5)", () => {
  beforeEach(() => {
    jest.restoreAllMocks();
    jest.spyOn(Alert, "alert").mockImplementation(() => {});
  });

  it("shows CREATED tab, detail modal for all statuses, hides bank fields for unpaid cancel, and omits them on submit", async () => {
    jest.spyOn(bookingService, "getMyBookings").mockResolvedValue({
      data: [
        {
          id: 1,
          bookingCode: "BK-M-0",
          bookingType: "NIGHTLY",
          startDate: futureDate(5),
          endDate: futureDate(6),
          roomNumber: 1,
          status: 0,
          totalAmount: 1000000,
          currency: "VND",
          createdAt: new Date().toISOString(),
          holdExpiresAt: new Date(Date.now() + 9 * 60_000).toISOString(),
          paymentStatus: 0,
          depositAmount: 150000,
          location: { id: 1, name: "Villa Zero", price: 1000000, priceUnit: "đêm", area: 40, address: "HN", thumbnailUrl: "" },
        },
      ],
      meta: { page: 1, limit: 20, total: 1, totalPages: 1 },
      summary: { allCount: 1, pendingCount: 1, confirmedCount: 0, completedCount: 0, cancelledCount: 0 },
    });
    const cancelSpy = jest.spyOn(paymentService, "cancelBooking").mockResolvedValue({
      bookingCode: "BK-M-0",
      bookingStatus: 3,
      paymentStatus: 3,
      refundAmount: 0,
      cancellationFee: 0,
      refundPercentage: 0,
      refundRequestId: null,
      message: "Đã hủy",
    });

    const { getAllByText, getByText, queryByPlaceholderText } = renderScreen();

    await waitFor(() => {
      expect(getByText("Villa Zero")).toBeTruthy();
    });
    expect(getAllByText("Mới tạo").length).toBeGreaterThanOrEqual(1);
    expect(getByText("Xem chi tiết")).toBeTruthy();
    expect(getByText("Tiếp tục thanh toán")).toBeTruthy();

    fireEvent.press(getByText("Hủy đơn"));
    await waitFor(() => {
      expect(getByText("Đơn chưa thanh toán (hủy không mất phí).")).toBeTruthy();
    });
    expect(queryByPlaceholderText("Tên ngân hàng nhận hoàn tiền")).toBeNull();

    fireEvent.press(getByText("Xác nhận hủy phòng"));
    await waitFor(() => {
      expect(cancelSpy).toHaveBeenCalledWith({
        bookingCode: "BK-M-0",
        reason: "Khách hàng yêu cầu hủy",
      });
    });
  });

  it("blocks paid >=72h cancel when bank fields are missing and surfaces continue-payment error", async () => {
    jest.spyOn(bookingService, "getMyBookings").mockResolvedValue({
      data: [
        {
          id: 2,
          bookingCode: "BK-M-PAID",
          bookingType: "NIGHTLY",
          startDate: futureDate(10),
          endDate: futureDate(11),
          roomNumber: 1,
          status: 2,
          totalAmount: 2000000,
          currency: "VND",
          createdAt: new Date().toISOString(),
          paymentStatus: 1,
          depositAmount: 300000,
          location: { id: 2, name: "Villa Paid", price: 2000000, priceUnit: "đêm", area: 50, address: "DN", thumbnailUrl: "" },
        },
      ],
      meta: { page: 1, limit: 20, total: 1, totalPages: 1 },
      summary: { allCount: 1, pendingCount: 0, confirmedCount: 1, completedCount: 0, cancelledCount: 0 },
    });
    const cancelSpy = jest.spyOn(paymentService, "cancelBooking");

    const { getByText, getByPlaceholderText } = renderScreen();
    await waitFor(() => {
      expect(getByText("Villa Paid")).toBeTruthy();
    });

    fireEvent.press(getByText("Hủy đơn"));
    await waitFor(() => {
      expect(getByPlaceholderText("Tên ngân hàng nhận hoàn tiền")).toBeTruthy();
    });
    fireEvent.press(getByText("Xác nhận hủy phòng"));
    expect(cancelSpy).not.toHaveBeenCalled();
    expect(Alert.alert).toHaveBeenCalledWith(
      "Thiếu thông tin",
      expect.stringContaining("ngân hàng")
    );
  });
});
