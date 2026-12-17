import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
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
import { BookingStatus, UserBookingItem } from "@/shared/types";
import { bookingService } from "../services/bookingService";
import { formatDateDisplay, formatVnd } from "../utils/bookingUtils";
import { buildTicketQrPayload, ticketCache } from "../utils/ticketUtils";

type Props = NativeStackScreenProps<RootStackParamList, "BookingTicket">;

export const BookingTicketScreen: React.FC<Props> = ({ route, navigation }) => {
  const { bookingCode, booking: initialBooking } = route.params;

  const [booking, setBooking] = useState<UserBookingItem | null>(
    initialBooking ?? null
  );
  const [isLoading, setIsLoading] = useState(!initialBooking);
  const [isOfflineCache, setIsOfflineCache] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    let mounted = true;

    const resolveBooking = async () => {
      if (initialBooking) {
        await ticketCache.save(initialBooking);
        return;
      }

      setIsLoading(true);
      try {
        const res = await bookingService.getMyBookings({
          search: bookingCode,
          limit: 1,
        });
        const matched =
          res.data.find((b) => b.bookingCode === bookingCode) ?? res.data[0];

        if (mounted && matched) {
          setBooking(matched);
          setIsOfflineCache(false);
          await ticketCache.save(matched);
          return;
        }
      } catch {
        // Mất mạng -> fallback sang cache offline
      }

      const cached = await ticketCache.get(bookingCode);
      if (mounted) {
        if (cached) {
          setBooking(cached);
          setIsOfflineCache(true);
        }
      }
      if (mounted) {
        setIsLoading(false);
      }
    };

    resolveBooking().finally(() => {
      if (mounted) setIsLoading(false);
    });

    return () => {
      mounted = false;
    };
  }, [bookingCode, initialBooking]);

  const handleCopyCode = async () => {
    await Clipboard.setStringAsync(bookingCode);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  if (isLoading) {
    return (
      <View style={styles.centerBox}>
        <ActivityIndicator size="large" color={theme.colors.primary} />
        <Text style={styles.loadingText}>Đang tải vé điện tử...</Text>
      </View>
    );
  }

  if (!booking) {
    return (
      <View style={styles.centerBox}>
        <Ionicons
          name="ticket-outline"
          size={56}
          color={theme.colors.mutedForeground}
        />
        <Text style={styles.emptyTitle}>Không tìm thấy vé #{bookingCode}</Text>
        <Text style={styles.emptySub}>
          Vui lòng kiểm tra kết nối mạng và mở lại từ Lịch sử đặt phòng.
        </Text>
        <TouchableOpacity
          style={styles.backBtn}
          onPress={() => navigation.goBack()}
        >
          <Text style={styles.backBtnText}>Quay lại</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const isConfirmed = booking.status === BookingStatus.CONFIRMED;
  const qrValue = buildTicketQrPayload(booking);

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
                backgroundColor: isConfirmed
                  ? `${theme.colors.success}20`
                  : `${theme.colors.warning}20`,
              },
            ]}
          >
            <Text
              style={[
                styles.statusText,
                {
                  color: isConfirmed
                    ? theme.colors.success
                    : theme.colors.warning,
                },
              ]}
            >
              {isConfirmed ? "Đã xác nhận" : "Chưa xác nhận"}
            </Text>
          </View>
        </View>

        <Text style={styles.locationName}>{booking.location.name}</Text>
        {booking.location.address ? (
          <Text style={styles.locationAddress}>{booking.location.address}</Text>
        ) : null}

        {/* Divider dashed */}
        <View style={styles.divider} />

        {/* QR Code */}
        <View style={styles.qrSection}>
          <View style={styles.qrBox}>
            <QRCode value={qrValue} size={210} />
          </View>
          <Text style={styles.qrHint}>
            Xuất trình mã QR này cho chủ nhà / lễ tân khi làm thủ tục nhận phòng
          </Text>

          <TouchableOpacity style={styles.codePill} onPress={handleCopyCode}>
            <Text style={styles.codeText}>#{booking.bookingCode}</Text>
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
          <InfoRow
            label="Nhận phòng"
            value={`14:00 • ${formatDateDisplay(booking.startDate)}`}
          />
          <InfoRow
            label="Trả phòng"
            value={`12:00 • ${formatDateDisplay(booking.endDate)}`}
          />
          <InfoRow label="Số phòng" value={`${booking.roomNumber} phòng`} />
          <InfoRow
            label="Tổng thanh toán"
            value={formatVnd(booking.totalAmount)}
            highlight
          />
        </View>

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
    ...theme.typography.body,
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
    padding: theme.spacing.md,
    backgroundColor: "#FFFFFF",
    borderRadius: theme.radius.lg,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  qrHint: {
    ...theme.typography.caption,
    color: theme.colors.mutedForeground,
    textAlign: "center",
    paddingHorizontal: theme.spacing.md,
  },
  codePill: {
    flexDirection: "row",
    alignItems: "center",
    gap: theme.spacing.xs,
    backgroundColor: theme.colors.secondary,
    paddingHorizontal: theme.spacing.lg,
    paddingVertical: theme.spacing.sm,
    borderRadius: theme.radius.full,
  },
  codeText: {
    ...theme.typography.bodyLarge,
    color: theme.colors.foreground,
    fontWeight: "700",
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
    ...theme.typography.body,
    color: theme.colors.mutedForeground,
  },
  infoValue: {
    ...theme.typography.body,
    color: theme.colors.foreground,
    fontWeight: "600",
  },
  infoHighlight: {
    color: theme.colors.primary,
    fontWeight: "700",
  },
  offlineBadge: {
    marginTop: theme.spacing.lg,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: theme.spacing.xs,
    backgroundColor: theme.colors.background,
    paddingVertical: theme.spacing.sm,
    paddingHorizontal: theme.spacing.md,
    borderRadius: theme.radius.md,
  },
  offlineText: {
    ...theme.typography.caption,
    color: theme.colors.mutedForeground,
  },
});
