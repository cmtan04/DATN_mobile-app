import React from "react";
import { Alert } from "react-native";
import { beforeEach, describe, expect, it, jest } from "@jest/globals";
import { fireEvent, render, screen, waitFor } from "@testing-library/react-native";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { paymentService } from "@/modules/payment/services/paymentService";
import { RefundAccountModal } from "./RefundAccountModal";

const BANKS = [
  { bin: "970436", name: "Vietcombank" },
  { bin: "970406", name: "Đông Á" },
];

const renderModal = () => {
  const onClose = jest.fn();
  const onChanged = jest.fn();
  render(
    <QueryClientProvider
      client={
        new QueryClient({
          defaultOptions: {
            queries: { retry: false, gcTime: 0 },
            mutations: { gcTime: 0 },
          },
        })
      }
    >
      <RefundAccountModal
        bookingCode="BK-1"
        reason="Sai số tài khoản"
        onClose={onClose}
        onChanged={onChanged}
      />
    </QueryClientProvider>
  );
  return { onClose, onChanged };
};

const fillIn = async () => {
  fireEvent.changeText(await screen.findByLabelText("Tìm ngân hàng"), "dong a");
  expect(screen.queryByText("Vietcombank")).toBeNull();
  fireEvent.press(screen.getByLabelText("Chọn ngân hàng Đông Á"));
  fireEvent.changeText(screen.getByLabelText("Số tài khoản nhận tiền"), "0123 456 789");
  fireEvent.changeText(screen.getByLabelText("Tên chủ tài khoản"), "Nguyen Van A");
};
const submit = () => fireEvent.press(screen.getByLabelText("Gửi tài khoản nhận tiền"));

describe("RefundAccountModal", () => {
  beforeEach(() => {
    jest.restoreAllMocks();
    jest.spyOn(Alert, "alert").mockImplementation(() => {});
    jest.spyOn(paymentService, "getBanks").mockResolvedValue(BANKS);
  });

  it("sends the chosen bank once, never logs the account, then closes and reports the change", async () => {
    const logs = (["log", "info", "warn", "error"] as const).map((level) =>
      jest.spyOn(console, level).mockImplementation(() => {})
    );
    let finish!: () => void;
    const update = jest.spyOn(paymentService, "updateRefundAccount").mockReturnValue(
      new Promise((resolve) => {
        finish = () => resolve({ bookingCode: "BK-1", refundStatus: "PENDING" });
      })
    );
    const { onClose, onChanged } = renderModal();
    expect(screen.getByText(/Sai số tài khoản/)).toBeTruthy();
    await fillIn();
    submit();
    submit();
    await waitFor(() => expect(update).toHaveBeenCalledTimes(1));
    expect(update).toHaveBeenCalledWith({
      bookingCode: "BK-1",
      bankBin: "970406",
      accountNumber: "0123456789",
      accountHolder: "NGUYEN VAN A",
    });
    finish();
    await waitFor(() => expect(onChanged).toHaveBeenCalledTimes(1));
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(JSON.stringify(logs.map((l) => l.mock.calls))).not.toContain("0123456789");
  });

  it("does not send an incomplete account", async () => {
    const update = jest.spyOn(paymentService, "updateRefundAccount");
    renderModal();
    await screen.findByLabelText("Tìm ngân hàng");
    submit();
    expect(await screen.findByText("Vui lòng chọn ngân hàng nhận tiền.")).toBeTruthy();
    expect(update).not.toHaveBeenCalled();
  });

  it("offers a retry when the bank list fails to load", async () => {
    jest
      .spyOn(paymentService, "getBanks")
      .mockRejectedValueOnce(new Error("Network Error"))
      .mockResolvedValue(BANKS);
    renderModal();
    fireEvent.press(await screen.findByLabelText("Tải lại danh sách ngân hàng"));
    expect(await screen.findByText("Vietcombank")).toBeTruthy();
  });

  it.each([
    [409, true],
    [404, true],
    [429, false],
    [400, false],
  ])("on %i, closing and refreshing is %p", async (status, stale) => {
    jest.spyOn(paymentService, "updateRefundAccount").mockRejectedValue({
      response: { status, data: { message: "Máy chủ từ chối" } },
    });
    const { onClose, onChanged } = renderModal();
    await fillIn();
    submit();
    if (stale) {
      await waitFor(() => expect(onChanged).toHaveBeenCalledTimes(1));
      expect(onClose).toHaveBeenCalledTimes(1);
      expect(Alert.alert).toHaveBeenCalledWith(expect.any(String), "Máy chủ từ chối");
    } else {
      expect(
        await screen.findByText(status === 429 ? /quá nhanh/ : "Máy chủ từ chối")
      ).toBeTruthy();
      expect(onClose).not.toHaveBeenCalled();
      expect(onChanged).not.toHaveBeenCalled();
      expect(screen.getByLabelText("Số tài khoản nhận tiền").props.value).toBe("0123 456 789");
    }
  });
});
