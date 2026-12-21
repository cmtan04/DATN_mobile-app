import { describe, expect, it } from "@jest/globals";
import { computeHoldRemainingSeconds, computeRefundPreview } from "./bookingUtils";

describe("bookingUtils UC-04 helpers", () => {
  it("computes unpaid free cancel without bank info requirement", () => {
    const res = computeRefundPreview({
      status: 0,
      totalAmount: 1000000,
      depositAmount: 150000,
      paymentStatus: 0,
      startDate: "2030-05-10",
    });
    expect(res.isPaid).toBe(false);
    expect(res.requiresBankInfo).toBe(false);
    expect(res.refundAmount).toBe(0);
    expect(res.cancellationFee).toBe(0);
  });

  it("computes 100% at exact 72h for NIGHTLY (14:00 GMT+7 = 07:00 UTC)", () => {
    const now = new Date("2030-05-07T07:00:00.000Z");
    const res = computeRefundPreview(
      {
        status: 2,
        bookingType: "NIGHTLY",
        startDate: "2030-05-10",
        totalAmount: 2000000,
        depositAmount: 300000,
        paymentStatus: 1,
      },
      now
    );
    expect(res.refundPercentage).toBe(100);
    expect(res.refundAmount).toBe(300000);
    expect(res.cancellationFee).toBe(0);
    expect(res.requiresBankInfo).toBe(true);
  });

  it("computes 50% at exact 24h for HOURLY and 0% under 24h", () => {
    const at24 = computeRefundPreview(
      {
        status: 2,
        bookingType: "HOURLY",
        startTime: "2030-05-10T10:00:00.000Z",
        totalAmount: 1000000,
        depositAmount: 150001,
        paymentStatus: 1,
      },
      new Date("2030-05-09T10:00:00.000Z")
    );
    expect(at24.refundPercentage).toBe(50);
    expect(at24.refundAmount).toBe(75001);
    expect(at24.cancellationFee).toBe(75000);
    expect(at24.requiresBankInfo).toBe(true);

    const under24 = computeRefundPreview(
      {
        status: 2,
        bookingType: "HOURLY",
        startTime: "2030-05-10T10:00:00.000Z",
        totalAmount: 1000000,
        depositAmount: 150000,
        paymentStatus: 1,
      },
      new Date("2030-05-09T11:00:00.000Z")
    );
    expect(under24.refundPercentage).toBe(0);
    expect(under24.refundAmount).toBe(0);
    expect(under24.cancellationFee).toBe(150000);
    expect(under24.requiresBankInfo).toBe(false);
  });

  it("prefers server ISO holdExpiresAt and defaults to 600s (10m)", () => {
    const nowMs = Date.parse("2030-05-01T10:00:00.000Z");
    expect(
      computeHoldRemainingSeconds("2030-05-01T10:08:00.000Z", undefined, 600, nowMs)
    ).toBe(480);
    expect(computeHoldRemainingSeconds(undefined, undefined, 600, nowMs)).toBe(600);
    expect(
      computeHoldRemainingSeconds("2030-05-01T09:55:00.000Z", undefined, 600, nowMs)
    ).toBe(0);
  });
});
