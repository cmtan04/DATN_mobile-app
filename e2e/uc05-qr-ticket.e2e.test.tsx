import React from "react";
import { afterEach, describe, expect, it, jest } from "@jest/globals";
import { render, waitFor } from "@testing-library/react-native";
import { BookingStatus } from "@/shared/types";
import { axiosClient } from "@/shared/api/axiosClient";
import { BookingTicketScreen } from "@/modules/booking/screens/BookingTicketScreen";

jest.mock("react-native-qrcode-svg", () => {
  const { Text } = require("react-native");
  return ({ value }: { value: string }) => <Text testID="qr-value">{value}</Text>;
});
jest.mock("expo-clipboard", () => ({
  setStringAsync: jest.fn(async () => true),
}));
jest.mock("expo-secure-store", () => {
  const store = new Map<string, string>();
  return {
    setItemAsync: jest.fn(async (k: string, v: string) => {
      store.set(k, v);
    }),
    getItemAsync: jest.fn(async (k: string) => store.get(k) ?? null),
    deleteItemAsync: jest.fn(async (k: string) => {
      store.delete(k);
    }),
  };
});

describe("UC-05.1 offline E2E: signed QR ticket & SecureStore cache", () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it("fetches STH1 ticket even when initialBooking param exists, caches it, and serves it offline", async () => {
    const getSpy = jest.spyOn(axiosClient, "get").mockResolvedValueOnce({
      data: {
        bookingId: 11,
        bookingCode: "BK-E2E-05",
        qrTicketToken: "STH1.e2epayload.e2esig",
        status: BookingStatus.CONFIRMED,
        bookingType: "NIGHTLY",
        startDate: "2030-06-01",
        endDate: "2030-06-03",
        startTime: null,
        endTime: null,
        roomNumber: 1,
        totalAmount: 1000000,
        depositAmount: 150000,
        checkedInAt: null,
        checkedOutAt: null,
        location: { id: 2, name: "E2E Villa", address: "1 Test Rd" },
        guest: { id: 3, fullName: "E2E Guest", phoneNumber: "0900000000", email: "g@test.local" },
      },
    });

    const nav = { goBack: jest.fn() } as any;
    const route = {
      params: {
        bookingCode: "BK-E2E-05",
        booking: {
          id: 11,
          bookingCode: "BK-E2E-05",
          startDate: "2030-06-01",
          endDate: "2030-06-03",
          roomNumber: 1,
          status: BookingStatus.CONFIRMED,
          totalAmount: 1000000,
          currency: "vnd",
          createdAt: "2026-12-21T00:00:00.000Z",
          location: { id: 2, name: "E2E Villa", price: 500000, priceUnit: "đêm", area: 40, address: "1 Test Rd", thumbnailUrl: "" },
        },
      },
    } as any;

    const first = render(<BookingTicketScreen route={route} navigation={nav} />);
    await waitFor(() => {
      expect(getSpy).toHaveBeenCalledWith("/booking/BK-E2E-05/ticket");
      expect(first.getByTestId("qr-value")).toHaveTextContent("STH1.e2epayload.e2esig");
    });

    // Offline reload serves cached signed ticket
    getSpy.mockRejectedValueOnce(new Error("Offline"));
    const second = render(<BookingTicketScreen route={route} navigation={nav} />);
    expect(await second.findByTestId("qr-value")).toHaveTextContent("STH1.e2epayload.e2esig");
    expect(await second.findByText(/ngoại tuyến \(Offline\)/i)).toBeTruthy();
  });
});
