import React from "react";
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

    fireEvent.press(await findByText("Thử lại"));
    await waitFor(() => {
      expect(queryByTestId("qr-value")).toHaveTextContent("STH1.mobilepayload.mobilesig");
    });
  });
});
