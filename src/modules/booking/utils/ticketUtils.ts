import * as SecureStore from "expo-secure-store";
import { UserBookingItem } from "@/shared/types";

const TICKET_CACHE_PREFIX = "ticket_cache_";
const TICKET_INDEX_KEY = "ticket_cache_index";
const MAX_CACHED_TICKETS = 20;

export interface CheckInQrPayload {
  type: "HOMESTAY_CHECKIN";
  bookingCode: string;
  locationId: number;
  locationName: string;
  startDate: string;
  endDate: string;
  roomNumber: number;
}

/** Tạo chuỗi JSON chuẩn cho mã QR vé điện tử check-in */
export const buildTicketQrPayload = (booking: UserBookingItem): string => {
  const payload: CheckInQrPayload = {
    type: "HOMESTAY_CHECKIN",
    bookingCode: booking.bookingCode,
    locationId: booking.location.id,
    locationName: booking.location.name,
    startDate: booking.startDate,
    endDate: booking.endDate,
    roomNumber: booking.roomNumber,
  };
  return JSON.stringify(payload);
};

/** Tính số giây còn lại từ timestamp expiredAt (hỗ trợ cả giây và mili-giây) */
export const computeRemainingSeconds = (
  expiredAt?: number,
  fallbackSeconds = 15 * 60,
  nowMs = Date.now()
): number => {
  if (!expiredAt || !Number.isFinite(expiredAt) || expiredAt <= 0) {
    return fallbackSeconds;
  }
  const expiredMs = expiredAt < 1e12 ? expiredAt * 1000 : expiredAt;
  return Math.max(0, Math.floor((expiredMs - nowMs) / 1000));
};

export const ticketCache = {
  async save(booking: UserBookingItem): Promise<void> {
    try {
      const key = `${TICKET_CACHE_PREFIX}${booking.bookingCode}`;
      await SecureStore.setItemAsync(key, JSON.stringify(booking));

      const rawIndex = await SecureStore.getItemAsync(TICKET_INDEX_KEY);
      const index: string[] = rawIndex ? JSON.parse(rawIndex) : [];
      const nextIndex = [
        booking.bookingCode,
        ...index.filter((c) => c !== booking.bookingCode),
      ];

      // Giới hạn số lượng vé lưu offline để tránh vượt ngưỡng SecureStore
      const evicted = nextIndex.slice(MAX_CACHED_TICKETS);
      const kept = nextIndex.slice(0, MAX_CACHED_TICKETS);
      await Promise.all([
        SecureStore.setItemAsync(TICKET_INDEX_KEY, JSON.stringify(kept)),
        ...evicted.map((code) =>
          SecureStore.deleteItemAsync(`${TICKET_CACHE_PREFIX}${code}`)
        ),
      ]);
    } catch {
      // Bỏ qua lỗi cache để không ảnh hưởng luồng hiển thị vé
    }
  },

  async get(bookingCode: string): Promise<UserBookingItem | null> {
    try {
      const raw = await SecureStore.getItemAsync(
        `${TICKET_CACHE_PREFIX}${bookingCode}`
      );
      return raw ? (JSON.parse(raw) as UserBookingItem) : null;
    } catch {
      return null;
    }
  },
};
