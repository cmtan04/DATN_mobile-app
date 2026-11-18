import React from "react";
import {
  ActivityIndicator,
  Alert,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { theme } from "@/app/theme";
import { useAuthStore } from "@/shared/stores/authStore";
import { useOwnerRequest } from "../hooks/useUserQueries";

const REQUEST_STATUS_MAP: Record<
  number,
  { label: string; color: string; desc: string }
> = {
  0: {
    label: "Chưa đăng ký",
    color: theme.colors.mutedForeground,
    desc: "Gửi yêu cầu để nâng cấp tài khoản thành Chủ nhà và đăng tải homestay của bạn.",
  },
  1: {
    label: "Đang chờ duyệt",
    color: theme.colors.warning,
    desc: "Hồ sơ của bạn đang được Ban quản trị xét duyệt.",
  },
  2: {
    label: "Đã phê duyệt",
    color: theme.colors.success,
    desc: "Bạn đã là Chủ nhà chính thức. Hãy truy cập Web CMS để quản lý cơ sở lưu trú.",
  },
  3: {
    label: "Bị từ chối",
    color: theme.colors.danger,
    desc: "Yêu cầu trước đó chưa đạt yêu cầu. Vui lòng liên hệ hỗ trợ hoặc gửi lại.",
  },
};

export const OwnerRequestScreen: React.FC = () => {
  const user = useAuthStore((s) => s.user);
  const ownerRequest = useOwnerRequest();

  const statusCode = user?.ownerRequestStatus ?? 0;
  const meta = REQUEST_STATUS_MAP[statusCode] || REQUEST_STATUS_MAP[0];

  const handleSubmit = async () => {
    try {
      const res = await ownerRequest.mutateAsync();
      Alert.alert(
        "Đã gửi yêu cầu",
        res.message || "Yêu cầu của bạn đã được gửi tới Ban quản trị."
      );
    } catch (err: unknown) {
      const status = (err as { response?: { status?: number } })?.response
        ?.status;
      if (status === 404) {
        Alert.alert(
          "Đang bảo trì",
          "Tính năng đăng ký Chủ nhà trên API hiện đang tạm bảo trì. Vui lòng liên hệ bộ phận hỗ trợ."
        );
        return;
      }
      const msg =
        (err as { response?: { data?: { message?: string } } })?.response?.data
          ?.message || "Không thể gửi yêu cầu lúc này.";
      Alert.alert("Lỗi", msg);
    }
  };

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
    >
      <View style={styles.heroCard}>
        <Ionicons
          name="business-outline"
          size={48}
          color={theme.colors.primary}
        />
        <Text style={styles.title}>Trở thành Đối tác Chủ nhà</Text>
        <Text style={styles.subtitle}>
          Tiếp cận hàng nghìn khách du lịch mỗi tháng, quản lý lịch đặt phòng
          thông minh và thanh toán VietQR tự động.
        </Text>
      </View>

      <View style={styles.statusCard}>
        <Text style={styles.statusLabel}>Trạng thái hiện tại</Text>
        <Text style={[styles.statusValue, { color: meta.color }]}>
          {meta.label}
        </Text>
        <Text style={styles.statusDesc}>{meta.desc}</Text>
      </View>

      {(statusCode === 0 || statusCode === 3) && (
        <TouchableOpacity
          style={[
            styles.submitBtn,
            ownerRequest.isPending && styles.btnDisabled,
          ]}
          disabled={ownerRequest.isPending}
          onPress={handleSubmit}
        >
          {ownerRequest.isPending ? (
            <ActivityIndicator color={theme.colors.surface} />
          ) : (
            <Text style={styles.submitBtnText}>Gửi yêu cầu xét duyệt</Text>
          )}
        </TouchableOpacity>
      )}
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },
  content: {
    padding: theme.spacing.lg,
    gap: theme.spacing.lg,
  },
  heroCard: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radius.xl,
    padding: theme.spacing.xl,
    alignItems: "center",
    ...theme.shadows.card,
  },
  title: {
    ...theme.typography.h2,
    color: theme.colors.foreground,
    marginTop: theme.spacing.md,
    textAlign: "center",
  },
  subtitle: {
    ...theme.typography.body,
    color: theme.colors.mutedForeground,
    textAlign: "center",
    marginTop: theme.spacing.sm,
  },
  statusCard: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radius.lg,
    padding: theme.spacing.lg,
    ...theme.shadows.card,
  },
  statusLabel: {
    ...theme.typography.caption,
    color: theme.colors.mutedForeground,
  },
  statusValue: {
    ...theme.typography.h3,
    marginTop: 4,
  },
  statusDesc: {
    ...theme.typography.body,
    color: theme.colors.foreground,
    marginTop: theme.spacing.xs,
  },
  submitBtn: {
    backgroundColor: theme.colors.primary,
    borderRadius: theme.radius.md,
    paddingVertical: 14,
    alignItems: "center",
  },
  btnDisabled: {
    opacity: 0.5,
  },
  submitBtnText: {
    ...theme.typography.bodyLarge,
    color: theme.colors.surface,
    fontWeight: "700",
  },
});
