import { afterEach, beforeEach, describe, expect, it, jest } from "@jest/globals";
import React from "react";
import { Modal } from "react-native";
import { fireEvent, render, screen, waitFor } from "@testing-library/react-native";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { bookingService } from "../services/bookingService";
import { DateRangeModal } from "./DateRangeModal";

it("closes with the Android Back button", async () => {
  const onClose = jest.fn();
  render(
    <DateRangeModal
      visible
      initialStartDate="2030-05-10"
      initialEndDate="2030-05-11"
      onClose={onClose}
      onConfirm={jest.fn()}
    />
  );
  screen.UNSAFE_getByType(Modal).props.onRequestClose?.({} as never);
  await waitFor(() => expect(onClose).toHaveBeenCalledTimes(1));
});

it("reads out full dates and moves between months", () => {
  render(
    <DateRangeModal
      visible
      initialStartDate="2030-05-10"
      initialEndDate="2030-05-11"
      onClose={jest.fn()}
      onConfirm={jest.fn()}
    />
  );
  expect(screen.getByLabelText("10/05/2030")).toBeSelected();
  expect(screen.getByLabelText("20/05/2030")).not.toBeSelected();
  fireEvent.press(screen.getByLabelText("Tháng sau"));
  expect(screen.getByLabelText("20/06/2030")).toBeTruthy();
  fireEvent.press(screen.getByLabelText("Tháng trước"));
  expect(screen.getByLabelText("20/05/2030")).toBeTruthy();
});

describe("rooms under each day", () => {
  beforeEach(() => {
    jest.useFakeTimers({ now: new Date(2030, 4, 10, 8), advanceTimers: true });
  });
  afterEach(() => {
    jest.useRealTimers();
    jest.restoreAllMocks();
  });

  const open = (locationId?: number) => {
    const onConfirm = jest.fn();
    const get = jest
      .spyOn(bookingService, "getAvailableRooms")
      .mockImplementation(async ({ startDate }) => {
        if (startDate === "2030-05-15") throw new Error("offline");
        return { availableRooms: startDate === "2030-05-13" ? 0 : 4 };
      });
    render(
      <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { gcTime: Infinity } } })}>
        <DateRangeModal
          visible
          locationId={locationId}
          initialStartDate=""
          initialEndDate=""
          onClose={jest.fn()}
          onConfirm={onConfirm}
        />
      </QueryClientProvider>
    );
    return { get, onConfirm };
  };

  it("shows rooms from today on, and takes a sold-out day only as check-out", async () => {
    const { get, onConfirm } = open(12);
    const soldOut = await screen.findByLabelText("13/05/2030, hết phòng");
    expect(get).toHaveBeenCalledTimes(22); // 10-31 May
    expect(await screen.findByLabelText("15/05/2030, chưa rõ số phòng")).toBeEnabled();
    expect(soldOut).toBeDisabled();
    expect(screen.getByLabelText("09/05/2030")).toBeDisabled();

    fireEvent.press(screen.getByLabelText("11/05/2030, còn 4 phòng"));
    fireEvent.press(screen.getByLabelText("13/05/2030, hết phòng"));
    fireEvent.press(screen.getByText("Xác nhận (2 đêm)"));
    expect(onConfirm).toHaveBeenCalledWith("2030-05-11", "2030-05-13");
  });

  it("loads the next month only when it is opened", async () => {
    const { get } = open(12);
    await screen.findByLabelText("13/05/2030, hết phòng");
    fireEvent.press(screen.getByLabelText("Tháng sau"));
    expect(await screen.findByLabelText("30/06/2030, còn 4 phòng")).toBeTruthy();
    expect(get).toHaveBeenCalledTimes(22 + 30);
  });

  it("remembers a sold-out night of the month before", async () => {
    open(12);
    await screen.findByLabelText("13/05/2030, hết phòng");
    fireEvent.press(screen.getByLabelText("12/05/2030, còn 4 phòng"));
    fireEvent.press(screen.getByLabelText("Tháng sau"));
    fireEvent.press(await screen.findByLabelText("02/06/2030, còn 4 phòng"));
    // 13 May is sold out in between, so the stay starts again here
    expect(screen.getByText("Xác nhận (1 đêm)")).toBeTruthy();
  });

  it("asks for nothing without a place", () => {
    const { get } = open();
    expect(screen.getByLabelText("13/05/2030")).toBeEnabled();
    expect(get).not.toHaveBeenCalled();
  });
});
