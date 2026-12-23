import { describe, it, expect, jest, beforeEach } from "@jest/globals";
import React from "react";
import { StyleSheet } from "react-native";
import { theme } from "@/app/theme";
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react-native";
import { AvailabilityCheckerCard } from "./AvailabilityCheckerCard";
import { bookingService } from "@/modules/booking/services/bookingService";

jest.mock("@/modules/booking/services/bookingService", () => ({
  bookingService: {
    getAvailableRooms: jest.fn(),
  },
}));

describe("AvailabilityCheckerCard", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("checks NIGHTLY availability, re-queries on roomCount change, clamps roomCount, and displays 15% deposit breakdown", async () => {
    const onProceedBooking = jest.fn();
    (bookingService.getAvailableRooms as jest.Mock<any>)
      .mockResolvedValueOnce({
        availableRooms: 2,
        bookingType: "NIGHTLY",
        unitPrice: 1000000,
        durationUnits: 1,
        roomCount: 1,
        estimatedTotal: 1000000,
        depositAmount: 150000,
      })
      .mockResolvedValueOnce({
        availableRooms: 2,
        bookingType: "NIGHTLY",
        unitPrice: 1000000,
        durationUnits: 1,
        roomCount: 2,
        estimatedTotal: 2000000,
        depositAmount: 300000,
      })
      .mockResolvedValueOnce({
        availableRooms: 2,
        bookingType: "NIGHTLY",
        unitPrice: 1000000,
        durationUnits: 1,
        roomCount: 2,
        estimatedTotal: 2000000,
        depositAmount: 300000,
      });

    render(
      <AvailabilityCheckerCard
        locationId={12}
        nightlyPrice={1000000}
        hourlyPrice={200000}
        minHours={2}
        isOwner={false}
        onProceedBooking={onProceedBooking}
      />
    );

    fireEvent.press(screen.getByTestId("availability-check-btn"));

    await waitFor(() => {
      expect(bookingService.getAvailableRooms).toHaveBeenCalledWith(
        expect.objectContaining({
          locationId: 12,
          bookingType: "NIGHTLY",
          startDate: expect.stringMatching(/^\d{4}-\d{2}-\d{2}$/),
          endDate: expect.stringMatching(/^\d{4}-\d{2}-\d{2}$/),
          roomCount: 1,
        })
      );
    });

    expect(await screen.findByText(/Còn 2 phòng trống/)).toBeTruthy();
    expect(screen.getByText(/150\.000/)).toBeTruthy();

    // Post-check roomCount increment triggers immediate re-fetch with roomCount=2
    fireEvent.press(screen.getByTestId("availability-room-plus"));

    await waitFor(() => {
      expect(bookingService.getAvailableRooms).toHaveBeenLastCalledWith(
        expect.objectContaining({
          locationId: 12,
          bookingType: "NIGHTLY",
          roomCount: 2,
        })
      );
    });

    expect(await screen.findByText(/300\.000/)).toBeTruthy();

    // Press again -> requests roomCount=3, server returns availableRooms=2 -> clamps back to 2
    fireEvent.press(screen.getByTestId("availability-room-plus"));
    await waitFor(() => {
      expect(screen.getByTestId("availability-room-value").props.children).toBe(2);
    });

    fireEvent.press(screen.getByTestId("availability-book-btn"));
    expect(onProceedBooking).toHaveBeenCalledWith(
      expect.objectContaining({
        bookingType: "NIGHTLY",
        roomCount: 2,
      })
    );
  });

  it("supports HOURLY ISO time range with minHours and disables HOURLY when no hourlyPrice", async () => {
    (bookingService.getAvailableRooms as jest.Mock<any>).mockResolvedValueOnce({
      availableRooms: 1,
      bookingType: "HOURLY",
      unitPrice: 200000,
      durationUnits: 2,
      roomCount: 1,
      estimatedTotal: 400000,
      depositAmount: 60000,
    });

    const { rerender } = render(
      <AvailabilityCheckerCard
        locationId={12}
        nightlyPrice={1000000}
        hourlyPrice={200000}
        minHours={2}
        isOwner={false}
        onProceedBooking={jest.fn()}
      />
    );

    fireEvent.press(screen.getByTestId("availability-mode-hourly"));
    fireEvent.press(screen.getByTestId("availability-check-btn"));

    await waitFor(() => {
      expect(bookingService.getAvailableRooms).toHaveBeenCalledWith(
        expect.objectContaining({
          locationId: 12,
          bookingType: "HOURLY",
          startTime: expect.stringMatching(/^\d{4}-\d{2}-\d{2}T/),
          endTime: expect.stringMatching(/^\d{4}-\d{2}-\d{2}T/),
          roomCount: 1,
        })
      );
    });

    expect(await screen.findByText(/60\.000/)).toBeTruthy();

    rerender(
      <AvailabilityCheckerCard
        locationId={12}
        nightlyPrice={1000000}
        hourlyPrice={null}
        isOwner={false}
        onProceedBooking={jest.fn()}
      />
    );

    const hourlyBtn = screen.getByTestId("availability-mode-hourly");
    expect(hourlyBtn.props.accessibilityState?.disabled).toBe(true);
  });

  it("offers hours only, on a day the guest picks, when there is no nightly price", async () => {
    jest.useFakeTimers({ now: new Date(2030, 4, 10, 8), advanceTimers: true });
    try {
      (bookingService.getAvailableRooms as jest.Mock<any>).mockResolvedValue({
        availableRooms: 1,
        bookingType: "HOURLY",
        unitPrice: 150000,
        durationUnits: 3,
        roomCount: 1,
        estimatedTotal: 450000,
        depositAmount: 67500,
      });
      const onProceedBooking = jest.fn();
      render(
        <AvailabilityCheckerCard
          locationId={12}
          nightlyPrice={null}
          hourlyPrice={150000}
          minHours={3}
          onProceedBooking={onProceedBooking}
        />
      );
      expect(
        screen.getByTestId("availability-mode-nightly").props.accessibilityState
          ?.disabled
      ).toBe(true);

      fireEvent.press(screen.getByTestId("availability-date-btn"));
      fireEvent.press(screen.getByText("20"));
      fireEvent.press(screen.getByText("Xác nhận"));
      fireEvent.press(screen.getByTestId("availability-check-btn"));
      await screen.findByText("450.000 đ");
      fireEvent.press(screen.getByTestId("availability-book-btn"));
      expect(onProceedBooking).toHaveBeenCalledWith(
        expect.objectContaining({
          bookingType: "HOURLY",
          startTime: new Date(2030, 4, 20, 9).toISOString(),
          endTime: new Date(2030, 4, 20, 12).toISOString(),
        })
      );

      // The quote was for the old hours, so it must not survive a change.
      fireEvent.press(screen.getByText("14:00"));
      expect(screen.queryByText("450.000 đ")).toBeNull();
    } finally {
      jest.useRealTimers();
    }
  });

  const renderBothModes = () =>
    render(
      <AvailabilityCheckerCard
        locationId={12}
        nightlyPrice={1000000}
        hourlyPrice={200000}
        onProceedBooking={jest.fn()}
      />
    );

  it("drops a quote that arrives after the hours were changed", async () => {
    let answer: (value: object) => void = () => {};
    (bookingService.getAvailableRooms as jest.Mock<any>).mockReturnValue(
      new Promise((resolve) => {
        answer = resolve;
      })
    );
    renderBothModes();
    fireEvent.press(screen.getByTestId("availability-mode-hourly"));
    fireEvent.press(screen.getByTestId("availability-check-btn"));
    fireEvent.press(screen.getByText("14:00"));
    await act(async () => answer({ availableRooms: 1, estimatedTotal: 400000 }));

    expect(screen.queryByText("400.000 đ")).toBeNull();
    expect(
      screen.getByTestId("availability-book-btn").props.accessibilityState?.disabled
    ).toBe(true);
    expect(screen.getByText("Kiểm tra phòng trống")).toBeTruthy();
  });

  it("forgets a day that was picked but not confirmed", () => {
    jest.useFakeTimers({ now: new Date(2030, 4, 10, 8) });
    try {
      renderBothModes();
      fireEvent.press(screen.getByTestId("availability-mode-hourly"));
      fireEvent.press(screen.getByTestId("availability-date-btn"));
      fireEvent.press(screen.getByText("20"));
      fireEvent.press(screen.getByTestId("date-range-close"));

      fireEvent.press(screen.getByTestId("availability-mode-nightly"));
      fireEvent.press(screen.getByTestId("availability-date-btn"));
      fireEvent.press(screen.getByText(/^Xác nhận/));
      expect(screen.getByText("11/05/2030 → 12/05/2030")).toBeTruthy();
    } finally {
      jest.useRealTimers();
    }
  });

  it("disables book CTA when availableRooms === 0 or isOwner, and surfaces Vietnamese API error", async () => {
    (bookingService.getAvailableRooms as jest.Mock<any>)
      .mockResolvedValueOnce({
        availableRooms: 0,
        bookingType: "NIGHTLY",
        unitPrice: 1000000,
        durationUnits: 1,
        roomCount: 1,
        estimatedTotal: 0,
        depositAmount: 0,
      })
      .mockRejectedValueOnce({
        response: {
          status: 400,
          data: { message: "Thời gian thuê tối thiểu là 2 giờ" },
        },
      });

    render(
      <AvailabilityCheckerCard
        locationId={12}
        nightlyPrice={1000000}
        hourlyPrice={200000}
        isOwner={false}
        onProceedBooking={jest.fn()}
      />
    );

    fireEvent.press(screen.getByTestId("availability-check-btn"));

    await waitFor(() => {
      expect(screen.getByText(/Hết phòng trống/)).toBeTruthy();
    });
    expect(
      screen.getByTestId("availability-book-btn").props.accessibilityState?.disabled
    ).toBe(true);

    // Trigger API error
    fireEvent.press(screen.getByTestId("availability-check-btn"));
    expect(
      await screen.findByText("Thời gian thuê tối thiểu là 2 giờ")
    ).toBeTruthy();
  });

  it("names its icon buttons and keeps switched-off choices readable", () => {
    render(
      <AvailabilityCheckerCard
        locationId={12}
        nightlyPrice={1000000}
        hourlyPrice={null}
        onProceedBooking={jest.fn()}
      />
    );
    expect(screen.getByLabelText("Giảm số phòng")).toBeTruthy();
    expect(screen.getByLabelText("Tăng số phòng")).toBeTruthy();

    for (const [testID, text] of [
      ["availability-mode-hourly", "Theo giờ"],
      ["availability-book-btn", "Đặt ngay"],
    ]) {
      const button = StyleSheet.flatten(screen.getByTestId(testID).props.style);
      const label = StyleSheet.flatten(screen.getByText(text).props.style);
      expect(button.opacity ?? 1).toBe(1);
      expect(label.color).toBe(theme.colors.mutedForeground);
    }
  });
});
