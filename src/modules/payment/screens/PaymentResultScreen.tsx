import React from "react";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { NativeStackScreenProps } from "@react-navigation/native-stack";
import { Ionicons } from "@expo/vector-icons";
import { RootStackParamList } from "@/app/navigation/types";
import { theme } from "@/app/theme";

type Props = NativeStackScreenProps<RootStackParamList, "PaymentResult">;

const STATUS_META = {
  success: {
    icon: "checkmark-circle" as const,
    color: theme.colors.success,
    title: "Thanh toán thành công!",
    defaultMessage: "Đơn đặt phòng của bạn đã được xác nhận.",
  },
  failed: {
    icon: "close-circle" as const,
    color: theme.colors.danger,
    title: "Thanh toán thất bại",
    defaultMessage: "Giao dịch không thành công. Vui lòng thử lại.",
  },
  cancelled: {
    icon: "ban" as const,
    color: theme.colors.warning,
    title: "Đã hủy đặt phòng",
    defaultMessage: "Đơn đặt phòng của bạn đã được hủy.",
  },
  expired: {
    icon: "time" as const,
    color: theme.colors.danger,
    title: "Hết hạn thanh toán",
    defaultMessage: "Phiên thanh toán đã hết thời gian giữ chỗ.",
  },
};

export const PaymentResultScreen: React.FC<Props> = ({ route, navigation }) => {
  const { status, bookingCode, orderCode, message } = route.params;
  const meta = STATUS_META[status] || STATUS_META.failed;

  return (
    <View style={styles.container}>
      <View style={styles.card}>
        <Ionicons name={meta.icon} size={76} color={meta.color} />
        <Text style={styles.title}>{meta.title}</Text>
        <Text style={styles.message}>{message || meta.defaultMessage}</Text>

        {(bookingCode || orderCode) && (
          <View style={styles.summaryBox}>
            {bookingCode && (
              <View style={styles.summaryRow}>
                <Text style={styles.summaryLabel}>Mã đặt phòng</Text>
                <Text style={styles.summaryValue}>{bookingCode}</Text>
              </View>
            )}
            {orderCode ? (
              <View style={styles.summaryRow}>
                <Text style={styles.summaryLabel}>Mã giao dịch</Text>
                <Text style={styles.summaryValue}>#{orderCode}</Text>
              </View>
            ) : null}
          </View>
        )}

        {status === "success" && bookingCode ? (
          <TouchableOpacity
            style={styles.primaryBtn}
            onPress={() =>
              navigation.navigate("BookingTicket", { bookingCode })
            }
          >
            <Text style={styles.primaryBtnText}>Xem vé QR check-in</Text>
          </TouchableOpacity>
        ) : null}

        <TouchableOpacity
          style={
            status === "success" && bookingCode
              ? styles.outlineBtn
              : styles.primaryBtn
          }
          onPress={() => navigation.replace("MyBookings")}
        >
          <Text
            style={
              status === "success" && bookingCode
                ? styles.outlineBtnText
                : styles.primaryBtnText
            }
          >
            Xem lịch sử đặt phòng
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.secondaryBtn}
          onPress={() =>
            navigation.navigate("MainTabs", { screen: "HomeTab" })
          }
        >
          <Text style={styles.secondaryBtnText}>Về trang chủ</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.background,
    justifyContent: "center",
    padding: theme.spacing.lg,
  },
  card: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radius.xl,
    padding: theme.spacing.xxl,
    alignItems: "center",
    ...theme.shadows.card,
  },
  title: {
    ...theme.typography.h2,
    color: theme.colors.foreground,
    marginTop: theme.spacing.md,
    textAlign: "center",
  },
  message: {
    ...theme.typography.body,
    color: theme.colors.mutedForeground,
    textAlign: "center",
    marginTop: theme.spacing.sm,
    marginBottom: theme.spacing.xl,
  },
  summaryBox: {
    width: "100%",
    backgroundColor: theme.colors.background,
    borderRadius: theme.radius.md,
    padding: theme.spacing.md,
    marginBottom: theme.spacing.xl,
    gap: theme.spacing.sm,
  },
  summaryRow: {
    flexDirection: "row",
    justifyContent: "space-between",
  },
  summaryLabel: {
    ...theme.typography.body,
    color: theme.colors.mutedForeground,
  },
  summaryValue: {
    ...theme.typography.body,
    color: theme.colors.foreground,
    fontWeight: "700",
  },
  primaryBtn: {
    width: "100%",
    backgroundColor: theme.colors.primary,
    paddingVertical: 14,
    borderRadius: theme.radius.md,
    alignItems: "center",
    marginBottom: theme.spacing.sm,
  },
  primaryBtnText: {
    ...theme.typography.bodyLarge,
    color: theme.colors.surface,
    fontWeight: "700",
  },
  outlineBtn: {
    width: "100%",
    paddingVertical: 14,
    borderRadius: theme.radius.md,
    alignItems: "center",
    borderWidth: 1,
    borderColor: theme.colors.primary,
    marginBottom: theme.spacing.sm,
  },
  outlineBtnText: {
    ...theme.typography.bodyLarge,
    color: theme.colors.primary,
    fontWeight: "700",
  },
  secondaryBtn: {
    width: "100%",
    paddingVertical: 14,
    borderRadius: theme.radius.md,
    alignItems: "center",
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  secondaryBtnText: {
    ...theme.typography.bodyLarge,
    color: theme.colors.foreground,
    fontWeight: "600",
  },
});
