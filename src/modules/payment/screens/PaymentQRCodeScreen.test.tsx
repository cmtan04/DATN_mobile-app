import { afterEach, beforeEach, describe, expect, it, jest } from "@jest/globals";
import React from "react";
import { render, act } from "@testing-library/react-native";
import { PaymentQRCodeScreen } from "./PaymentQRCodeScreen";

let capturedStreamOpts: {
  paymentId: number;
  enabled?: boolean;
  onSuccess: (ev: unknown) => void;
  onTerminal?: (status: "failed" | "cancelled" | "expired", ev: unknown) => void;
} | null = null;

jest.mock("../hooks/usePaymentStream", () => ({
  usePaymentStream: (opts: typeof capturedStreamOpts) => {
    capturedStreamOpts = opts;
  },
}));

jest.mock("react-native-qrcode-svg", () => {
  const { View } = require("react-native");
  return (props: { value: string }) => <View testID="qr-svg" accessibilityLabel={props.value} />;
});

jest.mock("expo-clipboard", () => ({
  setStringAsync: jest.fn(),
}));

describe("PaymentQRCodeScreen (UC-04.2)", () => {
  beforeEach(() => {
    capturedStreamOpts = null;
    jest.useFakeTimers();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it("uses server holdExpiresAt (10m default), passes paymentId to SSE, and shows 15% deposit label", () => {
    const replace = jest.fn();
    const holdExpiresAt = new Date(Date.now() + 8 * 60 * 1000).toISOString();

    const { getByText } = render(
      <PaymentQRCodeScreen
        navigation={{ replace } as never}
        route={{
          key: "qr",
          name: "PaymentQRCode",
          params: {
            paymentId: 444,
            orderCode: 999111,
            bookingCode: "BK-MOB-1",
            qrCode: "000201010212",
            amount: 150000,
            depositAmount: 150000,
            totalAmount: 1000000,
            holdExpiresAt,
            currency: "VND",
            accountName: "STAYHUB",
            accountNumber: "1234567890",
            bankName: "VCB",
          },
        }}
      />
    );

    expect(getByText("Số tiền cọc (15%)")).toBeTruthy();
    expect(getByText("Tổng giá trị đơn")).toBeTruthy();
    expect(getByText(/08:00|07:59/)).toBeTruthy();
    expect(capturedStreamOpts?.paymentId).toBe(444);

    act(() => {
      capturedStreamOpts?.onTerminal?.("failed", { paymentId: 444 });
    });
    expect(replace).toHaveBeenCalledWith(
      "PaymentResult",
      expect.objectContaining({ status: "failed", bookingCode: "BK-MOB-1" })
    );
  });
});
