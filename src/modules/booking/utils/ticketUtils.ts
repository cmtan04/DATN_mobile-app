import * as SecureStore from "expo-secure-store";
import { BookingStatus, BookingTicketResponse } from "@/shared/types";

const TICKET_CACHE_PREFIX = "ticket_cache_v2_";
const TICKET_INDEX_KEY = "ticket_cache_v2_index";
const MAX_CACHED_TICKETS = 20;

export const isEligibleSignedTicket = (
  ticket: BookingTicketResponse | null | undefined
): ticket is BookingTicketResponse =>
  Boolean(
    ticket &&
      typeof ticket.qrTicketToken === "string" &&
      ticket.qrTicketToken.startsWith("STH1.") &&
      (ticket.status === BookingStatus.CONFIRMED ||
        ticket.status === BookingStatus.CHECKED_IN)
  );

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
  async save(ticket: BookingTicketResponse): Promise<void> {
    if (!isEligibleSignedTicket(ticket)) {
      return;
    }
    try {
      const key = `${TICKET_CACHE_PREFIX}${ticket.bookingCode}`;
      await SecureStore.setItemAsync(key, JSON.stringify(ticket));

      const rawIndex = await SecureStore.getItemAsync(TICKET_INDEX_KEY);
      const index: string[] = rawIndex ? JSON.parse(rawIndex) : [];
      const nextIndex = [
        ticket.bookingCode,
        ...index.filter((c) => c !== ticket.bookingCode),
      ];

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

  async get(bookingCode: string): Promise<BookingTicketResponse | null> {
    try {
      const raw = await SecureStore.getItemAsync(
        `${TICKET_CACHE_PREFIX}${bookingCode}`
      );
      if (!raw) return null;
      const parsed = JSON.parse(raw) as BookingTicketResponse;
      return isEligibleSignedTicket(parsed) ? parsed : null;
    } catch {
      return null;
    }
  },
};
