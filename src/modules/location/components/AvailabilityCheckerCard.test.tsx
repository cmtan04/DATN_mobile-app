import { afterEach, beforeEach, describe, expect, it, jest } from "@jest/globals";
import React from "react";
import { StyleSheet } from "react-native";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react-native";
import { theme } from "@/app/theme";
import { bookingKeys } from "@/modules/booking/hooks/useBookingQueries";
import { bookingService } from "@/modules/booking/services/bookingService";
import { GetAvailableRoomsRequest } from "@/shared/types/booking";
import { AvailabilityCheckerCard, AvailabilityCheckerCardProps } from "./AvailabilityCheckerCard";

const hoursBetween = (params: GetAvailableRoomsRequest) =>
  (Date.parse(params.endTime ?? "") - Date.parse(params.startTime ?? "")) / 3_600_000;

describe("AvailabilityCheckerCard", () => {
  // Rooms of a night or of an hourly window, by its start
  let rooms: Record<string, number>;
  let get: jest.SpiedFunction<typeof bookingService.getAvailableRooms>;

  beforeEach(() => {
    jest.useFakeTimers({ now: new Date(2030, 4, 10, 8, 30), advanceTimers: true });
    rooms = {};
    get = jest
      .spyOn(bookingService, "getAvailableRooms")
      .mockImplementation(async (params) => {
        const isHourly = params.bookingType === "HOURLY";
        const units = isHourly
          ? hoursBetween(params)
          : Math.round(
              (Date.parse(params.endDate ?? "") - Date.parse(params.startDate ?? "")) /
                86_400_000
            );
        const total = units * (isHourly ? 200_000 : 1_000_000) * (params.roomCount ?? 1);
        return {
          availableRooms: rooms[params.startDate ?? params.startTime ?? ""] ?? 2,
          bookingType: params.bookingType,
          durationUnits: units,
          estimatedTotal: total,
          depositAmount: total * 0.15,
        };
      });
  });

  afterEach(() => {
    jest.useRealTimers();
    jest.restoreAllMocks();
  });

  const newClient = () =>
    new QueryClient({
      defaultOptions: { queries: { retry: false, gcTime: Infinity } },
    });
  const renderCard = (
    props: Partial<AvailabilityCheckerCardProps> = {},
    client = newClient()
  ) => {
    const onProceedBooking = jest.fn();
    render(
      <QueryClientProvider client={client}>
        <AvailabilityCheckerCard
          locationId={12}
          nightlyPrice={1_000_000}
          hourlyPrice={200_000}
          minHours={2}
          onProceedBooking={onProceedBooking}
          {...props}
        />
      </QueryClientProvider>
    );
    return { onProceedBooking };
  };
  const book = () => screen.getByTestId("availability-book-btn");
  const day = (date: number) => screen.getByTestId(`day-2030-05-${date}`);
  const hour = (value: number) => screen.getByTestId(`hour-${value}`);

  describe("by the night", () => {
    it("shows the rooms of 14 days without picking one", async () => {
      rooms["2030-05-12"] = 0;
      renderCard();
      expect(await screen.findByLabelText("12/05/2030, hết phòng")).toBeDisabled();
      expect(screen.getByLabelText("23/05/2030, còn 2 phòng")).toBeEnabled();
      expect(screen.getByText("Hôm nay")).toBeTruthy();
      expect(get).toHaveBeenCalledTimes(14);
      expect(book()).toBeDisabled();
    });

    it("quotes by itself and books the picked nights", async () => {
      rooms["2030-05-13"] = 0;
      const { onProceedBooking } = renderCard();
      await screen.findByLabelText("13/05/2030, hết phòng");

      fireEvent.press(day(11));
      expect(await screen.findByText("1.000.000 đ")).toBeTruthy();
      expect(screen.getByText(/Chạm ngày trả phòng/)).toBeTruthy();

      fireEvent.press(day(13)); // sold out, but only slept until then
      expect(await screen.findByText("2.000.000 đ")).toBeTruthy();
      expect(screen.getByText("Còn 2 phòng cho cả kỳ")).toBeTruthy();
      expect(screen.getByText(/300\.000 đ/)).toBeTruthy();
      expect(day(12)).toBeSelected();

      fireEvent.press(book());
      expect(onProceedBooking).toHaveBeenCalledWith({
        bookingType: "NIGHTLY",
        startDate: "2030-05-11",
        endDate: "2030-05-13",
        roomCount: 1,
      });
    });

    it("keeps the room count within what is free", async () => {
      rooms["2030-05-20"] = 1;
      renderCard();
      fireEvent.press(day(11));
      await screen.findByText("1.000.000 đ");
      fireEvent.press(screen.getByTestId("availability-room-plus"));
      expect(await screen.findByText("2.000.000 đ")).toBeTruthy();
      expect(screen.getByTestId("availability-room-plus")).toBeDisabled();

      fireEvent.press(day(20)); // one room left there
      fireEvent.press(day(20));
      await waitFor(() =>
        expect(screen.getByTestId("availability-room-value")).toHaveTextContent("1")
      );
      expect(await screen.findByText("Còn 1 phòng cho cả kỳ")).toBeTruthy();
      expect(book()).toBeEnabled();
    });

    it("does not book an earlier quote that cannot be refreshed", async () => {
      renderCard();
      fireEvent.press(day(12));
      await screen.findByText("1.000.000 đ");
      fireEvent.press(day(11)); // starts again from an earlier day
      await waitFor(() => expect(book()).toBeEnabled());
      fireEvent.press(day(12)); // the check-out day
      jest.setSystemTime(Date.now() + 31_000);

      let fail: (error: Error) => void = () => {};
      get.mockReturnValueOnce(new Promise((_, reject) => (fail = reject)));
      fireEvent.press(day(12)); // quoted 31 seconds ago
      expect(book()).toBeDisabled();
      await act(async () => fail(new Error("offline")));
      expect(await screen.findByText("Thử lại")).toBeTruthy();
      expect(book()).toBeDisabled();
    });

    it("reuses the rooms for a minute, until a booking is made", async () => {
      const client = newClient();
      renderCard({}, client);
      await screen.findByLabelText("23/05/2030, còn 2 phòng");
      screen.unmount();
      renderCard({}, client);
      expect(screen.getByLabelText("23/05/2030, còn 2 phòng")).toBeTruthy();
      expect(get).toHaveBeenCalledTimes(14);

      await act(() => client.invalidateQueries({ queryKey: bookingKeys.all }));
      expect(get).toHaveBeenCalledTimes(28);
    });

    it("drops yesterday when the screen stays open past midnight", () => {
      renderCard();
      jest.setSystemTime(new Date(2030, 4, 11, 0, 5));
      fireEvent.press(day(15));
      expect(screen.queryByTestId("day-2030-05-10")).toBeNull();
      expect(screen.getByText("Tháng 5")).toBeTruthy();
    });

    it("names both months when the days span two", () => {
      jest.setSystemTime(new Date(2030, 11, 25, 9));
      renderCard();
      expect(screen.getByText("Tháng 12 – 1")).toBeTruthy();
    });

    it("never shows the quote of an earlier choice", async () => {
      renderCard();
      fireEvent.press(day(11));
      await screen.findByText("1.000.000 đ");

      let answer: (value: { availableRooms: number; estimatedTotal: number }) => void =
        () => {};
      get.mockReturnValueOnce(new Promise((resolve) => (answer = resolve)));
      fireEvent.press(day(14));
      expect(screen.queryByText("1.000.000 đ")).toBeNull();
      expect(book()).toBeDisabled();

      fireEvent.press(day(11)); // starts again from an earlier day
      await act(async () => answer({ availableRooms: 1, estimatedTotal: 7_777_000 }));
      expect(screen.queryByText("7.777.000 đ")).toBeNull();
      expect(await screen.findByText("1.000.000 đ")).toBeTruthy();
    });

    it("says why there is no quote and tries again", async () => {
      renderCard();
      await screen.findByLabelText("11/05/2030, còn 2 phòng");
      get.mockRejectedValueOnce({
        response: { status: 400, data: { message: "Máy chủ đang bận" } },
      });
      fireEvent.press(day(11));
      expect(await screen.findByText("Máy chủ đang bận")).toBeTruthy();
      expect(book()).toBeDisabled();
      fireEvent.press(screen.getByText("Thử lại"));
      expect(await screen.findByText("1.000.000 đ")).toBeTruthy();
    });

    it("keeps a day usable when its rooms cannot be loaded", async () => {
      get.mockRejectedValueOnce(new Error("offline"));
      renderCard();
      expect(await screen.findByLabelText("10/05/2030, chưa rõ số phòng")).toBeEnabled();
    });

    it("cannot book what the server calls sold out", async () => {
      renderCard();
      await screen.findByLabelText("11/05/2030, còn 2 phòng");
      get.mockResolvedValueOnce({ availableRooms: 0, estimatedTotal: 1_000_000 });
      fireEvent.press(day(11));
      expect(await screen.findByText("Hết phòng trong thời gian này")).toBeTruthy();
      expect(book()).toBeDisabled();
    });

    it("lets owners look but not book", async () => {
      renderCard({ isOwner: true });
      fireEvent.press(day(11));
      await screen.findByText("1.000.000 đ");
      expect(book()).toBeDisabled();
    });

    it("moves the strip to dates picked in the month view", async () => {
      renderCard();
      fireEvent.press(screen.getByTestId("availability-date-btn"));
      fireEvent.press(screen.getByLabelText("Tháng sau"));
      fireEvent.press(await screen.findByLabelText("05/06/2030, còn 2 phòng"));
      fireEvent.press(screen.getByLabelText("07/06/2030, còn 2 phòng"));
      fireEvent.press(screen.getByText("Xác nhận (2 đêm)"));

      expect(screen.getByTestId("day-2030-06-05")).toBeSelected();
      expect(screen.queryByTestId("day-2030-05-11")).toBeNull();
      expect(await screen.findByText("2.000.000 đ")).toBeTruthy();
    });

    it("forgets a day that was picked in the month view but not confirmed", () => {
      renderCard();
      fireEvent.press(screen.getByTestId("availability-date-btn"));
      fireEvent.press(screen.getByLabelText(/^28\/05\/2030/));
      fireEvent.press(screen.getByTestId("date-range-close"));
      expect(day(10)).not.toBeSelected();
      expect(screen.queryByTestId("day-2030-05-28")).toBeNull();
      expect(screen.getByText("Chưa chọn thời gian")).toBeTruthy();
    });
  });

  describe("by the hour", () => {
    it("shows the hours of today and refuses the ones that passed", async () => {
      rooms[new Date(2030, 4, 10, 13).toISOString()] = 0;
      rooms[new Date(2030, 4, 10, 14).toISOString()] = 0;
      renderCard();
      get.mockClear();
      fireEvent.press(screen.getByTestId("availability-mode-hourly"));

      expect(await screen.findByLabelText("14:00, hết phòng")).toBeDisabled();
      expect(screen.getByLabelText("08:00, đã qua")).toBeDisabled();
      expect(screen.getByLabelText("22:00, còn 2 phòng")).toBeEnabled();
      // Two-hour windows from 09:00 to 21:00: nothing in the past, nothing too short
      expect(get).toHaveBeenCalledTimes(13);
      expect(get.mock.calls.every(([params]) => hoursBetween(params) === 2)).toBe(true);
    });

    it("books from the first hour to the last one tapped", async () => {
      const { onProceedBooking } = renderCard();
      fireEvent.press(screen.getByTestId("availability-mode-hourly"));
      fireEvent.press(hour(14));
      expect(await screen.findByText("400.000 đ")).toBeTruthy();
      fireEvent.press(hour(16));
      expect(await screen.findByText("600.000 đ")).toBeTruthy();
      expect(screen.getByText(/14:00 → 17:00 \(3 giờ\)/)).toBeTruthy();

      fireEvent.press(book());
      expect(onProceedBooking).toHaveBeenCalledWith({
        bookingType: "HOURLY",
        startTime: new Date(2030, 4, 10, 14).toISOString(),
        endTime: new Date(2030, 4, 10, 17).toISOString(),
        roomCount: 1,
      });
    });

    it("offers hours only when there is no nightly price, and drops them with the day", async () => {
      renderCard({ nightlyPrice: null });
      expect(screen.getByTestId("availability-mode-nightly")).toBeDisabled();
      fireEvent.press(hour(14));
      await screen.findByText("400.000 đ");

      fireEvent.press(screen.getByTestId("availability-date-btn"));
      fireEvent.press(screen.getByLabelText("20/05/2030"));
      fireEvent.press(screen.getByText("Xác nhận"));
      expect(screen.queryByText("400.000 đ")).toBeNull();
      expect(hour(14)).not.toBeSelected();

      fireEvent.press(hour(8));
      await waitFor(() =>
        expect(get).toHaveBeenLastCalledWith(
          expect.objectContaining({
            startTime: new Date(2030, 4, 20, 8).toISOString(),
            roomCount: 1,
          })
        )
      );
    });

    it("opens on tomorrow when today has no hours left", async () => {
      jest.setSystemTime(new Date(2030, 4, 10, 21, 30));
      renderCard({ nightlyPrice: null });
      expect(await screen.findByLabelText("07:00, còn 2 phòng")).toBeEnabled();
      expect(screen.getByText(/11\/05\/2030/)).toBeTruthy();
    });
  });

  it("names its icon buttons and keeps switched-off choices readable", () => {
    renderCard({ hourlyPrice: null });
    expect(screen.getByLabelText("Giảm số phòng")).toBeTruthy();
    expect(screen.getByLabelText("Tăng số phòng")).toBeTruthy();
    expect(screen.getByTestId("availability-mode-hourly")).toBeDisabled();

    for (const [testID, text] of [
      ["availability-mode-hourly", "Theo giờ"],
      ["availability-book-btn", "Đặt phòng"],
    ]) {
      const button = StyleSheet.flatten(screen.getByTestId(testID).props.style);
      const label = StyleSheet.flatten(screen.getByText(text).props.style);
      expect(button.opacity ?? 1).toBe(1);
      expect(label.color).toBe(theme.colors.mutedForeground);
    }
  });
});
