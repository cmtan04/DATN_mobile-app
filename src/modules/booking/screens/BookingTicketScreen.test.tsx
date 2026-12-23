import React from "react";
import { Linking } from "react-native";
import { beforeEach, describe, expect, it, jest } from "@jest/globals";
import { fireEvent, render, waitFor } from "@testing-library/react-native";
import { BookingStatus, BookingTicketResponse } from "@/shared/types";
import { bookingService } from "../services/bookingService";
import { ticketCache } from "../utils/ticketUtils";
import { BookingTicketScreen } from "./BookingTicketScreen";

jest.mock("react-native-qrcode-svg", () => {
  const { Text } = require("react-native");
  return ({ value }: { value: string }) => <Text testID="qr-value">{value}</Text>;
});
jest.mock("expo-clipboard", () => ({
  setStringAsync: jest.fn(async () => true),
}));
jest.mock("../services/bookingService", () => ({
  bookingService: {
    getBookingTicket: jest.fn(),
  },
}));
jest.mock("../utils/ticketUtils", () => {
  const actual = jest.requireActual("../utils/ticketUtils") as Record<string, unknown>;
  return {
    ...actual,
    ticketCache: {
      save: jest.fn(async () => undefined),
      get: jest.fn(async () => null),
      remove: jest.fn(async () => undefined),
    },
  };
});

const mockTicket: BookingTicketResponse = {
  bookingId: 10,
  bookingCode: "BK-UC05-MOB",
  qrTicketToken: "STH1.mobilepayload.mobilesig",
  status: BookingStatus.CONFIRMED,
  bookingType: "NIGHTLY",
  startDate: "2030-05-01",
  endDate: "2030-05-03",
  startTime: null,
  endTime: null,
  roomNumber: 2,
  totalAmount: 2000000,
  depositAmount: 300000,
  checkedInAt: null,
  checkedOutAt: null,
  location: { id: 5, name: "StayHub Mobile Villa", address: "10 Test St" },
  guest: { id: 3, fullName: "Nguyen Van A", phoneNumber: "0912345678", email: "a@test.local" },
};

const navigation = { goBack: jest.fn() } as any;
const route = { params: { bookingCode: "BK-UC05-MOB" } } as any;
const getTicketMock = bookingService.getBookingTicket as jest.MockedFunction<
  typeof bookingService.getBookingTicket
>;
const cacheGetMock = ticketCache.get as jest.MockedFunction<typeof ticketCache.get>;

describe("BookingTicketScreen (UC-05.1)", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("fetches signed STH1 ticket from API and caches it offline", async () => {
    getTicketMock.mockResolvedValueOnce(mockTicket);

    const { findByTestId, findByText } = render(
      <BookingTicketScreen route={route} navigation={navigation} />
    );

    expect(await findByTestId("qr-value")).toHaveTextContent("STH1.mobilepayload.mobilesig");
    expect(await findByText("StayHub Mobile Villa")).toBeTruthy();
    expect(await findByText("Nguyen Van A")).toBeTruthy();
    expect(ticketCache.save).toHaveBeenCalledWith(mockTicket);
  });

  it("falls back to SecureStore signed cache when network fails", async () => {
    getTicketMock.mockRejectedValueOnce(new Error("Network Error"));
    cacheGetMock.mockResolvedValueOnce({
      ...mockTicket,
      status: BookingStatus.CHECKED_IN,
    });

    const { findByTestId, findByText } = render(
      <BookingTicketScreen route={route} navigation={navigation} />
    );

    expect(await findByTestId("qr-value")).toHaveTextContent("STH1.mobilepayload.mobilesig");
    expect(await findByText("Đã nhận phòng")).toBeTruthy();
    expect(await findByText(/ngoại tuyến \(Offline\)/i)).toBeTruthy();
  });

  it("blocks QR rendering on 400/404 and supports retry", async () => {
    getTicketMock
      .mockRejectedValueOnce({
        response: { status: 400, data: { message: "Booking is not eligible" } },
      })
      .mockResolvedValueOnce(mockTicket);

    const { findByText, queryByTestId } = render(
      <BookingTicketScreen route={route} navigation={navigation} />
    );

    expect(await findByText("Booking is not eligible")).toBeTruthy();
    expect(queryByTestId("qr-value")).toBeNull();
    expect(ticketCache.get).not.toHaveBeenCalled();
    expect(ticketCache.remove).toHaveBeenCalledWith("BK-UC05-MOB");

    fireEvent.press(await findByText("Thử lại"));
    await waitFor(() => {
      expect(queryByTestId("qr-value")).toHaveTextContent("STH1.mobilepayload.mobilesig");
    });
  });

  it("calls the host once the server sends the number", async () => {
    const open = jest.spyOn(Linking, "openURL").mockResolvedValue(true);
    getTicketMock.mockResolvedValueOnce({
      ...mockTicket,
      owner: { fullName: "Trần Chủ Nhà", phoneNumber: "0911 222 333" },
      contactOpensAt: "2020-01-01T00:00:00.000Z",
    });
    const { findByLabelText, getByText } = render(
      <BookingTicketScreen route={route} navigation={navigation} />
    );
    fireEvent.press(await findByLabelText("Gọi chủ phòng 0911 222 333"));
    expect(open).toHaveBeenCalledWith("tel:0911222333");
    expect(getByText("Trần Chủ Nhà")).toBeTruthy();
  });

  it("says when the number opens, and nothing on tickets without contacts", async () => {
    getTicketMock.mockResolvedValueOnce({
      ...mockTicket,
      owner: { fullName: "Trần Chủ Nhà", phoneNumber: null },
      contactOpensAt: "2030-04-28T07:00:00.000Z",
    });
    const first = render(<BookingTicketScreen route={route} navigation={navigation} />);
    expect(
      await first.findByText("Số điện thoại hiện từ 14:00 28/04/2030.")
    ).toBeTruthy();
    first.unmount();

    getTicketMock.mockResolvedValueOnce(mockTicket);
    const second = render(<BookingTicketScreen route={route} navigation={navigation} />);
    expect(await second.findByTestId("qr-value")).toBeTruthy();
    expect(second.queryByText("Liên hệ chủ phòng")).toBeNull();
  });

  it("points to support when the host has no number", async () => {
    getTicketMock.mockResolvedValueOnce({
      ...mockTicket,
      endDate: "2099-05-02",
      owner: { fullName: "Trần Chủ Nhà", phoneNumber: null },
      contactOpensAt: "2020-01-01T00:00:00.000Z",
    });
    const { findByText } = render(
      <BookingTicketScreen route={route} navigation={navigation} />
    );
    expect(
      await findByText(/chưa cung cấp số điện thoại.*liên hệ bộ phận hỗ trợ/)
    ).toBeTruthy();
  });

  it("shows hourly check-in and check-out in Vietnam time", async () => {
    getTicketMock.mockResolvedValueOnce({
      ...mockTicket,
      bookingType: "HOURLY",
      startTime: "2030-05-01T15:00:00.000Z",
      endTime: "2030-05-01T19:00:00.000Z",
    });
    const { findByText, getByText } = render(
      <BookingTicketScreen route={route} navigation={navigation} />
    );
    expect(await findByText("22:00 01/05/2030")).toBeTruthy();
    expect(getByText("02:00 02/05/2030")).toBeTruthy();
  });
});
