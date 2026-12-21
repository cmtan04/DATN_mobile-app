import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { NativeStackScreenProps } from "@react-navigation/native-stack";
import { Ionicons } from "@expo/vector-icons";
import * as Clipboard from "expo-clipboard";
import QRCode from "react-native-qrcode-svg";
import { RootStackParamList } from "@/app/navigation/types";
import { theme } from "@/app/theme";
import { formatVnd } from "@/modules/booking/utils/bookingUtils";
import { computeRemainingSeconds } from "@/modules/booking/utils/ticketUtils";
import { usePaymentStream } from "../hooks/usePaymentStream";
import { paymentService } from "../services/paymentService";
import { isMockModeEnabled } from "@/shared/services/mock";

type Props = NativeStackScreenProps<RootStackParamList, "PaymentQRCode">;

const PAYMENT_TIMEOUT_SECONDS = 15 * 60;

export const PaymentQRCodeScreen: React.FC<Props> = ({ route, navigation }) => {
  const {
    qrCode,
    orderCode,
    bookingCode,
    amount,
    accountName,
    accountNumber,
    bankName,
    description,
    expiredAt,
  } = route.params;

  const [secondsLeft, setSecondsLeft] = useState(() =>
    computeRemainingSeconds(expiredAt, PAYMENT_TIMEOUT_SECONDS)
  );
  const [isCancelling, setIsCancelling] = useState(false);
  const [copiedField, setCopiedField] = useState<string | null>(null);

  usePaymentStream({
    paymentId: orderCode,
    enabled: secondsLeft > 0,
    onSuccess: () => {
      navigation.replace("PaymentResult", {
        status: "success",
        bookingCode,
        orderCode,
        message: "Thanh toán thành công! Đơn đặt phòng của bạn đã được xác nhận.",
      });
    },
  });

  useEffect(() => {
    const timer = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          navigation.replace("PaymentResult", {
            status: "expired",
            bookingCode,
            orderCode,
            message: "Phiên thanh toán đã hết hạn (15 phút).",
          });
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [bookingCode, orderCode, navigation]);

  const handleCopy = async (label: string, value: string) => {
    await Clipboard.setStringAsync(value);
    setCopiedField(label);
    setTimeout(() => setCopiedField(null), 1800);
  };

  const handleCancelBooking = () => {
    Alert.alert(
      "Hủy thanh toán",
      "Bạn có chắc chắn muốn hủy đơn đặt phòng này?",
      [
        { text: "Tiếp tục thanh toán", style: "cancel" },
        {
          text: "Hủy đơn",
          style: "destructive",
          onPress: async () => {
            setIsCancelling(true);
            try {
              await paymentService.cancelBooking({
                bookingCode,
                reason: "Người dùng hủy trong lúc thanh toán",
              });
              navigation.replace("PaymentResult", {
                status: "cancelled",
                bookingCode,
                orderCode,
                message: "Đơn đặt phòng đã được hủy.",
              });
            } catch {
              Alert.alert("Lỗi", "Không thể hủy đơn lúc này. Vui lòng thử lại.");
            } finally {
              setIsCancelling(false);
            }
          },
        },
      ]
    );
  };

  const mins = String(Math.floor(secondsLeft / 60)).padStart(2, "0");
  const secs = String(secondsLeft % 60).padStart(2, "0");
  const transferContent = description || bookingCode;

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      {/* Countdown */}
      <View style={styles.timerCard}>
        <Ionicons name="time-outline" size={20} color={theme.colors.primary} />
        <Text style={styles.timerText}>
          Thời gian giữ chỗ còn lại:{" "}
          <Text
            style={[
              styles.timerValue,
              secondsLeft < 120 && { color: theme.colors.danger },
            ]}
          >
            {mins}:{secs}
          </Text>
        </Text>
      </View>

      {/* QR Code */}
      <View style={styles.qrCard}>
        <Text style={styles.qrTitle}>Quét mã VietQR để thanh toán</Text>
        <View style={styles.qrBox}>
          {qrCode ? (
            <QRCode value={qrCode} size={210} />
          ) : (
            <Text style={styles.qrFallback}>Không có dữ liệu mã QR</Text>
          )}
        </View>
        <View style={styles.listeningRow}>
          <ActivityIndicator size="small" color={theme.colors.primary} />
          <Text style={styles.listeningText}>
            Đang tự động nhận diện giao dịch...
          </Text>
        </View>
      </View>

      {/* Bank Transfer Info */}
      <View style={styles.infoCard}>
        <Text style={styles.infoTitle}>Thông tin chuyển khoản</Text>

        <InfoRow label="Ngân hàng" value={bankName || "VietQR"} />
        <InfoRow label="Chủ tài khoản" value={accountName} />
        <InfoRow
          label="Số tài khoản"
          value={accountNumber}
          copied={copiedField === "stk"}
          onCopy={() => handleCopy("stk", accountNumber)}
        />
        <InfoRow
          label="Số tiền"
          value={formatVnd(amount)}
          highlight
          copied={copiedField === "amount"}
          onCopy={() => handleCopy("amount", String(amount))}
        />
        <InfoRow
          label="Nội dung CK"
          value={transferContent}
          copied={copiedField === "desc"}
          onCopy={() => handleCopy("desc", transferContent)}
        />
      </View>

      {isMockModeEnabled() && (
        <TouchableOpacity
          style={{
            backgroundColor: theme.colors.success,
            paddingVertical: 14,
            borderRadius: theme.radius.md,
            alignItems: "center",
          }}
          onPress={() =>
            navigation.replace("PaymentResult", {
              status: "success",
              bookingCode,
              orderCode,
              message: "Thanh toán giả lập (Mock Mode) thành công!",
            })
          }
        >
          <Text style={{ color: "#FFFFFF", fontWeight: "700", fontSize: 15 }}>
            Giả lập thanh toán thành công (Mock)
          </Text>
        </TouchableOpacity>
      )}

      <TouchableOpacity
        style={styles.cancelBtn}
        disabled={isCancelling}
        onPress={handleCancelBooking}
      >
        {isCancelling ? (
          <ActivityIndicator color={theme.colors.danger} />
        ) : (
          <Text style={styles.cancelBtnText}>Hủy đặt phòng</Text>
        )}
      </TouchableOpacity>
    </ScrollView>
  );
};

interface InfoRowProps {
  label: string;
  value: string;
  highlight?: boolean;
  copied?: boolean;
  onCopy?: () => void;
}

const InfoRow: React.FC<InfoRowProps> = ({
  label,
  value,
  highlight,
  copied,
  onCopy,
}) => (
  <View style={styles.row}>
    <Text style={styles.rowLabel}>{label}</Text>
    <View style={styles.rowRight}>
      <Text
        style={[
          styles.rowValue,
          highlight && { color: theme.colors.primary, fontWeight: "700" },
        ]}
        numberOfLines={1}
      >
        {value}
      </Text>
      {onCopy && (
        <TouchableOpacity onPress={onCopy} style={styles.copyBtn}>
          <Ionicons
            name={copied ? "checkmark" : "copy-outline"}
            size={16}
            color={copied ? theme.colors.success : theme.colors.primary}
          />
        </TouchableOpacity>
      )}
    </View>
  </View>
);

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },
  content: {
    padding: theme.spacing.lg,
    gap: theme.spacing.md,
    paddingBottom: theme.spacing.xxxl,
  },
  timerCard: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: theme.spacing.sm,
    backgroundColor: theme.colors.secondary,
    padding: theme.spacing.md,
    borderRadius: theme.radius.md,
  },
  timerText: {
    ...theme.typography.body,
    color: theme.colors.foreground,
  },
  timerValue: {
    ...theme.typography.h3,
    color: theme.colors.primary,
  },
  qrCard: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radius.lg,
    padding: theme.spacing.xl,
    alignItems: "center",
    ...theme.shadows.card,
  },
  qrTitle: {
    ...theme.typography.h3,
    color: theme.colors.foreground,
    marginBottom: theme.spacing.lg,
  },
  qrBox: {
    padding: theme.spacing.md,
    backgroundColor: "#ffffff",
    borderRadius: theme.radius.md,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  qrFallback: {
    ...theme.typography.body,
    color: theme.colors.mutedForeground,
    padding: theme.spacing.xl,
  },
  listeningRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: theme.spacing.sm,
    marginTop: theme.spacing.lg,
  },
  listeningText: {
    ...theme.typography.caption,
    color: theme.colors.primary,
    fontWeight: "600",
  },
  infoCard: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radius.lg,
    padding: theme.spacing.lg,
    ...theme.shadows.card,
  },
  infoTitle: {
    ...theme.typography.h3,
    color: theme.colors.foreground,
    marginBottom: theme.spacing.md,
  },
  row: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: theme.spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
  },
  rowLabel: {
    ...theme.typography.body,
    color: theme.colors.mutedForeground,
  },
  rowRight: {
    flexDirection: "row",
    alignItems: "center",
    gap: theme.spacing.sm,
    maxWidth: "62%",
  },
  rowValue: {
    ...theme.typography.body,
    color: theme.colors.foreground,
    fontWeight: "600",
  },
  copyBtn: {
    padding: 4,
  },
  cancelBtn: {
    marginTop: theme.spacing.sm,
    paddingVertical: 14,
    borderRadius: theme.radius.md,
    borderWidth: 1,
    borderColor: theme.colors.danger,
    alignItems: "center",
    backgroundColor: theme.colors.surface,
  },
  cancelBtnText: {
    ...theme.typography.bodyLarge,
    color: theme.colors.danger,
    fontWeight: "600",
  },
});
