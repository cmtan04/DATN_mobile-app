import React, { useMemo, useState } from "react";
import {
  ActivityIndicator,
  Image,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { NativeStackScreenProps } from "@react-navigation/native-stack";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { RootStackParamList } from "@/app/navigation/types";
import { theme } from "@/app/theme";
import { useAuthStore } from "@/shared/stores/authStore";
import { extractApiErrorMessage } from "@/shared/utils/apiError";
import { useLocationDetailQuery } from "@/modules/location/hooks/useLocationQueries";
import { paymentService } from "@/modules/payment/services/paymentService";
import { DateRangeModal } from "../components/DateRangeModal";
import {
  useAvailableRooms,
  useCreateBooking,
} from "../hooks/useBookingQueries";
import { nightlyPriceOf } from "@/shared/utils/rentalPrice";
import { resolveMediaUrl } from "@/shared/utils/media";
import {
  addDays,
  calculateNights,
  calculateTotalAmount,
  formatDateDisplay,
  formatVnd,
  toApiDateString,
} from "../utils/bookingUtils";
import { Alert } from "@/shared/components/AppDialog";

const formatClock = (iso?: string) => {
  const time = new Date(iso ?? "");
  return [time.getHours(), time.getMinutes()]
    .map((part) => String(part).padStart(2, "0"))
    .join(":");
};

type Props = NativeStackScreenProps<RootStackParamList, "LocationBooking">;

export const LocationBookingScreen: React.FC<Props> = ({ route, navigation }) => {
  const {
    locationId,
    bookingType = "NIGHTLY",
    startDate: paramStartDate,
    endDate: paramEndDate,
    startTime: paramStartTime,
    endTime: paramEndTime,
    roomCount: paramRoomCount,
  } = route.params;
  const { user, isAuthenticated } = useAuthStore();

  const [startDate, setStartDate] = useState<string>(
    () => paramStartDate || toApiDateString(addDays(new Date(), 1))
  );
  const [endDate, setEndDate] = useState<string>(
    () => paramEndDate || toApiDateString(addDays(new Date(), 2))
  );
  const [roomNumber, setRoomNumber] = useState<number>(paramRoomCount || 1);
  const [note, setNote] = useState<string>("");
  const [dateModalVisible, setDateModalVisible] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const isHourly = bookingType === "HOURLY" && Boolean(paramStartTime && paramEndTime);

  const { data: location, isLoading: isLoadingLocation } =
    useLocationDetailQuery(locationId);

  const isSelfBooking = Boolean(user?.id && location?.owner?.id === user.id);

  const {
    data: availability,
    isLoading: isCheckingRooms,
  } = useAvailableRooms(
    isHourly
      ? {
          locationId,
          bookingType: "HOURLY",
          startTime: paramStartTime,
          endTime: paramEndTime,
          roomCount: roomNumber,
        }
      : { locationId, bookingType: "NIGHTLY", startDate, endDate, roomCount: roomNumber },
    true,
    // The place page asked the same question: always ask again before paying
    0
  );

  const createBookingMutation = useCreateBooking();

  const availableRooms = availability?.availableRooms ?? 0;
  const nights = useMemo(
    () => calculateNights(startDate, endDate),
    [startDate, endDate]
  );

  const unitLabel = isHourly ? "giờ" : "đêm";
  const units = isHourly
    ? Math.ceil(
        (Date.parse(paramEndTime ?? "") - Date.parse(paramStartTime ?? "")) /
          3_600_000
      )
    : nights;
  const unitPrice =
    availability?.unitPrice ??
    (location && (isHourly ? location.hourlyPrice : nightlyPriceOf(location))) ??
    0;

  const totalAmount = useMemo(
    () =>
      availability?.estimatedTotal ??
      calculateTotalAmount(unitPrice, units, roomNumber),
    [availability?.estimatedTotal, unitPrice, units, roomNumber]
  );
  const depositAmount = useMemo(
    () => availability?.depositAmount ?? Math.round(totalAmount * 0.15),
    [availability?.depositAmount, totalAmount]
  );

  const handleConfirmBooking = async () => {
    if (!isAuthenticated) {
      Alert.alert(
        "Yêu cầu đăng nhập",
        "Vui lòng đăng nhập để tiến hành đặt phòng và thanh toán.",
        [
          { text: "Hủy", style: "cancel" },
          {
            text: "Đăng nhập",
            onPress: () =>
              navigation.navigate("Auth", { screen: "SignIn" }),
          },
        ]
      );
      return;
    }

    if (isSelfBooking) {
      Alert.alert("Không thể đặt", "Bạn không thể tự đặt cơ sở của chính mình.");
      return;
    }

    if (availableRooms < roomNumber) {
      Alert.alert("Hết phòng", "Số lượng phòng trống không đủ cho ngày đã chọn.");
      return;
    }

    setIsSubmitting(true);
    try {
      const booking = await createBookingMutation.mutateAsync(
        isHourly
          ? {
              locationId,
              bookingType: "HOURLY",
              startTime: paramStartTime,
              endTime: paramEndTime,
              roomNumber,
              note: note.trim() || undefined,
              currency: "VND",
            }
          : {
              locationId,
              bookingType: "NIGHTLY",
              startDate,
              endDate,
              roomNumber,
              note: note.trim() || undefined,
              currency: "VND",
            }
      );

      const checkout = await paymentService.checkoutPayment({
        bookingCode: booking.bookingCode,
        note: note.trim() || undefined,
      });

      const confirmedDeposit =
        checkout.depositAmount ?? booking.depositAmount ?? checkout.ammount ?? depositAmount;

      navigation.replace("PaymentQRCode", {
        paymentId: checkout.paymentId,
        qrCode: checkout.qrCode,
        orderCode: checkout.orderCode,
        bookingCode: booking.bookingCode,
        amount: confirmedDeposit,
        depositAmount: confirmedDeposit,
        totalAmount: booking.totalAmount ?? totalAmount,
        holdExpiresAt: checkout.holdExpiresAt ?? booking.holdExpiresAt,
        currency: booking.currency || "VND",
        locationId,
        accountName: checkout.accountName,
        accountNumber: checkout.accountNumber,
        bankName: checkout.bankName,
        description: checkout.description,
        expiredAt: checkout.expiredAt,
      });
    } catch (error: unknown) {
      Alert.alert(
        "Đặt phòng thất bại",
        extractApiErrorMessage(error, "Không thể tạo đơn đặt phòng. Vui lòng thử lại.")
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isLoadingLocation) {
    return (
      <View style={styles.centerBox}>
        <ActivityIndicator size="large" color={theme.colors.primary} />
      </View>
    );
  }

  const thumbnailUrl = resolveMediaUrl(location?.media?.[0]?.url);

  return (
    <View style={styles.container}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
      >
        {/* Location Summary */}
        <View style={styles.card}>
          <View style={styles.locationRow}>
            <Image
              source={thumbnailUrl ? { uri: thumbnailUrl } : undefined}
              style={styles.thumb}
            />
            <View style={styles.locationInfo}>
              <Text style={styles.locationName} numberOfLines={2}>
                {location?.name}
              </Text>
              <Text style={styles.locationAddress} numberOfLines={2}>
                {location?.address?.fullAddress}
              </Text>
              <Text style={styles.locationPrice}>
                {formatVnd(unitPrice)} / {unitLabel}
              </Text>
            </View>
          </View>
        </View>

        {/* Date Picker Card */}
        <View style={styles.card}>
          <Text style={styles.sectionTitle}>
            {isHourly ? "Thời gian thuê" : "Thời gian lưu trú"}
          </Text>
          {isHourly ? (
            <View style={styles.dateBox}>
              <View style={styles.dateCol}>
                <Text style={styles.dateLabel}>Ngày thuê</Text>
                <Text style={styles.dateValue}>
                  {formatDateDisplay(toApiDateString(new Date(paramStartTime ?? "")))}
                </Text>
              </View>
              <View style={styles.nightBadge}>
                <Text style={styles.nightBadgeText}>{units} giờ</Text>
              </View>
              <View style={styles.dateCol}>
                <Text style={styles.dateLabel}>Khung giờ</Text>
                <Text style={styles.dateValue}>
                  {`${formatClock(paramStartTime)} - ${formatClock(paramEndTime)}`}
                </Text>
              </View>
            </View>
          ) : (
            <TouchableOpacity
              style={styles.dateBox}
              onPress={() => setDateModalVisible(true)}
            >
              <View style={styles.dateCol}>
                <Text style={styles.dateLabel}>Nhận phòng</Text>
                <Text style={styles.dateValue}>{formatDateDisplay(startDate)}</Text>
              </View>
              <View style={styles.nightBadge}>
                <Text style={styles.nightBadgeText}>{nights} đêm</Text>
              </View>
              <View style={styles.dateCol}>
                <Text style={styles.dateLabel}>Trả phòng</Text>
                <Text style={styles.dateValue}>{formatDateDisplay(endDate)}</Text>
              </View>
            </TouchableOpacity>
          )}
        </View>

        {/* Room Quantity & Availability */}
        <View style={styles.card}>
          <View style={styles.rowBetween}>
            <View>
              <Text style={styles.sectionTitle}>Số lượng phòng / căn</Text>
              {isCheckingRooms ? (
                <Text style={styles.availabilityText}>Đang kiểm tra phòng trống...</Text>
              ) : (
                <Text
                  style={[
                    styles.availabilityText,
                    availableRooms === 0 && { color: theme.colors.danger },
                  ]}
                >
                  Còn {availableRooms} phòng trống
                </Text>
              )}
            </View>
            <View style={styles.stepper}>
              <TouchableOpacity
                accessibilityRole="button"
                accessibilityLabel="Giảm số phòng"
                hitSlop={5}
                style={styles.stepBtn}
                disabled={roomNumber <= 1}
                onPress={() => setRoomNumber((n) => Math.max(1, n - 1))}
              >
                <Ionicons name="remove" size={18} color={theme.colors.foreground} />
              </TouchableOpacity>
              <Text style={styles.stepValue}>{roomNumber}</Text>
              <TouchableOpacity
                accessibilityRole="button"
                accessibilityLabel="Tăng số phòng"
                hitSlop={5}
                style={styles.stepBtn}
                disabled={roomNumber >= Math.max(1, availableRooms)}
                onPress={() =>
                  setRoomNumber((n) => Math.min(Math.max(1, availableRooms), n + 1))
                }
              >
                <Ionicons name="add" size={18} color={theme.colors.foreground} />
              </TouchableOpacity>
            </View>
          </View>
        </View>

        {/* Guest Information */}
        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Thông tin khách lưu trú</Text>
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Họ tên</Text>
            <Text style={styles.infoValue}>
              {user?.profile?.fullName || "Chưa đăng nhập"}
            </Text>
          </View>
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Số điện thoại</Text>
            <Text style={styles.infoValue}>
              {user?.profile?.phoneNumber || "--"}
            </Text>
          </View>
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Email</Text>
            <Text style={styles.infoValue}>{user?.email || "--"}</Text>
          </View>

          <Text style={[styles.infoLabel, { marginTop: theme.spacing.md }]}>
            Ghi chú cho chủ nhà (tùy chọn)
          </Text>
          <TextInput
            style={styles.noteInput}
            placeholder="Ví dụ: Check-in muộn lúc 19h..."
            placeholderTextColor={theme.colors.mutedForeground}
            value={note}
            onChangeText={setNote}
            multiline
            numberOfLines={3}
          />
        </View>

        {/* Price Breakdown */}
        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Chi tiết thanh toán</Text>
          <View style={styles.priceRow}>
            <Text style={styles.priceLabel}>
              {formatVnd(unitPrice)} x {units} {unitLabel} x {roomNumber} phòng
            </Text>
            <Text style={styles.priceVal}>{formatVnd(totalAmount)}</Text>
          </View>
          <View style={styles.divider} />
          <View style={styles.priceRow}>
            <Text style={styles.totalLabel}>Tổng thanh toán</Text>
            <Text style={styles.totalValue}>{formatVnd(totalAmount)}</Text>
          </View>
          <View style={styles.priceRow}>
            <Text style={styles.priceLabel}>Đặt cọc giữ chỗ (15%)</Text>
            <Text style={[styles.priceVal, { color: theme.colors.primary, fontWeight: "700" }]}>
              {formatVnd(depositAmount)}
            </Text>
          </View>
          <Text style={{ fontSize: 12, color: theme.colors.mutedForeground, marginTop: 4 }}>
            Phòng sẽ được giữ chỗ trong 10 phút kể từ lúc tạo đơn.
          </Text>
        </View>
      </ScrollView>

      {/* Sticky Footer */}
      <SafeAreaView style={styles.footer} edges={["bottom"]}>
        <View>
          <Text style={styles.footerLabel}>Cọc trước (15%)</Text>
          <Text style={styles.footerPrice}>{formatVnd(depositAmount)}</Text>
        </View>
        <TouchableOpacity
          style={[
            styles.payBtn,
            (isSubmitting || availableRooms === 0 || isSelfBooking) && styles.payBtnDisabled,
          ]}
          disabled={isSubmitting || availableRooms === 0 || isSelfBooking}
          onPress={handleConfirmBooking}
        >
          {isSubmitting ? (
            <ActivityIndicator color={theme.colors.surface} />
          ) : (
            <Text style={styles.payBtnText}>
              {isSelfBooking ? "Không thể tự đặt cơ sở của mình" : "Tiến hành thanh toán"}
            </Text>
          )}
        </TouchableOpacity>
      </SafeAreaView>

      <DateRangeModal
        visible={dateModalVisible}
        initialStartDate={startDate}
        initialEndDate={endDate}
        onClose={() => setDateModalVisible(false)}
        onConfirm={(s, e) => {
          setStartDate(s);
          setEndDate(e);
          setRoomNumber(1);
        }}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },
  centerBox: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: theme.colors.background,
  },
  scrollContent: {
    padding: theme.spacing.lg,
    gap: theme.spacing.md,
  },
  card: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radius.lg,
    padding: theme.spacing.lg,
    ...theme.shadows.card,
  },
  locationRow: {
    flexDirection: "row",
    gap: theme.spacing.md,
  },
  thumb: {
    width: 84,
    height: 84,
    borderRadius: theme.radius.md,
    backgroundColor: theme.colors.muted,
  },
  locationInfo: {
    flex: 1,
    justifyContent: "space-between",
  },
  locationName: {
    ...theme.typography.h3,
    color: theme.colors.foreground,
  },
  locationAddress: {
    ...theme.typography.caption,
    color: theme.colors.mutedForeground,
  },
  locationPrice: {
    ...theme.typography.bodyLarge,
    color: theme.colors.primary,
    fontWeight: "700",
  },
  sectionTitle: {
    ...theme.typography.h3,
    color: theme.colors.foreground,
    marginBottom: theme.spacing.sm,
  },
  dateBox: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: theme.colors.background,
    borderRadius: theme.radius.md,
    padding: theme.spacing.md,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  dateCol: {
    flex: 1,
  },
  dateLabel: {
    ...theme.typography.caption,
    color: theme.colors.mutedForeground,
  },
  dateValue: {
    ...theme.typography.bodyLarge,
    color: theme.colors.foreground,
    fontWeight: "600",
    marginTop: 2,
  },
  nightBadge: {
    backgroundColor: theme.colors.secondary,
    paddingHorizontal: theme.spacing.sm,
    paddingVertical: 4,
    borderRadius: theme.radius.full,
    marginHorizontal: theme.spacing.sm,
  },
  nightBadgeText: {
    ...theme.typography.caption,
    color: theme.colors.primary,
    fontWeight: "700",
  },
  rowBetween: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  availabilityText: {
    ...theme.typography.caption,
    color: theme.colors.success,
    fontWeight: "600",
  },
  stepper: {
    flexDirection: "row",
    alignItems: "center",
    gap: theme.spacing.md,
  },
  stepBtn: {
    width: 34,
    height: 34,
    borderRadius: theme.radius.full,
    borderWidth: 1,
    borderColor: theme.colors.border,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: theme.colors.background,
  },
  stepValue: {
    ...theme.typography.h3,
    color: theme.colors.foreground,
    minWidth: 20,
    textAlign: "center",
  },
  infoRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingVertical: 6,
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
  noteInput: {
    marginTop: theme.spacing.xs,
    backgroundColor: theme.colors.background,
    borderRadius: theme.radius.md,
    borderWidth: 1,
    borderColor: theme.colors.border,
    padding: theme.spacing.md,
    ...theme.typography.body,
    color: theme.colors.foreground,
    minHeight: 72,
    textAlignVertical: "top",
  },
  priceRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  priceLabel: {
    ...theme.typography.body,
    color: theme.colors.mutedForeground,
  },
  priceVal: {
    ...theme.typography.body,
    color: theme.colors.foreground,
    fontWeight: "600",
  },
  divider: {
    height: 1,
    backgroundColor: theme.colors.border,
    marginVertical: theme.spacing.md,
  },
  totalLabel: {
    ...theme.typography.h3,
    color: theme.colors.foreground,
  },
  totalValue: {
    ...theme.typography.h2,
    color: theme.colors.primary,
  },
  footer: {
    backgroundColor: theme.colors.surface,
    borderTopWidth: 1,
    borderTopColor: theme.colors.border,
    padding: theme.spacing.lg,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  footerLabel: {
    ...theme.typography.caption,
    color: theme.colors.mutedForeground,
  },
  footerPrice: {
    ...theme.typography.h2,
    color: theme.colors.primary,
  },
  payBtn: {
    backgroundColor: theme.colors.primary,
    paddingHorizontal: theme.spacing.xl,
    paddingVertical: 14,
    borderRadius: theme.radius.md,
  },
  payBtnDisabled: {
    opacity: 0.5,
  },
  payBtnText: {
    ...theme.typography.bodyLarge,
    color: theme.colors.surface,
    fontWeight: "700",
  },
});
