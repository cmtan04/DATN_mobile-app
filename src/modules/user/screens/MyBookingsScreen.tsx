import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  KeyboardAvoidingView,
  ActivityIndicator,
  FlatList,
  Image,
  Modal,
  Platform,
  RefreshControl,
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
import {
  BookingStatus,
  BookingStatusType,
  BookingTicketResponse,
  UserBookingItem,
} from "@/shared/types";
import {
  bookingKeys,
  forgetRefusedTickets,
  useMyBookings,
} from "@/modules/booking/hooks/useBookingQueries";
import {
  PAYMENT_STATUS_LABELS,
  computeRefundPreview,
  formatDateDisplay,
  formatVnd,
} from "@/modules/booking/utils/bookingUtils";
import {
  EMPTY_REFUND_ACCOUNT,
  describeFormError,
  toRefundAccount,
  validateRefundAccount,
} from "@/modules/booking/utils/refundUtils";
import { ArrivalClaimModal } from "@/modules/booking/components/ArrivalClaimModal";
import { BookingOutcomeNotice } from "@/modules/booking/components/BookingOutcomeNotice";
import { BookingSheet } from "@/modules/booking/components/BookingSheet";
import { RefundAccountFields } from "@/modules/booking/components/RefundAccountFields";
import { RefundAccountModal } from "@/modules/booking/components/RefundAccountModal";
import { bookingService } from "@/modules/booking/services/bookingService";
import { reviewService } from "@/modules/location/services/reviewService";
import { paymentService } from "@/modules/payment/services/paymentService";
import { ticketCache } from "@/modules/booking/utils/ticketUtils";
import { extractApiErrorMessage } from "@/shared/utils/apiError";
import { resolveMediaUrl } from "@/shared/utils/media";
import { formatVnDateTime, formatVnTimeRange } from "@/shared/utils/vnTime";
import { useQueryClient } from "@tanstack/react-query";
import { Alert } from "@/shared/components/AppDialog";

type Props = NativeStackScreenProps<RootStackParamList, "MyBookings">;

const STATUS_TABS: Array<{ label: string; value?: BookingStatusType }> = [
  { label: "Tất cả", value: undefined },
  { label: "Mới tạo", value: BookingStatus.CREATED },
  { label: "Chờ thanh toán", value: BookingStatus.PENDING_PAYMENT },
  { label: "Đã xác nhận", value: BookingStatus.CONFIRMED },
  { label: "Đã nhận phòng", value: BookingStatus.CHECKED_IN },
  { label: "Hoàn thành", value: BookingStatus.COMPLETED },
  { label: "Đã hủy", value: BookingStatus.CANCELLED },
  { label: "Khách không đến", value: BookingStatus.NO_SHOW },
];

const getStatusBadge = (status: BookingStatusType) => {
  switch (status) {
    case BookingStatus.CREATED:
      return { label: "Mới tạo", color: theme.colors.warning };
    case BookingStatus.PENDING_PAYMENT:
      return { label: "Chờ thanh toán", color: theme.colors.warning };
    case BookingStatus.CONFIRMED:
      return { label: "Đã xác nhận", color: theme.colors.success };
    case BookingStatus.CHECKED_IN:
      return { label: "Đã nhận phòng", color: theme.colors.primary };
    case BookingStatus.COMPLETED:
      return { label: "Hoàn thành", color: theme.colors.primary };
    case BookingStatus.CANCELLED:
      return { label: "Đã hủy", color: theme.colors.danger };
    case BookingStatus.NO_SHOW:
      return { label: "Khách không đến", color: theme.colors.danger };
    default:
      return { label: "Không rõ", color: theme.colors.mutedForeground };
  }
};

/** Hours only mean something for hourly stays; nightly ones follow the house times. */
const hourOf = (booking: UserBookingItem, time?: string | null) =>
  booking.bookingType === "HOURLY" ? formatVnDateTime(time) : null;

export const MyBookingsScreen: React.FC<Props> = ({ navigation, route }) => {
  const queryClient = useQueryClient();
  const [selectedStatus, setSelectedStatus] = useState<
    BookingStatusType | undefined
  >(undefined);
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [extraBookings, setExtraBookings] = useState<UserBookingItem[]>([]);
  const [detailBooking, setDetailBooking] = useState<UserBookingItem | null>(
    null
  );
  const [cancelTarget, setCancelTarget] = useState<UserBookingItem | null>(
    null
  );
  const [cancelReason, setCancelReason] = useState("");
  const [refundAccount, setRefundAccount] = useState(EMPTY_REFUND_ACCOUNT);
  const [accountTarget, setAccountTarget] = useState<UserBookingItem | null>(
    null
  );
  const [claimTarget, setClaimTarget] = useState<UserBookingItem | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const isCancelling = useRef(false);
  const openAfterDetail = useRef<(() => void) | null>(null);
  const [reviewTarget, setReviewTarget] = useState<UserBookingItem | null>(null);
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState("");
  const [isSubmittingReview, setIsSubmittingReview] = useState(false);

  const handleSubmitReview = async () => {
    if (!reviewTarget) return;
    const trimmed = reviewComment.trim();
    if (!trimmed) {
      Alert.alert("Thiếu nhận xét", "Vui lòng nhập nhận xét của bạn.");
      return;
    }
    setIsSubmittingReview(true);
    try {
      await reviewService.createReview({
        bookingId: reviewTarget.id,
        rating: reviewRating,
        comment: trimmed,
      });
      Alert.alert("Thành công", "Cảm ơn bạn đã gửi đánh giá!");
      setReviewTarget(null);
      setReviewRating(5);
      setReviewComment("");
    } catch (err) {
      Alert.alert(
        "Không thể gửi đánh giá",
        extractApiErrorMessage(err, "Vui lòng thử lại sau.")
      );
    } finally {
      setIsSubmittingReview(false);
    }
  };

  const { data, isLoading, isError, isRefetching, refetch } = useMyBookings({
    page,
    limit: 20,
    status: selectedStatus,
    search: search.trim() || undefined,
  });

  const [savedTickets, setSavedTickets] = useState<BookingTicketResponse[]>([]);
  useEffect(() => {
    if (!isError) return;
    let active = true;
    void ticketCache
      .savedCodes()
      .then((codes) => Promise.all(codes.map(ticketCache.get)))
      .then((tickets) => {
        if (active) setSavedTickets(tickets.filter((t) => t !== null));
      });
    return () => {
      active = false;
    };
  }, [isError]);

  const pageBookings = data?.data ?? [];
  const bookings = React.useMemo(() => {
    if (page === 1) return pageBookings;
    const seen = new Set(extraBookings.map((b) => b.id));
    return [...extraBookings, ...pageBookings.filter((b) => !seen.has(b.id))];
  }, [extraBookings, page, pageBookings]);
  const meta = data?.meta;
  const hasMore = Boolean(meta && meta.page < meta.totalPages);
  const cancelPreview = cancelTarget ? computeRefundPreview(cancelTarget) : null;

  const resetCancelForm = () => {
    setCancelTarget(null);
    setCancelReason("");
    setRefundAccount(EMPTY_REFUND_ACCOUNT);
  };

  /** Loaded pages and the open detail are copies, so refetching alone leaves them stale. */
  const refreshBookings = useCallback(() => {
    setPage(1);
    setExtraBookings([]);
    setDetailBooking(null);
    void queryClient.invalidateQueries({ queryKey: bookingKeys.all });
  }, [queryClient]);

  const refreshedAt = route.params?.refreshedAt;
  useEffect(() => {
    if (refreshedAt) refreshBookings();
  }, [refreshedAt, refreshBookings]);

  /** iOS cannot present a sheet while another one is still closing. */
  const leaveDetailFor = (open: () => void) => {
    setDetailBooking(null);
    if (Platform.OS === "ios") openAfterDetail.current = open;
    else open();
  };

  const handleContinuePayment = async (item: UserBookingItem) => {
    setIsProcessing(true);
    try {
      const checkout = await paymentService.checkoutPayment({
        bookingCode: item.bookingCode,
      });
      const confirmedDeposit =
        checkout.depositAmount ?? item.depositAmount ?? checkout.ammount;
      navigation.navigate("PaymentQRCode", {
        paymentId: checkout.paymentId,
        qrCode: checkout.qrCode,
        orderCode: checkout.orderCode,
        bookingCode: item.bookingCode,
        amount: confirmedDeposit,
        depositAmount: confirmedDeposit,
        totalAmount: item.totalAmount,
        holdExpiresAt: checkout.holdExpiresAt ?? item.holdExpiresAt,
        currency: item.currency || "VND",
        locationId: item.location.id,
        accountName: checkout.accountName,
        accountNumber: checkout.accountNumber,
        bankName: checkout.bankName,
        description: checkout.description,
        expiredAt: checkout.expiredAt,
      });
    } catch (err: unknown) {
      Alert.alert(
        "Lỗi",
        extractApiErrorMessage(err, "Không thể khởi tạo thanh toán cho đơn này.")
      );
    } finally {
      setIsProcessing(false);
    }
  };

  const handleConfirmCancel = async () => {
    if (!cancelTarget || !cancelPreview || isCancelling.current) return;

    const problem = cancelPreview.requiresBankInfo
      ? validateRefundAccount(refundAccount)
      : null;
    if (problem) {
      Alert.alert("Thiếu thông tin", problem);
      return;
    }

    isCancelling.current = true;
    setIsProcessing(true);
    try {
      const res = await paymentService.cancelBooking({
        bookingCode: cancelTarget.bookingCode,
        reason: cancelReason.trim() || "Khách hàng yêu cầu hủy",
        ...(cancelPreview.requiresBankInfo ? toRefundAccount(refundAccount) : {}),
      });
      void ticketCache.remove(cancelTarget.bookingCode);
      resetCancelForm();
      refreshBookings();
      Alert.alert("Đã hủy đơn", res.message || "Hủy đặt phòng thành công.");
    } catch (err: unknown) {
      const status = (err as { response?: { status?: number } })?.response?.status;
      if (status === 502) {
        try {
          const check = await bookingService.getMyBookings({
            search: cancelTarget.bookingCode,
            page: 1,
            limit: 10,
          });
          const reloaded = check.data.find(
            (b) => b.bookingCode === cancelTarget.bookingCode
          );
          refreshBookings();
          if (reloaded?.status === BookingStatus.CANCELLED) {
            void ticketCache.remove(cancelTarget.bookingCode);
            resetCancelForm();
            Alert.alert(
              "Đã hủy đơn",
              "Đơn đã được hủy. Liên kết thanh toán PayOS đang được đóng tự động."
            );
            return;
          }
        } catch {
          // Fall through to error alert
        }
      }
      const { message, isStale } = describeFormError(
        err,
        "Không thể hủy đơn lúc này."
      );
      if (isStale) resetCancelForm();
      // 400 also covers a booking that was cancelled or marked no-show meanwhile.
      if (isStale || status === 400) {
        refreshBookings();
        void forgetRefusedTickets([cancelTarget.bookingCode]);
      }
      Alert.alert("Hủy thất bại", message);
    } finally {
      isCancelling.current = false;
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
          onChangeText={(text) => {
            setSearch(text);
            setPage(1);
            setExtraBookings([]);
          }}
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
                onPress={() => {
                  setSelectedStatus(tab.value);
                  setPage(1);
                  setExtraBookings([]);
                }}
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
              onRefresh={() => {
                setPage(1);
                setExtraBookings([]);
                refetch();
              }}
              colors={[theme.colors.primary]}
            />
          }
          renderItem={({ item }) => {
            const badge = getStatusBadge(item.status);
            const thumbnailUrl = resolveMediaUrl(item.location?.thumbnailUrl);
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
                    source={thumbnailUrl ? { uri: thumbnailUrl } : undefined}
                    style={styles.thumb}
                  />
                  <View style={styles.infoCol}>
                    <Text style={styles.locName} numberOfLines={2}>
                      {item.location?.name}
                    </Text>
                    <Text style={styles.dateText}>
                      {(item.bookingType === "HOURLY" &&
                        formatVnTimeRange(item.startTime, item.endTime)) ||
                        `${formatDateDisplay(item.startDate)} → ${formatDateDisplay(item.endDate)}`}
                    </Text>
                    <Text style={styles.amountText}>
                      {formatVnd(item.totalAmount)} ({item.roomNumber} phòng)
                    </Text>
                  </View>
                </View>

                <BookingOutcomeNotice
                  booking={item}
                  onUpdateAccount={() => setAccountTarget(item)}
                  onClaimArrival={() => setClaimTarget(item)}
                />

                <View style={styles.actionsRow}>
                  <TouchableOpacity
                    style={styles.outlineAction}
                    onPress={() => setDetailBooking(item)}
                  >
                    <Text style={styles.outlineActionText}>Xem chi tiết</Text>
                  </TouchableOpacity>

                  {(item.status === BookingStatus.CREATED ||
                    item.status === BookingStatus.PENDING_PAYMENT) && (
                    <>
                      {(!item.holdExpiresAt ||
                        Date.parse(item.holdExpiresAt) > Date.now()) && (
                        <TouchableOpacity
                          style={styles.primaryAction}
                          disabled={isProcessing}
                          onPress={() => handleContinuePayment(item)}
                        >
                          <Text style={styles.primaryActionText}>
                            Tiếp tục thanh toán
                          </Text>
                        </TouchableOpacity>
                      )}
                      <TouchableOpacity
                        style={styles.dangerAction}
                        onPress={() => setCancelTarget(item)}
                      >
                        <Text style={styles.dangerActionText}>Hủy đơn</Text>
                      </TouchableOpacity>
                    </>
                  )}

                  {(item.status === BookingStatus.CONFIRMED ||
                    item.status === BookingStatus.CHECKED_IN) && (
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
                  )}

                  {item.status === BookingStatus.CONFIRMED && (
                    <TouchableOpacity
                      style={styles.dangerAction}
                      onPress={() => setCancelTarget(item)}
                    >
                      <Text style={styles.dangerActionText}>Hủy đơn</Text>
                    </TouchableOpacity>
                  )}

                  {item.status === BookingStatus.COMPLETED && (
                    <>
                      <TouchableOpacity
                        style={styles.primaryAction}
                        onPress={() => {
                          setReviewTarget(item);
                          setReviewRating(5);
                          setReviewComment("");
                        }}
                      >
                        <Text style={styles.primaryActionText}>Đánh giá</Text>
                      </TouchableOpacity>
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
                    </>
                  )}
                </View>
              </View>
            );
          }}
          ListFooterComponent={
            hasMore ? (
              <TouchableOpacity
                style={[styles.outlineAction, { marginTop: theme.spacing.md, alignSelf: "center" }]}
                onPress={() => {
                  setExtraBookings(bookings);
                  setPage((p) => p + 1);
                }}
              >
                <Text style={styles.outlineActionText}>Tải thêm</Text>
              </TouchableOpacity>
            ) : null
          }
          ListEmptyComponent={isError ? (
            <View style={styles.centerBox}>
              <Ionicons
                name="cloud-offline-outline"
                size={56}
                color={theme.colors.mutedForeground}
              />
              <Text style={styles.emptyText}>Không tải được danh sách đơn</Text>
              <TouchableOpacity
                style={[styles.outlineAction, { marginTop: theme.spacing.md }]}
                accessibilityRole="button"
                onPress={() => refetch()}
              >
                <Text style={styles.outlineActionText}>Thử lại</Text>
              </TouchableOpacity>
              {savedTickets.length > 0 && (
                <Text style={styles.emptyText}>Vé đã lưu trên máy</Text>
              )}
              {savedTickets.map(({ bookingCode, location }) => (
                <TouchableOpacity
                  key={bookingCode}
                  style={[styles.primaryAction, { marginTop: theme.spacing.md }]}
                  accessibilityRole="button"
                  accessibilityLabel={`Mở vé ${bookingCode}, ${location.name}`}
                  onPress={() =>
                    navigation.navigate("BookingTicket", { bookingCode })
                  }
                >
                  <Text style={styles.primaryActionText}>
                    #{bookingCode} • {location.name}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          ) : (
            <View style={styles.centerBox}>
              <Ionicons
                name="calendar-outline"
                size={56}
                color={theme.colors.mutedForeground}
              />
              <Text style={styles.emptyText}>Chưa có đơn đặt phòng nào</Text>
              <TouchableOpacity
                style={[styles.primaryAction, { marginTop: theme.spacing.md }]}
                onPress={() =>
                  navigation.navigate("MainTabs", { screen: "HomeTab" })
                }
              >
                <Text style={styles.primaryActionText}>Khám phá ngay</Text>
              </TouchableOpacity>
            </View>
          )}
        />
      )}

      {/* Detail Modal */}
      <BookingSheet
        visible={Boolean(detailBooking)}
        title="Chi tiết đơn đặt phòng"
        onClose={() => setDetailBooking(null)}
        onDismiss={() => {
          openAfterDetail.current?.();
          openAfterDetail.current = null;
        }}
      >
        {detailBooking && (
          <View testID="booking-detail" style={{ gap: theme.spacing.sm }}>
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
              Nhận phòng:{" "}
              {hourOf(detailBooking, detailBooking.startTime) ??
                formatDateDisplay(detailBooking.startDate)}
            </Text>
            <Text style={styles.detailLine}>
              Trả phòng:{" "}
              {hourOf(detailBooking, detailBooking.endTime) ??
                formatDateDisplay(detailBooking.endDate)}
            </Text>
            <Text style={styles.detailLine}>
              Tổng tiền: <Text style={styles.bold}>{formatVnd(detailBooking.totalAmount)}</Text>
            </Text>
            <Text style={styles.detailLine}>
              Thanh toán:{" "}
              <Text style={styles.bold}>
                {typeof detailBooking.paymentStatus === "number"
                  ? (PAYMENT_STATUS_LABELS[detailBooking.paymentStatus] ?? "Chưa xác định")
                  : "Chưa có thông tin thanh toán"}
              </Text>
            </Text>
            {typeof detailBooking.depositAmount === "number" && (
              <Text style={styles.detailLine}>
                Tiền cọc:{" "}
                <Text style={styles.bold}>{formatVnd(detailBooking.depositAmount)}</Text>
              </Text>
            )}
            {detailBooking.holdExpiresAt && (
              <Text style={styles.detailLine}>
                Hạn giữ chỗ: {formatVnDateTime(detailBooking.holdExpiresAt)}
              </Text>
            )}
            <BookingOutcomeNotice
              booking={detailBooking}
              onUpdateAccount={() =>
                leaveDetailFor(() => setAccountTarget(detailBooking))
              }
              onClaimArrival={() =>
                leaveDetailFor(() => setClaimTarget(detailBooking))
              }
            />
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
      </BookingSheet>

      {accountTarget && (
        <RefundAccountModal
          bookingCode={accountTarget.bookingCode}
          reason={accountTarget.refundBankUpdateReason}
          onClose={() => setAccountTarget(null)}
          onChanged={refreshBookings}
        />
      )}

      {claimTarget && (
        <ArrivalClaimModal
          bookingCode={claimTarget.bookingCode}
          onClose={() => setClaimTarget(null)}
          onChanged={refreshBookings}
        />
      )}

      {/* Cancel Modal */}
      <BookingSheet
        visible={Boolean(cancelTarget)}
        title="Hủy đặt phòng & Hoàn tiền"
        onClose={resetCancelForm}
      >
        {cancelPreview && (
          <View style={{ marginBottom: theme.spacing.md, gap: 4 }}>
            {cancelPreview.isPaid ? (
              <>
                <Text style={styles.detailLine}>
                  Cọc đã thanh toán: <Text style={styles.bold}>{formatVnd(cancelPreview.depositAmount)}</Text>
                </Text>
                <Text style={styles.detailLine}>
                  Hoàn dự kiến ({cancelPreview.refundPercentage}%):{" "}
                  <Text style={styles.bold}>{formatVnd(cancelPreview.refundAmount)}</Text>
                </Text>
                {cancelPreview.cancellationFee > 0 && (
                  <Text style={styles.detailLine}>
                    Phí hủy: <Text style={styles.bold}>{formatVnd(cancelPreview.cancellationFee)}</Text>
                  </Text>
                )}
              </>
            ) : (
              <Text style={styles.detailLine}>
                Đơn chưa thanh toán (hủy không mất phí).
              </Text>
            )}
          </View>
        )}

        <TextInput
          style={styles.modalInput}
          placeholder="Lý do hủy phòng"
          placeholderTextColor={theme.colors.mutedForeground}
          value={cancelReason}
          onChangeText={setCancelReason}
        />
        {cancelPreview?.requiresBankInfo && (
          <RefundAccountFields value={refundAccount} onChange={setRefundAccount} />
        )}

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
      </BookingSheet>

      <Modal
        visible={Boolean(reviewTarget)}
        transparent
        animationType="fade"
        onRequestClose={() => setReviewTarget(null)}
      >
        <KeyboardAvoidingView style={styles.modalOverlay} behavior="padding">
          <SafeAreaView style={styles.modalSheet} edges={["bottom"]}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Đánh giá địa điểm</Text>
              <TouchableOpacity
                onPress={() => setReviewTarget(null)}
                accessibilityRole="button"
                accessibilityLabel="Đóng"
                hitSlop={11}
              >
                <Ionicons name="close" size={22} color={theme.colors.foreground} />
              </TouchableOpacity>
            </View>
            <View style={{ flexDirection: "row", gap: 8, marginBottom: 12 }}>
              {[1, 2, 3, 4, 5].map((star) => (
                <TouchableOpacity
                  key={star}
                  onPress={() => setReviewRating(star)}
                  accessibilityRole="button"
                  accessibilityLabel={`${star} sao`}
                  accessibilityState={{ selected: star === reviewRating }}
                  hitSlop={{ top: 8, bottom: 8, left: 4, right: 4 }}
                >
                  <Ionicons
                    name={star <= reviewRating ? "star" : "star-outline"}
                    size={28}
                    color={theme.colors.accent}
                  />
                </TouchableOpacity>
              ))}
            </View>
            <TextInput
              style={[styles.modalInput, { minHeight: 84, textAlignVertical: "top" }]}
              multiline
              maxLength={2000}
              placeholder="Chia sẻ trải nghiệm của bạn..."
              placeholderTextColor={theme.colors.mutedForeground}
              value={reviewComment}
              onChangeText={setReviewComment}
            />
            <TouchableOpacity
              style={styles.primaryAction}
              disabled={isSubmittingReview}
              onPress={() => void handleSubmitReview()}
            >
              <Text style={styles.primaryActionText}>
                {isSubmittingReview ? "Đang gửi..." : "Gửi đánh giá"}
              </Text>
            </TouchableOpacity>
          </SafeAreaView>
        </KeyboardAvoidingView>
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
    minHeight: 44,
    justifyContent: "center",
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
    flexWrap: "wrap",
    justifyContent: "flex-end",
    gap: theme.spacing.sm,
    marginTop: theme.spacing.md,
    paddingTop: theme.spacing.md,
    borderTopWidth: 1,
    borderTopColor: theme.colors.border,
  },
  primaryAction: {
    minHeight: 44,
    justifyContent: "center",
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
    minHeight: 44,
    justifyContent: "center",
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
    minHeight: 44,
    justifyContent: "center",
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
