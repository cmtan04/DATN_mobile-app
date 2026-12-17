import React, { useState } from "react";
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Image,
  Modal,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { NativeStackScreenProps } from "@react-navigation/native-stack";
import { Ionicons } from "@expo/vector-icons";
import { RootStackParamList } from "@/app/navigation/types";
import { theme } from "@/app/theme";
import {
  BookingStatus,
  BookingStatusType,
  UserBookingItem,
} from "@/shared/types";
import {
  bookingKeys,
  useMyBookings,
} from "@/modules/booking/hooks/useBookingQueries";
import {
  formatDateDisplay,
  formatVnd,
} from "@/modules/booking/utils/bookingUtils";
import { paymentService } from "@/modules/payment/services/paymentService";
import { useQueryClient } from "@tanstack/react-query";

type Props = NativeStackScreenProps<RootStackParamList, "MyBookings">;

const STATUS_TABS: Array<{ label: string; value?: BookingStatusType }> = [
  { label: "Tất cả", value: undefined },
  { label: "Chờ thanh toán", value: BookingStatus.PENDING_PAYMENT },
  { label: "Đã xác nhận", value: BookingStatus.CONFIRMED },
  { label: "Hoàn thành", value: BookingStatus.COMPLETED },
  { label: "Đã hủy", value: BookingStatus.CANCELLED },
];

const getStatusBadge = (status: BookingStatusType) => {
  switch (status) {
    case BookingStatus.CREATED:
    case BookingStatus.PENDING_PAYMENT:
      return { label: "Chờ thanh toán", color: theme.colors.warning };
    case BookingStatus.CONFIRMED:
      return { label: "Đã xác nhận", color: theme.colors.success };
    case BookingStatus.COMPLETED:
      return { label: "Hoàn thành", color: theme.colors.primary };
    case BookingStatus.CANCELLED:
      return { label: "Đã hủy", color: theme.colors.danger };
    default:
      return { label: "Không rõ", color: theme.colors.mutedForeground };
  }
};

export const MyBookingsScreen: React.FC<Props> = ({ navigation }) => {
  const queryClient = useQueryClient();
  const [selectedStatus, setSelectedStatus] = useState<
    BookingStatusType | undefined
  >(undefined);
  const [search, setSearch] = useState("");
  const [detailBooking, setDetailBooking] = useState<UserBookingItem | null>(
    null
  );
  const [cancelTarget, setCancelTarget] = useState<UserBookingItem | null>(
    null
  );
  const [cancelReason, setCancelReason] = useState("");
  const [bankName, setBankName] = useState("");
  const [accountNumber, setAccountNumber] = useState("");
  const [accountHolder, setAccountHolder] = useState("");
  const [isProcessing, setIsProcessing] = useState(false);

  const { data, isLoading, isRefetching, refetch } = useMyBookings({
    page: 1,
    limit: 20,
    status: selectedStatus,
    search: search.trim() || undefined,
  });

  const bookings = data?.data ?? [];

  const handleContinuePayment = async (item: UserBookingItem) => {
    setIsProcessing(true);
    try {
      const checkout = await paymentService.checkoutPayment({
        bookingCode: item.bookingCode,
      });
      navigation.navigate("PaymentQRCode", {
        qrCode: checkout.qrCode,
        orderCode: checkout.orderCode,
        bookingCode: item.bookingCode,
        amount: checkout.ammount || item.totalAmount,
        currency: item.currency || "VND",
        locationId: item.location.id,
        accountName: checkout.accountName,
        accountNumber: checkout.accountNumber,
        bankName: checkout.bankName,
        description: checkout.description,
        expiredAt: checkout.expiredAt,
      });
    } catch {
      Alert.alert("Lỗi", "Không thể khởi tạo thanh toán cho đơn này.");
    } finally {
      setIsProcessing(false);
    }
  };

  const handleConfirmCancel = async () => {
    if (!cancelTarget) return;
    setIsProcessing(true);
    try {
      const res = await paymentService.cancelBooking({
        bookingCode: cancelTarget.bookingCode,
        reason: cancelReason.trim() || "Khách hàng yêu cầu hủy",
        bankName: bankName.trim() || undefined,
        accountNumber: accountNumber.trim() || undefined,
        accountHolder: accountHolder.trim() || undefined,
      });
      setCancelTarget(null);
      setCancelReason("");
      queryClient.invalidateQueries({ queryKey: bookingKeys.all });
      Alert.alert("Đã hủy đơn", res.message || "Hủy đặt phòng thành công.");
    } catch (err: unknown) {
      const msg =
        (err as { response?: { data?: { message?: string } } })?.response?.data
          ?.message || "Không thể hủy đơn lúc này.";
      Alert.alert("Hủy thất bại", msg);
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <View style={styles.container}>
      {/* Search Bar */}
      <View style={styles.searchWrap}>
        <Ionicons
          name="search-outline"
          size={18}
          color={theme.colors.mutedForeground}
        />
        <TextInput
          style={styles.searchInput}
          placeholder="Tìm theo mã đơn hoặc tên homestay..."
          placeholderTextColor={theme.colors.mutedForeground}
          value={search}
          onChangeText={setSearch}
        />
      </View>

      {/* Status Filter Tabs */}
      <View style={styles.tabsWrapper}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.tabsRow}
        >
          {STATUS_TABS.map((tab) => {
            const active = selectedStatus === tab.value;
            return (
              <TouchableOpacity
                key={tab.label}
                style={[styles.tabPill, active && styles.tabPillActive]}
                onPress={() => setSelectedStatus(tab.value)}
              >
                <Text style={[styles.tabText, active && styles.tabTextActive]}>
                  {tab.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>

      {isLoading ? (
        <View style={styles.centerBox}>
          <ActivityIndicator size="large" color={theme.colors.primary} />
        </View>
      ) : (
        <FlatList
          data={bookings}
          keyExtractor={(item) => String(item.id)}
          contentContainerStyle={
            bookings.length === 0 ? styles.emptyContent : styles.listContent
          }
          refreshControl={
            <RefreshControl
              refreshing={isRefetching}
              onRefresh={() => refetch()}
              colors={[theme.colors.primary]}
            />
          }
          renderItem={({ item }) => {
            const badge = getStatusBadge(item.status);
            return (
              <View style={styles.card}>
                <View style={styles.cardHeader}>
                  <Text style={styles.bookingCode}>#{item.bookingCode}</Text>
                  <View
                    style={[
                      styles.statusBadge,
                      { backgroundColor: `${badge.color}20` },
                    ]}
                  >
                    <Text style={[styles.statusText, { color: badge.color }]}>
                      {badge.label}
                    </Text>
                  </View>
                </View>

                <View style={styles.cardBody}>
                  <Image
                    source={{
                      uri:
                        item.location?.thumbnailUrl ||
                        "https://via.placeholder.com/150",
                    }}
                    style={styles.thumb}
                  />
                  <View style={styles.infoCol}>
                    <Text style={styles.locName} numberOfLines={2}>
                      {item.location?.name}
                    </Text>
                    <Text style={styles.dateText}>
                      {formatDateDisplay(item.startDate)} →{" "}
                      {formatDateDisplay(item.endDate)}
                    </Text>
                    <Text style={styles.amountText}>
                      {formatVnd(item.totalAmount)} ({item.roomNumber} phòng)
                    </Text>
                  </View>
                </View>

                <View style={styles.actionsRow}>
                  {(item.status === BookingStatus.CREATED ||
                    item.status === BookingStatus.PENDING_PAYMENT) && (
                    <TouchableOpacity
                      style={styles.primaryAction}
                      disabled={isProcessing}
                      onPress={() => handleContinuePayment(item)}
                    >
                      <Text style={styles.primaryActionText}>
                        Thanh toán ngay
                      </Text>
                    </TouchableOpacity>
                  )}

                  {item.status === BookingStatus.CONFIRMED && (
                    <>
                      <TouchableOpacity
                        style={styles.primaryAction}
                        onPress={() =>
                          navigation.navigate("BookingTicket", {
                            bookingCode: item.bookingCode,
                            booking: item,
                          })
                        }
                      >
                        <Text style={styles.primaryActionText}>Vé QR</Text>
                      </TouchableOpacity>
                      <TouchableOpacity
                        style={styles.outlineAction}
                        onPress={() => setDetailBooking(item)}
                      >
                        <Text style={styles.outlineActionText}>
                          Xem chi tiết
                        </Text>
                      </TouchableOpacity>
                      <TouchableOpacity
                        style={styles.dangerAction}
                        onPress={() => setCancelTarget(item)}
                      >
                        <Text style={styles.dangerActionText}>Hủy phòng</Text>
                      </TouchableOpacity>
                    </>
                  )}

                  {item.status === BookingStatus.COMPLETED && (
                    <TouchableOpacity
                      style={styles.outlineAction}
                      onPress={() =>
                        navigation.navigate("LocationDetail", {
                          locationId: item.location.id,
                        })
                      }
                    >
                      <Text style={styles.outlineActionText}>Đặt lại</Text>
                    </TouchableOpacity>
                  )}
                </View>
              </View>
            );
          }}
          ListEmptyComponent={
            <View style={styles.centerBox}>
              <Ionicons
                name="calendar-outline"
                size={56}
                color={theme.colors.mutedForeground}
              />
              <Text style={styles.emptyText}>Chưa có đơn đặt phòng nào</Text>
            </View>
          }
        />
      )}

      {/* Detail Modal */}
      <Modal visible={Boolean(detailBooking)} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.modalSheet}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Chi tiết đơn đặt phòng</Text>
              <TouchableOpacity onPress={() => setDetailBooking(null)}>
                <Ionicons name="close" size={24} color={theme.colors.foreground} />
              </TouchableOpacity>
            </View>
            {detailBooking && (
              <View style={{ gap: theme.spacing.sm }}>
                <Text style={styles.detailLine}>
                  Mã đơn: <Text style={styles.bold}>{detailBooking.bookingCode}</Text>
                </Text>
                <Text style={styles.detailLine}>
                  Địa điểm: <Text style={styles.bold}>{detailBooking.location?.name}</Text>
                </Text>
                <Text style={styles.detailLine}>
                  Địa chỉ: {detailBooking.location?.address}
                </Text>
                <Text style={styles.detailLine}>
                  Nhận phòng: {formatDateDisplay(detailBooking.startDate)}
                </Text>
                <Text style={styles.detailLine}>
                  Trả phòng: {formatDateDisplay(detailBooking.endDate)}
                </Text>
                <Text style={styles.detailLine}>
                  Tổng tiền: <Text style={styles.bold}>{formatVnd(detailBooking.totalAmount)}</Text>
                </Text>
                {detailBooking.status === BookingStatus.CONFIRMED && (
                  <TouchableOpacity
                    style={[styles.primaryAction, { marginTop: theme.spacing.md }]}
                    onPress={() => {
                      const target = detailBooking;
                      setDetailBooking(null);
                      navigation.navigate("BookingTicket", {
                        bookingCode: target.bookingCode,
                        booking: target,
                      });
                    }}
                  >
                    <Text style={styles.primaryActionText}>
                      Mở vé điện tử QR Check-in
                    </Text>
                  </TouchableOpacity>
                )}
              </View>
            )}
          </View>
        </View>
      </Modal>

      {/* Cancel Modal */}
      <Modal visible={Boolean(cancelTarget)} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.modalSheet}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Hủy đặt phòng & Hoàn tiền</Text>
              <TouchableOpacity onPress={() => setCancelTarget(null)}>
                <Ionicons name="close" size={24} color={theme.colors.foreground} />
              </TouchableOpacity>
            </View>

            <TextInput
              style={styles.modalInput}
              placeholder="Lý do hủy phòng"
              placeholderTextColor={theme.colors.mutedForeground}
              value={cancelReason}
              onChangeText={setCancelReason}
            />
            <TextInput
              style={styles.modalInput}
              placeholder="Tên ngân hàng nhận hoàn tiền"
              placeholderTextColor={theme.colors.mutedForeground}
              value={bankName}
              onChangeText={setBankName}
            />
            <TextInput
              style={styles.modalInput}
              placeholder="Số tài khoản nhận tiền"
              placeholderTextColor={theme.colors.mutedForeground}
              value={accountNumber}
              onChangeText={setAccountNumber}
              keyboardType="number-pad"
            />
            <TextInput
              style={styles.modalInput}
              placeholder="Tên chủ tài khoản (VIẾT HOA)"
              placeholderTextColor={theme.colors.mutedForeground}
              value={accountHolder}
              onChangeText={setAccountHolder}
            />

            <TouchableOpacity
              style={styles.confirmCancelBtn}
              disabled={isProcessing}
              onPress={handleConfirmCancel}
            >
              {isProcessing ? (
                <ActivityIndicator color={theme.colors.surface} />
              ) : (
                <Text style={styles.confirmCancelText}>Xác nhận hủy phòng</Text>
              )}
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },
  searchWrap: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: theme.colors.surface,
    marginHorizontal: theme.spacing.lg,
    marginTop: theme.spacing.md,
    paddingHorizontal: theme.spacing.md,
    borderRadius: theme.radius.md,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  searchInput: {
    flex: 1,
    paddingVertical: 10,
    paddingLeft: theme.spacing.sm,
    ...theme.typography.body,
    color: theme.colors.foreground,
  },
  tabsWrapper: {
    marginTop: theme.spacing.md,
  },
  tabsRow: {
    paddingHorizontal: theme.spacing.lg,
    gap: theme.spacing.sm,
  },
  tabPill: {
    paddingHorizontal: theme.spacing.md,
    paddingVertical: 8,
    borderRadius: theme.radius.full,
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  tabPillActive: {
    backgroundColor: theme.colors.primary,
    borderColor: theme.colors.primary,
  },
  tabText: {
    ...theme.typography.caption,
    color: theme.colors.foreground,
    fontWeight: "600",
  },
  tabTextActive: {
    color: theme.colors.surface,
  },
  centerBox: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: theme.spacing.xxl,
  },
  emptyText: {
    ...theme.typography.bodyLarge,
    color: theme.colors.mutedForeground,
    marginTop: theme.spacing.md,
  },
  listContent: {
    padding: theme.spacing.lg,
    gap: theme.spacing.md,
  },
  emptyContent: {
    flexGrow: 1,
    justifyContent: "center",
  },
  card: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radius.lg,
    padding: theme.spacing.lg,
    ...theme.shadows.card,
  },
  cardHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: theme.spacing.md,
  },
  bookingCode: {
    ...theme.typography.bodyLarge,
    color: theme.colors.foreground,
    fontWeight: "700",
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
  cardBody: {
    flexDirection: "row",
    gap: theme.spacing.md,
  },
  thumb: {
    width: 76,
    height: 76,
    borderRadius: theme.radius.md,
    backgroundColor: theme.colors.muted,
  },
  infoCol: {
    flex: 1,
    justifyContent: "space-between",
  },
  locName: {
    ...theme.typography.h3,
    color: theme.colors.foreground,
  },
  dateText: {
    ...theme.typography.caption,
    color: theme.colors.mutedForeground,
  },
  amountText: {
    ...theme.typography.bodyLarge,
    color: theme.colors.primary,
    fontWeight: "700",
  },
  actionsRow: {
    flexDirection: "row",
    justifyContent: "flex-end",
    gap: theme.spacing.sm,
    marginTop: theme.spacing.md,
    paddingTop: theme.spacing.md,
    borderTopWidth: 1,
    borderTopColor: theme.colors.border,
  },
  primaryAction: {
    backgroundColor: theme.colors.primary,
    paddingHorizontal: theme.spacing.lg,
    paddingVertical: 8,
    borderRadius: theme.radius.sm,
  },
  primaryActionText: {
    ...theme.typography.body,
    color: theme.colors.surface,
    fontWeight: "700",
  },
  outlineAction: {
    borderWidth: 1,
    borderColor: theme.colors.primary,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: 8,
    borderRadius: theme.radius.sm,
  },
  outlineActionText: {
    ...theme.typography.body,
    color: theme.colors.primary,
    fontWeight: "600",
  },
  dangerAction: {
    borderWidth: 1,
    borderColor: theme.colors.danger,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: 8,
    borderRadius: theme.radius.sm,
  },
  dangerActionText: {
    ...theme.typography.body,
    color: theme.colors.danger,
    fontWeight: "600",
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.45)",
    justifyContent: "flex-end",
  },
  modalSheet: {
    backgroundColor: theme.colors.surface,
    borderTopLeftRadius: theme.radius.xl,
    borderTopRightRadius: theme.radius.xl,
    padding: theme.spacing.xl,
    gap: theme.spacing.md,
  },
  modalHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: theme.spacing.xs,
  },
  modalTitle: {
    ...theme.typography.h3,
    color: theme.colors.foreground,
  },
  detailLine: {
    ...theme.typography.body,
    color: theme.colors.foreground,
  },
  bold: {
    fontWeight: "700",
  },
  modalInput: {
    backgroundColor: theme.colors.background,
    borderRadius: theme.radius.md,
    borderWidth: 1,
    borderColor: theme.colors.border,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: 12,
    ...theme.typography.body,
    color: theme.colors.foreground,
  },
  confirmCancelBtn: {
    backgroundColor: theme.colors.danger,
    borderRadius: theme.radius.md,
    paddingVertical: 14,
    alignItems: "center",
    marginTop: theme.spacing.xs,
  },
  confirmCancelText: {
    ...theme.typography.bodyLarge,
    color: theme.colors.surface,
    fontWeight: "700",
  },
});
