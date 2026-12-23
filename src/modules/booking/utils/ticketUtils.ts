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

/** Check-out: the end hour when there is one, else 12:00 in Vietnam. NaN when unreadable. */
const ticketStayEnd = (ticket: BookingTicketResponse): number =>
  Date.parse(
    ticket.endTime ?? `${(ticket.endDate ?? "").slice(0, 10)}T05:00:00.000Z`
  );

export type HostContact =
  | { kind: "phone"; phone: string }
  | { kind: "opensAt"; opensAt: string }
  | { kind: "hidden" | "ended" | "needsNetwork" | "missing" };

/**
 * What to show about the host. Online, a number sent by the server is always shown;
 * a saved ticket must stop showing it at check-out, even while the guest stays checked in.
 */
export const hostContactOf = (
  ticket: BookingTicketResponse,
  isOffline: boolean,
  now = Date.now()
): HostContact => {
  const { contactOpensAt } = ticket;
  const phone = ticket.owner?.phoneNumber;
  if (!contactOpensAt) return { kind: "hidden" };
  if (phone && !isOffline) return { kind: "phone", phone };
  if (now < Date.parse(contactOpensAt)) {
    return { kind: "opensAt", opensAt: contactOpensAt };
  }
  if (
    !(now < ticketStayEnd(ticket)) &&
    (isOffline || ticket.status === BookingStatus.CONFIRMED)
  ) {
    return { kind: "ended" };
  }
  if (phone) return { kind: "phone", phone };
  return { kind: isOffline ? "needsNetwork" : "missing" };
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

const readIndex = async (): Promise<string[]> => {
  const raw = await SecureStore.getItemAsync(TICKET_INDEX_KEY);
  return raw ? JSON.parse(raw) : [];
};

/** Index changes read, then write, so they run one at a time. */
let lastChange: Promise<void> = Promise.resolve();
const inOrder = (change: () => Promise<void>): Promise<void> =>
  // Bỏ qua lỗi cache để không ảnh hưởng luồng hiển thị vé
  (lastChange = lastChange.then(change).catch(() => undefined));

export const ticketCache = {
  async savedCodes(): Promise<string[]> {
    return readIndex().catch(() => []);
  },

  async save(ticket: BookingTicketResponse): Promise<void> {
    if (!isEligibleSignedTicket(ticket)) return;
    return inOrder(async () => {
      const key = `${TICKET_CACHE_PREFIX}${ticket.bookingCode}`;
      await SecureStore.setItemAsync(key, JSON.stringify(ticket));

      const nextIndex = [
        ticket.bookingCode,
        ...(await readIndex()).filter((c) => c !== ticket.bookingCode),
      ];
      const evicted = nextIndex.slice(MAX_CACHED_TICKETS);
      const kept = nextIndex.slice(0, MAX_CACHED_TICKETS);
      await Promise.all([
        SecureStore.setItemAsync(TICKET_INDEX_KEY, JSON.stringify(kept)),
        ...evicted.map((code) =>
          SecureStore.deleteItemAsync(`${TICKET_CACHE_PREFIX}${code}`)
        ),
      ]);
    });
  },

  async remove(...bookingCodes: string[]): Promise<void> {
    return inOrder(async () => {
      await Promise.all(
        bookingCodes.map((code) =>
          SecureStore.deleteItemAsync(`${TICKET_CACHE_PREFIX}${code}`)
        )
      );
      const kept = (await readIndex()).filter((c) => !bookingCodes.includes(c));
      await SecureStore.setItemAsync(TICKET_INDEX_KEY, JSON.stringify(kept));
    });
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
