import { NotificationItem, NotificationListResponse } from "@/shared/types";

const NOTIFICATION_TYPE_LABELS: Record<string, string> = {
  BOOKING_CREATED: "Đặt phòng mới",
  PAYMENT_SUCCEEDED: "Thanh toán thành công",
  HOLD_EXPIRED: "Hết hạn giữ chỗ",
  BOOKING_CANCELLED: "Hủy đặt phòng",
  REFUND_REQUESTED: "Yêu cầu hoàn tiền",
  REVIEW_REPLIED: "Phản hồi đánh giá",
  OWNER_APPLICATION_SUBMITTED: "Hồ sơ chủ cơ sở",
  OWNER_APPLICATION_DECIDED: "Kết quả chủ cơ sở",
  BOOKING_CHECKED_IN: "Đã nhận phòng",
  BOOKING_COMPLETED: "Hoàn tất chuyến đi",
  REFUND_DECIDED: "Kết quả hoàn tiền",
  REFUND_BANK_INFO_REQUIRED: "Cần tài khoản nhận tiền",
  BOOKING_NO_SHOW: "Khách không đến",
  NO_SHOW_DECIDED: "Kết luận khách không đến",
  QUESTION_ANSWERED: "Câu hỏi được trả lời",
  QUESTION_CREATED: "Câu hỏi mới",
  REVIEW_CREATED: "Đánh giá mới",
  OWNER_PAYOUT: "Tiền chuyển cho chủ cơ sở",
  BANK_ACCOUNT_CHANGED: "Tài khoản ngân hàng",
};

/** Maps a backend notification event type to a concise Vietnamese badge label. */
export const getNotificationTypeLabel = (type?: string | null): string => {
  if (typeof type !== "string") return "Chung";
  const normalized = type.trim();
  return NOTIFICATION_TYPE_LABELS[normalized] ?? "Chung";
};

/** Formats an unread count for the Home bell badge, returning null when hidden. */
export const formatUnreadBadgeCount = (unreadCount?: number | null): string | null => {
  if (typeof unreadCount !== "number" || !Number.isFinite(unreadCount) || unreadCount <= 0) {
    return null;
  }
  const count = Math.floor(unreadCount);
  if (count <= 0) return null;
  return count > 99 ? "99+" : String(count);
};

/** Normalizes either `{ items, unreadCount }` or a legacy array payload into `NotificationListResponse`. */
export const normalizeNotificationListResponse = (
  payload: unknown
): NotificationListResponse => {
  if (Array.isArray(payload)) {
    const items = payload as NotificationItem[];
    return {
      items,
      unreadCount: items.filter((item) => !item.isRead).length,
    };
  }

  if (payload && typeof payload === "object") {
    const record = payload as { items?: unknown; unreadCount?: unknown };
    const items = Array.isArray(record.items) ? (record.items as NotificationItem[]) : [];
    const unreadCount =
      typeof record.unreadCount === "number" && Number.isFinite(record.unreadCount)
        ? Math.max(0, Math.floor(record.unreadCount))
        : items.filter((item) => !item.isRead).length;
    return { items, unreadCount };
  }

  return { items: [], unreadCount: 0 };
};
