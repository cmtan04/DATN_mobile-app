import React, { useCallback, useEffect, useState } from "react";
import {
  KeyboardAvoidingView,
  ActivityIndicator,
  Modal,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { theme } from "@/app/theme";
import { formatVnDateTime } from "@/shared/utils/vnTime";
import { useAuthStore } from "@/shared/stores/authStore";
import { extractApiErrorMessage } from "@/shared/utils/apiError";
import {
  GetLocationReviewsResponse,
  LocationReviewItem,
  reviewService,
} from "../services/reviewService";
import { Alert } from "@/shared/components/AppDialog";

interface LocationReviewsSectionProps {
  locationId: number;
  initialAverageRating?: number;
}

const STAR_FILTERS: Array<number | undefined> = [undefined, 5, 4, 3, 2, 1];

export const LocationReviewsSection: React.FC<LocationReviewsSectionProps> = ({
  locationId,
  initialAverageRating = 0,
}) => {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const [ratingFilter, setRatingFilter] = useState<number | undefined>(undefined);
  const [data, setData] = useState<GetLocationReviewsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [reportTarget, setReportTarget] = useState<LocationReviewItem | null>(
    null
  );
  const [reportReason, setReportReason] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const loadReviews = useCallback(async () => {
    setLoading(true);
    try {
      const res = await reviewService.getLocationReviews(locationId, {
        page: 1,
        limit: 10,
        ...(ratingFilter ? { rating: ratingFilter } : {}),
      });
      setData(res);
    } catch {
      // Keep previous data cleanly on transient errors
    } finally {
      setLoading(false);
    }
  }, [locationId, ratingFilter]);

  useEffect(() => {
    void loadReviews();
  }, [loadReviews]);

  const handleOpenReport = (review: LocationReviewItem) => {
    if (!isAuthenticated) {
      Alert.alert(
        "Cần đăng nhập",
        "Vui lòng đăng nhập để báo cáo đánh giá vi phạm."
      );
      return;
    }
    setReportTarget(review);
    setReportReason("");
  };

  const handleSubmitReport = async () => {
    if (!reportTarget) return;
    const trimmed = reportReason.trim();
    if (!trimmed) {
      Alert.alert("Thiếu lý do", "Vui lòng nhập lý do báo cáo vi phạm.");
      return;
    }
    setSubmitting(true);
    try {
      await reviewService.reportReview(reportTarget.id, trimmed);
      Alert.alert("Thành công", "Đã gửi báo cáo vi phạm cho quản trị viên.");
      setReportTarget(null);
      setReportReason("");
    } catch (err) {
      Alert.alert(
        "Không thể gửi báo cáo",
        extractApiErrorMessage(err, "Vui lòng thử lại sau.")
      );
    } finally {
      setSubmitting(false);
    }
  };

  const averageRating = data?.averageRating ?? initialAverageRating;
  const breakdown = data?.ratingBreakdown;
  const reviews = data?.items ?? [];

  return (
    <View style={styles.sectionCard}>
      <View style={styles.headerRow}>
        <Text style={styles.sectionHeader}>Đánh giá từ khách hàng</Text>
        <View style={styles.avgRow}>
          <Ionicons name="star" size={16} color={theme.colors.accent} />
          <Text style={styles.avgText}>{Number(averageRating).toFixed(1)}</Text>
          <Text style={styles.totalText}>({data?.total ?? 0})</Text>
        </View>
      </View>

      {breakdown ? (
        <View style={styles.breakdownRow}>
          {[5, 4, 3, 2, 1].map((star) => (
            <View key={star} style={styles.breakdownPill}>
              <Text style={styles.breakdownText}>
                {star}★: {breakdown[String(star)] ?? 0}
              </Text>
            </View>
          ))}
        </View>
      ) : null}

      <View style={styles.filterRow}>
        {STAR_FILTERS.map((star) => {
          const active = ratingFilter === star;
          return (
            <TouchableOpacity
              key={star ?? "all"}
              style={[styles.filterChip, active && styles.filterChipActive]}
              onPress={() => setRatingFilter(star)}
            >
              <Text
                style={[styles.filterText, active && styles.filterTextActive]}
              >
                {star ? `${star} sao` : "Tất cả"}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      {loading ? (
        <ActivityIndicator
          size="small"
          color={theme.colors.primary}
          style={{ marginVertical: theme.spacing.md }}
        />
      ) : reviews.length === 0 ? (
        <Text style={styles.emptyText}>
          Chưa có đánh giá nào cho địa điểm này.
        </Text>
      ) : (
        <View style={styles.list}>
          {reviews.map((review) => (
            <View key={review.id} style={styles.reviewCard}>
              <View style={styles.reviewTop}>
                <Text style={styles.reviewerName}>
                  {review.userFullName || "Khách hàng"}
                </Text>
                <View style={styles.reviewActions}>
                  <Text style={styles.ratingBadge}>★ {review.rating}</Text>
                  <TouchableOpacity
                    accessibilityRole="button"
                    hitSlop={14}
                    accessibilityLabel="Báo cáo đánh giá"
                    onPress={() => handleOpenReport(review)}
                  >
                    <Ionicons
                      name="flag-outline"
                      size={16}
                      color={theme.colors.mutedForeground}
                    />
                  </TouchableOpacity>
                </View>
              </View>
              {review.comment ? (
                <Text style={styles.comment}>{review.comment}</Text>
              ) : null}
              {review.ownerReply ? (
                <View style={styles.replyBox}>
                  <Text style={styles.replyLabel}>
                    Phản hồi của chủ cơ sở
                    {review.repliedAt
                      ? ` · ${formatVnDateTime(review.repliedAt)}`
                      : ""}
                  </Text>
                  <Text style={styles.replyText}>{review.ownerReply}</Text>
                </View>
              ) : null}
            </View>
          ))}
        </View>
      )}

      <Modal
        visible={Boolean(reportTarget)}
        transparent
        animationType="fade"
        onRequestClose={() => setReportTarget(null)}
      >
        <KeyboardAvoidingView style={styles.modalBackdrop} behavior="padding">
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Báo cáo đánh giá vi phạm</Text>
            <TextInput
              style={styles.textArea}
              multiline
              maxLength={500}
              placeholder="Mô tả lý do vi phạm hoặc spam..."
              placeholderTextColor={theme.colors.mutedForeground}
              value={reportReason}
              onChangeText={setReportReason}
            />
            <View style={styles.modalButtons}>
              <TouchableOpacity
                style={styles.cancelBtn}
                onPress={() => setReportTarget(null)}
              >
                <Text style={styles.cancelText}>Hủy</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.submitBtn}
                disabled={submitting}
                onPress={() => void handleSubmitReport()}
              >
                <Text style={styles.submitText}>
                  {submitting ? "Đang gửi..." : "Gửi báo cáo"}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  sectionCard: {
    backgroundColor: theme.colors.surface,
    marginTop: theme.spacing.sm,
    padding: theme.spacing.lg,
    gap: theme.spacing.sm,
  },
  headerRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  sectionHeader: {
    ...theme.typography.h3,
    color: theme.colors.foreground,
  },
  avgRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  avgText: {
    ...theme.typography.body,
    fontWeight: "700",
    color: theme.colors.foreground,
  },
  totalText: {
    ...theme.typography.caption,
    color: theme.colors.mutedForeground,
  },
  breakdownRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 6,
  },
  breakdownPill: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: theme.radius.sm,
    backgroundColor: theme.colors.background,
  },
  breakdownText: {
    ...theme.typography.caption,
    color: theme.colors.foreground,
  },
  filterRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 6,
  },
  filterChip: {
    minHeight: 40,
    justifyContent: "center",
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: theme.radius.full,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  filterChipActive: {
    backgroundColor: theme.colors.primary,
    borderColor: theme.colors.primary,
  },
  filterText: {
    ...theme.typography.caption,
    color: theme.colors.foreground,
  },
  filterTextActive: {
    color: theme.colors.surface,
    fontWeight: "700",
  },
  emptyText: {
    ...theme.typography.caption,
    color: theme.colors.mutedForeground,
    paddingVertical: theme.spacing.sm,
  },
  list: {
    gap: theme.spacing.sm,
  },
  reviewCard: {
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: theme.radius.md,
    padding: theme.spacing.md,
    gap: 6,
  },
  reviewTop: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  reviewerName: {
    ...theme.typography.body,
    fontWeight: "600",
    color: theme.colors.foreground,
  },
  reviewActions: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  ratingBadge: {
    ...theme.typography.caption,
    color: theme.colors.accent,
    fontWeight: "700",
  },
  comment: {
    ...theme.typography.body,
    color: theme.colors.foreground,
  },
  replyBox: {
    marginTop: 4,
    padding: theme.spacing.sm,
    borderRadius: theme.radius.sm,
    backgroundColor: theme.colors.background,
    borderLeftWidth: 3,
    borderLeftColor: theme.colors.primary,
  },
  replyLabel: {
    ...theme.typography.caption,
    color: theme.colors.mutedForeground,
    fontWeight: "600",
  },
  replyText: {
    ...theme.typography.caption,
    color: theme.colors.foreground,
    marginTop: 2,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.45)",
    justifyContent: "center",
    paddingHorizontal: theme.spacing.lg,
  },
  modalCard: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radius.lg,
    padding: theme.spacing.lg,
    gap: theme.spacing.md,
  },
  modalTitle: {
    ...theme.typography.h3,
    color: theme.colors.foreground,
  },
  textArea: {
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: theme.radius.md,
    padding: theme.spacing.md,
    minHeight: 96,
    textAlignVertical: "top",
    color: theme.colors.foreground,
  },
  modalButtons: {
    flexDirection: "row",
    justifyContent: "flex-end",
    gap: theme.spacing.sm,
  },
  cancelBtn: {
    minHeight: 44,
    justifyContent: "center",
    paddingHorizontal: theme.spacing.lg,
    paddingVertical: theme.spacing.sm,
  },
  cancelText: {
    ...theme.typography.body,
    color: theme.colors.mutedForeground,
  },
  submitBtn: {
    minHeight: 44,
    justifyContent: "center",
    backgroundColor: theme.colors.danger,
    paddingHorizontal: theme.spacing.lg,
    paddingVertical: theme.spacing.sm,
    borderRadius: theme.radius.md,
  },
  submitText: {
    ...theme.typography.body,
    color: theme.colors.surface,
    fontWeight: "700",
  },
});
