import { beforeEach, expect, it, jest } from "@jest/globals";
import React from "react";
import { Image } from "react-native";
import { render, screen } from "@testing-library/react-native";
import { resolveMediaUrl } from "@/shared/utils/media";
import { LocationBookingScreen } from "./LocationBookingScreen";
import { useLocationDetailQuery } from "@/modules/location/hooks/useLocationQueries";
import { useAvailableRooms } from "../hooks/useBookingQueries";

jest.mock("@/modules/location/hooks/useLocationQueries", () => ({
  useLocationDetailQuery: jest.fn(),
}));
jest.mock("../hooks/useBookingQueries", () => ({
  useAvailableRooms: jest.fn(),
  useCreateBooking: () => ({ mutateAsync: jest.fn() }),
}));
jest.mock("@/shared/stores/authStore", () => ({
  useAuthStore: () => ({ user: { id: 9 }, isAuthenticated: true }),
}));

const renderScreen = (params: object, location: object) => {
  (useLocationDetailQuery as jest.Mock<any>).mockReturnValue({
    isLoading: false,
    data: { id: 12, name: "Phòng họp", owner: { id: 5 }, media: [], ...location },
  });
  render(
    <LocationBookingScreen
      navigation={{ navigate: jest.fn(), replace: jest.fn() } as any}
      route={{
        key: "LocationBooking",
        name: "LocationBooking",
        params: { locationId: 12, ...params },
      }}
    />
  );
};

beforeEach(() => {
  (useAvailableRooms as jest.Mock<any>).mockReturnValue({ isLoading: false });
});

it("shows an hourly booking in hours at the hourly price", () => {
  renderScreen(
    {
      bookingType: "HOURLY",
      startTime: new Date(2030, 4, 10, 9).toISOString(),
      endTime: new Date(2030, 4, 10, 12).toISOString(),
      roomCount: 2,
    },
    { price: 900000, nightlyPrice: 900000, hourlyPrice: 150000, priceUnit: "VND" }
  );
  expect(screen.getByText("10/05/2030")).toBeTruthy();
  expect(screen.getByText("09:00 - 12:00")).toBeTruthy();
  expect(screen.getByText(/150\.000 đ x 3 giờ x 2 phòng/)).toBeTruthy();
  expect(screen.getAllByText("900.000 đ").length).toBeGreaterThan(0);
  expect(screen.queryByText(/đêm/)).toBeNull();
});

it("still shows a nightly booking in nights", () => {
  renderScreen(
    { bookingType: "NIGHTLY", startDate: "2030-05-10", endDate: "2030-05-12" },
    { price: 800000, priceUnit: "VND" }
  );
  expect(screen.getByText(/800\.000 đ x 2 đêm x 1 phòng/)).toBeTruthy();
  expect(screen.getByText("800.000 đ / đêm")).toBeTruthy();
});

it("loads a photo stored on our own server", () => {
  renderScreen(
    { bookingType: "NIGHTLY", startDate: "2030-05-10", endDate: "2030-05-12" },
    { price: 800000, priceUnit: "VND", media: [{ url: "uploads/villa.jpg" }] }
  );
  expect(screen.UNSAFE_getAllByType(Image)[0].props.source).toEqual({
    uri: resolveMediaUrl("uploads/villa.jpg"),
  });
});
