import { describe, it, expect } from "@jest/globals";
import {
  formatUnreadBadgeCount,
  getNotificationTypeLabel,
  normalizeNotificationListResponse,
} from "./notificationUtils";
import { NotificationItem } from "@/shared/types";

const makeItem = (overrides: Partial<NotificationItem> = {}): NotificationItem => ({
  id: 1,
  userId: 10,
  type: "PAYMENT_SUCCEEDED",
  title: "Thanh toán",
  message: "Đơn đã xác nhận",
  isRead: false,
  createdAt: "2026-12-18T03:00:00.000Z",
  updatedAt: "2026-12-18T03:00:00.000Z",
  ...overrides,
});

describe("notificationUtils", () => {
  describe("getNotificationTypeLabel", () => {
    it.each([
      ["BOOKING_CREATED", "Đặt phòng mới"],
      ["PAYMENT_SUCCEEDED", "Thanh toán thành công"],
      ["HOLD_EXPIRED", "Hết hạn giữ chỗ"],
      ["BOOKING_CANCELLED", "Hủy đặt phòng"],
      ["REFUND_REQUESTED", "Yêu cầu hoàn tiền"],
      ["REVIEW_REPLIED", "Phản hồi đánh giá"],
      ["OWNER_APPLICATION_SUBMITTED", "Hồ sơ chủ cơ sở"],
      ["OWNER_APPLICATION_DECIDED", "Kết quả chủ cơ sở"],
      ["GENERAL", "Chung"],
      ["BOOKING_CHECKED_IN", "Đã nhận phòng"],
      ["BOOKING_COMPLETED", "Hoàn tất chuyến đi"],
      ["REFUND_DECIDED", "Kết quả hoàn tiền"],
      ["REFUND_BANK_INFO_REQUIRED", "Cần tài khoản nhận tiền"],
      ["BOOKING_NO_SHOW", "Khách không đến"],
      ["NO_SHOW_DECIDED", "Kết luận khách không đến"],
      ["QUESTION_ANSWERED", "Câu hỏi được trả lời"],
      ["QUESTION_CREATED", "Câu hỏi mới"],
      ["REVIEW_CREATED", "Đánh giá mới"],
      ["OWNER_PAYOUT", "Tiền chuyển cho chủ cơ sở"],
      ["BANK_ACCOUNT_CHANGED", "Tài khoản ngân hàng"],
    ])("maps %s to %s", (type, expected) => {
      expect(getNotificationTypeLabel(type)).toBe(expected);
    });

    it("falls back to Chung for unknown, empty, or missing types", () => {
      expect(getNotificationTypeLabel("LEGACY_UNKNOWN")).toBe("Chung");
      expect(getNotificationTypeLabel("")).toBe("Chung");
      expect(getNotificationTypeLabel(undefined)).toBe("Chung");
      expect(getNotificationTypeLabel(null)).toBe("Chung");
    });
  });

  describe("formatUnreadBadgeCount", () => {
    it("returns null for non-positive or invalid values", () => {
      expect(formatUnreadBadgeCount(0)).toBeNull();
      expect(formatUnreadBadgeCount(-2)).toBeNull();
      expect(formatUnreadBadgeCount(undefined)).toBeNull();
      expect(formatUnreadBadgeCount(Number.NaN)).toBeNull();
    });

    it("formats counts up to 99 and caps above 99 at 99+", () => {
      expect(formatUnreadBadgeCount(1)).toBe("1");
      expect(formatUnreadBadgeCount(99)).toBe("99");
      expect(formatUnreadBadgeCount(100)).toBe("99+");
      expect(formatUnreadBadgeCount(250)).toBe("99+");
    });
  });

  describe("normalizeNotificationListResponse", () => {
    it("preserves { items, unreadCount } payload", () => {
      const items = [makeItem({ id: 2, isRead: false }), makeItem({ id: 1, isRead: true })];
      expect(normalizeNotificationListResponse({ items, unreadCount: 5 })).toEqual({
        items,
        unreadCount: 5,
      });
    });

    it("normalizes legacy array payload and computes unreadCount", () => {
      const items = [makeItem({ id: 2, isRead: false }), makeItem({ id: 1, isRead: true })];
      expect(normalizeNotificationListResponse(items)).toEqual({
        items,
        unreadCount: 1,
      });
    });

    it("returns empty response for nullish or malformed payloads", () => {
      expect(normalizeNotificationListResponse(null)).toEqual({ items: [], unreadCount: 0 });
      expect(normalizeNotificationListResponse("bad")).toEqual({ items: [], unreadCount: 0 });
    });
  });
});
