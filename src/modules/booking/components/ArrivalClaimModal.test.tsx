import React from "react";
import { Alert } from "react-native";
import { beforeEach, describe, expect, it, jest } from "@jest/globals";
import { fireEvent, render, screen, waitFor } from "@testing-library/react-native";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { bookingService } from "../services/bookingService";
import { ArrivalClaimModal } from "./ArrivalClaimModal";

const renderModal = () => {
  const onClose = jest.fn();
  const onChanged = jest.fn();
  render(
    <QueryClientProvider
      client={new QueryClient({ defaultOptions: { mutations: { gcTime: 0 } } })}
    >
      <ArrivalClaimModal bookingCode="BK-1" onClose={onClose} onChanged={onChanged} />
    </QueryClientProvider>
  );
  return { onClose, onChanged };
};
const note = () => screen.getByLabelText("Mô tả việc bạn đã đến");
const submit = () => fireEvent.press(screen.getByLabelText("Gửi phản hồi đã đến"));

describe("ArrivalClaimModal", () => {
  beforeEach(() => {
    jest.restoreAllMocks();
    jest.spyOn(Alert, "alert").mockImplementation(() => {});
  });

  it("requires a note of at most 500 characters", () => {
    const claim = jest.spyOn(bookingService, "claimArrival");
    renderModal();
    expect(note().props.maxLength).toBe(500);
    fireEvent.changeText(note(), "   ");
    submit();
    expect(screen.getByText("Vui lòng mô tả việc bạn đã đến.")).toBeTruthy();
    expect(claim).not.toHaveBeenCalled();
  });

  it("sends the trimmed note once, then closes and reports the change", async () => {
    let finish!: () => void;
    const claim = jest.spyOn(bookingService, "claimArrival").mockReturnValue(
      new Promise((resolve) => {
        finish = () =>
          resolve({ bookingCode: "BK-1", status: 6, noShowState: "DISPUTED" });
      })
    );
    const { onClose, onChanged } = renderModal();
    fireEvent.changeText(note(), " Tôi đến lúc 15:00 ");
    submit();
    submit();
    await waitFor(() =>
      expect(claim.mock.calls).toEqual([["BK-1", "Tôi đến lúc 15:00"]])
    );
    finish();
    await waitFor(() => expect(onChanged).toHaveBeenCalledTimes(1));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it.each([
    [404, true],
    [409, true],
    [500, false],
  ])("on %i, closing and refreshing is %p", async (status, stale) => {
    jest.spyOn(bookingService, "claimArrival").mockRejectedValue({
      response: { status, data: { message: "Đơn đã được chốt" } },
    });
    const { onClose, onChanged } = renderModal();
    fireEvent.changeText(note(), "Tôi đã đến");
    submit();
    if (stale) {
      await waitFor(() => expect(onChanged).toHaveBeenCalledTimes(1));
      expect(onClose).toHaveBeenCalledTimes(1);
      expect(Alert.alert).toHaveBeenCalledWith(expect.any(String), "Đơn đã được chốt");
    } else {
      expect(await screen.findByText("Đơn đã được chốt")).toBeTruthy();
      expect(onClose).not.toHaveBeenCalled();
      expect(note().props.value).toBe("Tôi đã đến");
    }
  });
});
