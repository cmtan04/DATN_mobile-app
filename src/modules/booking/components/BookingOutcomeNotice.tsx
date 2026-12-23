import React from "react";
import { Linking, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { theme } from "@/app/theme";
import { UserBookingItem } from "@/shared/types";
import { formatVnd } from "../utils/bookingUtils";
import { getRefundStatusLabel, zaloLink } from "../utils/refundUtils";

interface BookingOutcomeNoticeProps {
  booking: UserBookingItem;
  onUpdateAccount: () => void;
}

/** What happened to a booking after it was cancelled, and what the guest can still do. */
export const BookingOutcomeNotice: React.FC<BookingOutcomeNoticeProps> = ({
  booking,
  onUpdateAccount,
}) => {
  const { refundStatus, supportZalo } = booking;
  if (!refundStatus && !booking.cancelledByAdmin) return null;
  const link = supportZalo ? zaloLink(supportZalo) : null;

  return (
    <View style={styles.box}>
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
          <NoticeButton label="Cập nhật tài khoản" onPress={onUpdateAccount} />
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
