import { beforeEach, describe, expect, it, jest } from "@jest/globals";
import {
  computeHoldRemainingSeconds,
  computeRefundPreview,
} from "../src/modules/booking/utils/bookingUtils";
import { bookingService } from "../src/modules/booking/services/bookingService";
import { paymentService } from "../src/modules/payment/services/paymentService";
import { axiosClient } from "../src/shared/api/axiosClient";

describe("mobile-app UC-04 offline E2E", () => {
  beforeEach(() => {
    jest.restoreAllMocks();
  });

  it("executes booking creation -> VietQR checkout (paymentId, 10m hold) -> refund preview -> unpaid cancel", async () => {
    const holdExpiresAt = new Date(Date.now() + 600_000).toISOString();
    jest.spyOn(axiosClient, "post").mockImplementation(async (url: string) => {
      if (url === "/booking") {
        return {
          data: {
            id: 1,
            bookingCode: "BK-E2E-M",
            bookingType: "NIGHTLY",
            locationId: 10,
            startDate: "2030-05-10",
            endDate: "2030-05-12",
            roomNumber: 1,
            status: 0,
            totalAmount: 2000000,
            depositAmount: 300000,
            holdExpiresAt,
            currency: "VND",
          },
        };
      }
      if (url === "/transactions/checkout") {
        return {
          data: {
            paymentId: 321,
            orderCode: 900321,
            depositAmount: 300000,
            holdExpiresAt,
            qrCode: "000201",
            bankName: "VCB",
            accountName: "STAYHUB",
            accountNumber: "11223344",
            ammount: 300000,
            description: "BK-E2E-M",
          },
        };
      }
      return {
        data: {
          bookingCode: "BK-E2E-M",
          bookingStatus: 3,
          paymentStatus: 3,
          refundAmount: 0,
          cancellationFee: 0,
          refundPercentage: 0,
          refundRequestId: null,
          message: "Cancelled",
        },
      };
    });

    const created = await bookingService.createBooking({
      locationId: 10,
      bookingType: "NIGHTLY",
      startDate: "2030-05-10",
      endDate: "2030-05-12",
      roomNumber: 1,
      note: "Quiet room",
      currency: "VND",
    });
    expect(created.bookingCode).toBe("BK-E2E-M");
    expect(created.depositAmount).toBe(300000);

    const checkout = await paymentService.checkoutPayment({
      bookingCode: created.bookingCode,
    });
    expect(checkout.paymentId).toBe(321);
    expect(computeHoldRemainingSeconds(checkout.holdExpiresAt)).toBeGreaterThan(590);

    const preview = computeRefundPreview({
      status: 2,
      bookingType: "NIGHTLY",
      startDate: "2030-05-10",
      totalAmount: 2000000,
      depositAmount: 300000,
      paymentStatus: 1,
    }, new Date("2030-05-05T07:00:00.000Z"));
    expect(preview.refundPercentage).toBe(100);
    expect(preview.requiresBankInfo).toBe(true);

    const cancelled = await paymentService.cancelBooking({
      bookingCode: created.bookingCode,
      reason: "Change plan",
    });
    expect(cancelled.bookingStatus).toBe(3);
    expect(cancelled.refundRequestId).toBeNull();
  });
});
