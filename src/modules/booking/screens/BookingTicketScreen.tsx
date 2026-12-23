import React, { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  AppState,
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
import { BookingStatus, BookingTicketResponse } from "@/shared/types";
import { extractApiErrorMessage } from "@/shared/utils/apiError";
import { secureStorage } from "@/shared/services/secureStore";
import { formatVnDateTime } from "@/shared/utils/vnTime";
import { TicketHostContact } from "../components/TicketHostContact";
import { bookingService } from "../services/bookingService";
import { formatDateDisplay, formatVnd } from "../utils/bookingUtils";
import { isEligibleSignedTicket, ticketCache } from "../utils/ticketUtils";

type Props = NativeStackScreenProps<RootStackParamList, "BookingTicket">;

export const BookingTicketScreen: React.FC<Props> = ({ route, navigation }) => {
  const { bookingCode } = route.params;

  const [ticket, setTicket] = useState<BookingTicketResponse | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isOfflineCache, setIsOfflineCache] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [attempt, setAttempt] = useState(0);

  const handleRetry = useCallback(() => {
    setAttempt((prev) => prev + 1);
  }, []);

  // The booking may have ended or been cancelled while the app was in the background.
  useEffect(() => {
    const subscription = AppState.addEventListener("change", (state) => {
      if (state === "active") handleRetry();
    });
    return () => subscription.remove();
  }, [handleRetry]);

  useEffect(() => {
    let mounted = true;
    const session = secureStorage.getSessionMark();

    const loadTicket = async () => {
      // Keep the QR on screen while the same ticket is checked again.
      setIsLoading(ticket?.bookingCode !== bookingCode);
      setErrorMsg(null);
      try {
        const fetched = await bookingService.getBookingTicket(bookingCode);
        if (!mounted) return;
        if (!isEligibleSignedTicket(fetched)) {
          void ticketCache.remove(bookingCode);
          setTicket(null);
          setErrorMsg("Đơn đặt phòng chưa đủ điều kiện xuất vé điện tử QR.");
          return;
        }
        setTicket(fetched);
        setIsOfflineCache(false);
        await ticketCache.save(fetched);
        if (secureStorage.getSessionMark() !== session) {
          await ticketCache.remove(bookingCode);
        }
        return;
      } catch (err) {
        const status = (err as { response?: { status?: number } })?.response?.status;
        if (status === 400 || status === 403 || status === 404) {
          void ticketCache.remove(bookingCode);
          if (mounted) {
            setTicket(null);
            setIsOfflineCache(false);
            setErrorMsg(
              extractApiErrorMessage(
                err,
                "Đơn đặt phòng không đủ điều kiện hiển thị vé QR."
              )
            );
          }
          return;
        }
        // Lỗi mạng -> fallback sang cache SecureStore nếu có vé ký số hợp lệ
        const cached = await ticketCache.get(bookingCode);
        if (!mounted) return;
        if (cached) {
          setTicket(cached);
          setIsOfflineCache(true);
          return;
        }
        setTicket(null);
        setErrorMsg(
          extractApiErrorMessage(
            err,
            "Không thể tải vé điện tử QR. Vui lòng kiểm tra kết nối mạng."
          )
        );
      } finally {
        if (mounted) {
          setIsLoading(false);
        }
      }
    };

    void loadTicket();

    return () => {
      mounted = false;
    };
  }, [bookingCode, attempt]);

  const handleCopyCode = async () => {
    await Clipboard.setStringAsync(ticket?.bookingCode ?? bookingCode);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  if (isLoading) {
    return (
      <View style={styles.centerBox}>
        <ActivityIndicator size="large" color={theme.colors.primary} />
        <Text style={styles.loadingText}>Đang tải vé điện tử ký số...</Text>
      </View>
    );
  }

  if (!ticket) {
    return (
      <View style={styles.centerBox}>
        <Ionicons
          name="ticket-outline"
          size={56}
          color={theme.colors.mutedForeground}
        />
        <Text style={styles.emptyTitle}>Không thể hiển thị vé #{bookingCode}</Text>
        <Text style={styles.emptySub}>
          {errorMsg ||
            "Vui lòng kiểm tra kết nối mạng và mở lại từ Lịch sử đặt phòng."}
        </Text>
        <TouchableOpacity style={styles.backBtn} onPress={handleRetry}>
          <Text style={styles.backBtnText}>Thử lại</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={styles.secondaryBtn}
          onPress={() => navigation.goBack()}
        >
          <Text style={styles.secondaryBtnText}>Quay lại</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const isCheckedIn = ticket.status === BookingStatus.CHECKED_IN;
  const isHourly = ticket.bookingType === "HOURLY";
  const checkInText = isHourly
    ? formatVnDateTime(ticket.startTime) ?? formatDateDisplay(ticket.startDate ?? "")
    : `14:00 • ${formatDateDisplay(ticket.startDate ?? "")}`;
  const checkOutText = isHourly
    ? formatVnDateTime(ticket.endTime) ?? formatDateDisplay(ticket.endDate ?? "")
    : `12:00 • ${formatDateDisplay(ticket.endDate ?? "")}`;

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.ticketCard}>
        {/* Header */}
        <View style={styles.headerRow}>
          <View style={styles.brandRow}>
            <Ionicons name="qr-code" size={20} color={theme.colors.primary} />
            <Text style={styles.brandText}>VÉ ĐIỆN TỬ CHECK-IN</Text>
          </View>
          <View
            style={[
              styles.statusBadge,
              {
                backgroundColor: isCheckedIn
                  ? `${theme.colors.primary}20`
                  : `${theme.colors.success}20`,
              },
            ]}
          >
            <Text
              style={[
                styles.statusText,
                {
                  color: isCheckedIn
                    ? theme.colors.primary
                    : theme.colors.success,
                },
              ]}
            >
              {isCheckedIn ? "Đã nhận phòng" : "Đã xác nhận"}
            </Text>
          </View>
        </View>

        <Text style={styles.locationName}>{ticket.location.name}</Text>
        {ticket.location.address ? (
          <Text style={styles.locationAddress}>{ticket.location.address}</Text>
        ) : null}

        <View style={styles.divider} />

        {/* Signed QR Code */}
        <View style={styles.qrSection}>
          <View style={styles.qrBox}>
            <QRCode value={ticket.qrTicketToken} size={210} />
          </View>
          <Text style={styles.qrHint}>
            Xuất trình mã QR này cho chủ nhà / lễ tân khi làm thủ tục nhận phòng
          </Text>

          <TouchableOpacity style={styles.codePill} onPress={handleCopyCode}>
            <Text style={styles.codeText}>#{ticket.bookingCode}</Text>
            <Ionicons
              name={copied ? "checkmark-circle" : "copy-outline"}
              size={18}
              color={copied ? theme.colors.success : theme.colors.primary}
            />
          </TouchableOpacity>
        </View>

        <View style={styles.divider} />

        {/* Details */}
        <View style={styles.infoGrid}>
          <InfoRow label="Khách đặt phòng" value={ticket.guest.fullName} />
          <InfoRow label="Nhận phòng" value={checkInText} />
          <InfoRow label="Trả phòng" value={checkOutText} />
          <InfoRow label="Số phòng" value={`${ticket.roomNumber} phòng`} />
          <InfoRow
            label="Tổng thanh toán"
            value={formatVnd(ticket.totalAmount)}
            highlight
          />
        </View>

        <TicketHostContact
          ticket={ticket}
          isOffline={isOfflineCache}
          onOpened={handleRetry}
        />

        <View style={styles.offlineBadge}>
          <Ionicons
            name="cloud-done-outline"
            size={16}
            color={theme.colors.mutedForeground}
          />
          <Text style={styles.offlineText}>
            {isOfflineCache
              ? "Đang hiển thị từ bộ nhớ ngoại tuyến (Offline)"
              : "Đã lưu bộ nhớ ngoại tuyến để xem không cần mạng"}
          </Text>
        </View>
      </View>
    </ScrollView>
  );
};

const InfoRow: React.FC<{
  label: string;
  value: string;
  highlight?: boolean;
}> = ({ label, value, highlight }) => (
  <View style={styles.infoRow}>
    <Text style={styles.infoLabel}>{label}</Text>
    <Text style={[styles.infoValue, highlight && styles.infoHighlight]}>
      {value}
    </Text>
  </View>
);

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },
  content: {
    padding: theme.spacing.lg,
    paddingBottom: theme.spacing.xxl,
  },
  centerBox: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: theme.spacing.xxl,
    backgroundColor: theme.colors.background,
    gap: theme.spacing.md,
  },
  loadingText: {
    ...theme.typography.body,
    color: theme.colors.mutedForeground,
  },
  emptyTitle: {
    ...theme.typography.h3,
    color: theme.colors.foreground,
    textAlign: "center",
  },
  emptySub: {
    ...theme.typography.body,
    color: theme.colors.mutedForeground,
    textAlign: "center",
  },
  backBtn: {
    marginTop: theme.spacing.sm,
    backgroundColor: theme.colors.primary,
    paddingHorizontal: theme.spacing.xl,
    paddingVertical: theme.spacing.md,
    borderRadius: theme.radius.md,
  },
  backBtnText: {
    ...theme.typography.body,
    color: theme.colors.surface,
    fontWeight: "700",
  },
  secondaryBtn: {
    paddingHorizontal: theme.spacing.xl,
    paddingVertical: theme.spacing.sm,
  },
  secondaryBtnText: {
    ...theme.typography.body,
    color: theme.colors.primary,
    fontWeight: "600",
  },
  ticketCard: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radius.xl,
    padding: theme.spacing.xl,
    ...theme.shadows.card,
  },
  headerRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: theme.spacing.md,
  },
  brandRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: theme.spacing.xs,
  },
  brandText: {
    ...theme.typography.caption,
    color: theme.colors.primary,
    fontWeight: "700",
    letterSpacing: 0.6,
  },
  statusBadge: {
    paddingHorizontal: theme.spacing.sm,
    paddingVertical: 4,
    borderRadius: theme.radius.full,
  },
  statusText: {
    ...theme.typography.caption,
    fontWeight: "700",
  },
  locationName: {
    ...theme.typography.h2,
    color: theme.colors.foreground,
  },
  locationAddress: {
    ...theme.typography.caption,
    color: theme.colors.mutedForeground,
    marginTop: 4,
  },
  divider: {
    height: 1,
    borderStyle: "dashed",
    borderWidth: 1,
    borderColor: theme.colors.border,
    marginVertical: theme.spacing.lg,
  },
  qrSection: {
    alignItems: "center",
    gap: theme.spacing.md,
  },
  qrBox: {
    padding: theme.spacing.lg,
    backgroundColor: "#FFFFFF",
    borderRadius: theme.radius.lg,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  qrHint: {
    ...theme.typography.caption,
    color: theme.colors.mutedForeground,
    textAlign: "center",
  },
  codePill: {
    flexDirection: "row",
    alignItems: "center",
    gap: theme.spacing.sm,
    backgroundColor: theme.colors.background,
    paddingHorizontal: theme.spacing.lg,
    paddingVertical: theme.spacing.sm,
    borderRadius: theme.radius.full,
  },
  codeText: {
    ...theme.typography.h3,
    color: theme.colors.foreground,
    letterSpacing: 0.5,
  },
  infoGrid: {
    gap: theme.spacing.sm,
  },
  infoRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  infoLabel: {
    ...theme.typography.caption,
    color: theme.colors.mutedForeground,
  },
  infoValue: {
    ...theme.typography.body,
    color: theme.colors.foreground,
    fontWeight: "600",
    maxWidth: "62%",
    textAlign: "right",
  },
  infoHighlight: {
    color: theme.colors.primary,
    fontWeight: "700",
  },
  offlineBadge: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: theme.spacing.xs,
    marginTop: theme.spacing.lg,
    paddingTop: theme.spacing.md,
    borderTopWidth: 1,
    borderTopColor: theme.colors.border,
  },
  offlineText: {
    ...theme.typography.caption,
    color: theme.colors.mutedForeground,
  },
});
