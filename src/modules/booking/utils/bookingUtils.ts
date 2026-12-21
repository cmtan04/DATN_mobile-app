const MS_PER_DAY = 24 * 60 * 60 * 1000;

/** Format a Date object to YYYY-MM-DD in local time. */
export function toApiDateString(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

/** Parse YYYY-MM-DD or ISO string into a local midnight Date. */
export function parseLocalDate(dateStr: string): Date {
  const datePart = dateStr.split("T")[0];
  const [y, m, d] = datePart.split("-").map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}

/** Format YYYY-MM-DD or ISO string to DD/MM/YYYY for UI display. */
export function formatDateDisplay(dateStr: string): string {
  if (!dateStr) return "--/--/----";
  const date = parseLocalDate(dateStr);
  const d = String(date.getDate()).padStart(2, "0");
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const y = date.getFullYear();
  return `${d}/${m}/${y}`;
}

/** Calculate number of nights between startDate and endDate (minimum 1). */
export function calculateNights(startDate: string, endDate: string): number {
  if (!startDate || !endDate) return 1;
  const start = parseLocalDate(startDate);
  const end = parseLocalDate(endDate);
  const diffDays = Math.round((end.getTime() - start.getTime()) / MS_PER_DAY);
  return diffDays > 0 ? diffDays : 1;
}

/** Calculate total booking price in VND. */
export function calculateTotalAmount(
  pricePerNight: number,
  nights: number,
  roomNumber: number
): number {
  const safePrice = Math.max(0, pricePerNight || 0);
  const safeNights = Math.max(1, nights || 1);
  const safeRooms = Math.max(1, roomNumber || 1);
  return safePrice * safeNights * safeRooms;
}

/** Format VND currency cleanly. */
export function formatVnd(amount: number): string {
  return `${Math.round(amount || 0).toLocaleString("vi-VN")} đ`;
}

/** Add days to a Date and return a new Date. */
export function addDays(date: Date, days: number): Date {
  const next = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  next.setDate(next.getDate() + days);
  return next;
}

export const PAYMENT_STATUS_LABELS: Record<number, string> = {
  0: "Chưa thanh toán",
  1: "Đã cọc",
  2: "Thanh toán thất bại",
  3: "Đã hủy thanh toán",
  4: "Hết hạn thanh toán",
  5: "Đang xử lý hoàn tiền",
  6: "Đã hoàn tiền",
};

export interface RefundPreview {
  isPaid: boolean;
  depositAmount: number;
  refundPercentage: 0 | 50 | 100;
  refundAmount: number;
  cancellationFee: number;
  requiresBankInfo: boolean;
}

/** Compute refund tier preview matching be-datn (72h=100%, 24h=50%, <24h=0%). */
export function computeRefundPreview(
  booking: {
    status: number;
    bookingType?: "HOURLY" | "NIGHTLY";
    startDate?: string | null;
    startTime?: string | null;
    totalAmount: number;
    depositAmount?: number | null;
    paymentStatus?: number | null;
  },
  now: Date = new Date()
): RefundPreview {
  const depositAmount =
    typeof booking.depositAmount === "number" && booking.depositAmount >= 0
      ? booking.depositAmount
      : Math.round((booking.totalAmount || 0) * 0.15);

  const isPaid =
    booking.status === 2 &&
    booking.paymentStatus !== 0 &&
    booking.paymentStatus !== null &&
    booking.paymentStatus !== 2 &&
    booking.paymentStatus !== 3 &&
    booking.paymentStatus !== 4;

  if (!isPaid) {
    return {
      isPaid: false,
      depositAmount,
      refundPercentage: 0,
      refundAmount: 0,
      cancellationFee: 0,
      requiresBankInfo: false,
    };
  }

  let checkInAt: Date | null = null;
  if (booking.bookingType === "HOURLY" && booking.startTime) {
    checkInAt = new Date(booking.startTime);
  } else if (booking.startDate) {
    const datePart = booking.startDate.slice(0, 10);
    if (/^\d{4}-\d{2}-\d{2}$/.test(datePart)) {
      checkInAt = new Date(`${datePart}T07:00:00.000Z`);
    } else {
      checkInAt = new Date(booking.startDate);
    }
  }

  if (!checkInAt || Number.isNaN(checkInAt.getTime())) {
    return {
      isPaid: true,
      depositAmount,
      refundPercentage: 0,
      refundAmount: 0,
      cancellationFee: depositAmount,
      requiresBankInfo: false,
    };
  }

  const diffHours = (checkInAt.getTime() - now.getTime()) / 3_600_000;
  const refundPercentage: 0 | 50 | 100 =
    diffHours >= 72 ? 100 : diffHours >= 24 ? 50 : 0;
  const refundAmount = Math.round((depositAmount * refundPercentage) / 100);
  const cancellationFee = depositAmount - refundAmount;

  return {
    isPaid: true,
    depositAmount,
    refundPercentage,
    refundAmount,
    cancellationFee,
    requiresBankInfo: refundPercentage > 0,
  };
}

/** Remaining hold seconds preferring server ISO holdExpiresAt over legacy expiredAt (default 10m). */
export function computeHoldRemainingSeconds(
  holdExpiresAt?: string | null,
  expiredAt?: number,
  fallbackSeconds = 600,
  nowMs = Date.now()
): number {
  if (holdExpiresAt) {
    const targetMs = Date.parse(holdExpiresAt);
    if (Number.isFinite(targetMs)) {
      return Math.max(0, Math.floor((targetMs - nowMs) / 1000));
    }
  }
  if (typeof expiredAt === "number" && Number.isFinite(expiredAt) && expiredAt > 0) {
    const targetMs = expiredAt > 1e12 ? expiredAt : expiredAt * 1000;
    return Math.max(0, Math.floor((targetMs - nowMs) / 1000));
  }
  return fallbackSeconds;
}
