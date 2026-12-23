import React from "react";
import { Linking, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { theme } from "@/app/theme";
import { BookingStatus, NoShowState, UserBookingItem } from "@/shared/types";
import { formatVnDateTime } from "@/shared/utils/vnTime";
import { formatVnd } from "../utils/bookingUtils";
import { getRefundStatusLabel, zaloLink } from "../utils/refundUtils";

const NO_SHOW_LABELS: Record<NoShowState, string> = {
  WAITING_GUEST: "Đang chờ bạn phản hồi",
  DISPUTED: "Đang chờ quản trị viên xem xét",
  CLOSED: "Đã chốt là khách không đến",
};

interface BookingOutcomeNoticeProps {
  booking: UserBookingItem;
  onUpdateAccount: () => void;
  onClaimArrival: () => void;
}

/** What happened to a booking after a cancellation or a no-show, and what the guest can still do. */
export const BookingOutcomeNotice: React.FC<BookingOutcomeNoticeProps> = ({
  booking,
  onUpdateAccount,
  onClaimArrival,
}) => {
  const { refundStatus, supportZalo } = booking;
  const isNoShow = booking.status === BookingStatus.NO_SHOW;
  if (!refundStatus && !booking.cancelledByAdmin && !isNoShow) return null;
  const noShowState = booking.noShowState ?? "CLOSED";
  const deadline =
    noShowState === "WAITING_GUEST" ? formatVnDateTime(booking.guestDeadline) : null;
  const link = supportZalo ? zaloLink(supportZalo) : null;

  return (
    <View style={styles.box}>
      {isNoShow ? (
        <>
          <Text style={[styles.text, styles.bold]}>
            {NO_SHOW_LABELS[noShowState] ?? NO_SHOW_LABELS.CLOSED}
          </Text>
          {deadline ? (
            <Text style={styles.text}>{`Hạn phản hồi: ${deadline}`}</Text>
          ) : null}
          {booking.canClaimArrival ? (
            <NoticeButton label="Tôi đã đến" onPress={onClaimArrival} />
          ) : null}
        </>
      ) : null}
      {booking.cancelledByAdmin ? (
        <Text style={styles.text}>
          {`Quản trị viên đã hủy đơn${booking.cancelReason ? `: ${booking.cancelReason}` : ""}`}
        </Text>
      ) : null}
      {refundStatus ? (
        <Text style={[styles.text, styles.bold]}>
          {`${getRefundStatusLabel(refundStatus)} (${formatVnd(booking.refundAmount ?? 0)})`}
        </Text>
      ) : null}
      {refundStatus === "NEEDS_BANK_INFO" ? (
        <>
          {booking.refundBankUpdateReason ? (
            <Text style={styles.text}>
              {`Lý do cần cập nhật: ${booking.refundBankUpdateReason}`}
            </Text>
          ) : null}
          <NoticeButton label="Cập nhật tài khoản nhận tiền" onPress={onUpdateAccount} />
        </>
      ) : null}
      {refundStatus === "REJECTED" && booking.refundRejectReason ? (
        <Text style={styles.text}>{`Lý do từ chối: ${booking.refundRejectReason}`}</Text>
      ) : null}
      {supportZalo ? (
        <TouchableOpacity
          style={styles.link}
          disabled={!link}
          onPress={() => link && void Linking.openURL(link).catch(() => undefined)}
          accessibilityRole={link ? "link" : "text"}
          accessibilityLabel={`Zalo hỗ trợ: ${supportZalo}`}
        >
          <Text style={[styles.text, link ? styles.linkText : null]}>
            {`Zalo hỗ trợ: ${supportZalo}`}
          </Text>
        </TouchableOpacity>
      ) : null}
    </View>
  );
};

const NoticeButton: React.FC<{ label: string; onPress: () => void }> = ({
  label,
  onPress,
}) => (
  <TouchableOpacity style={styles.button} onPress={onPress} accessibilityRole="button">
    <Text style={styles.buttonText}>{label}</Text>
  </TouchableOpacity>
);

const styles = StyleSheet.create({
  box: {
    marginTop: theme.spacing.md,
    padding: theme.spacing.md,
    gap: theme.spacing.xs,
    borderRadius: theme.radius.md,
    backgroundColor: theme.colors.secondary,
  },
  text: { ...theme.typography.body, color: theme.colors.foreground },
  bold: { fontWeight: "700", fontVariant: ["tabular-nums"] },
  link: { minHeight: 44, justifyContent: "center" },
  linkText: { textDecorationLine: "underline" },
  button: {
    minHeight: 44,
    marginTop: theme.spacing.xs,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: theme.radius.sm,
    backgroundColor: theme.colors.primary,
  },
  buttonText: {
    ...theme.typography.body,
    color: theme.colors.surface,
    fontWeight: "700",
  },
});
