import React, { useState } from "react";
import {
  Modal,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { axiosClient } from "@/shared/api/axiosClient";
import { theme } from "@/app/theme";
import { Alert } from "@/shared/components/AppDialog";

const REASONS = [
  { key: "SPAM", label: "Spam / quảng cáo" },
  { key: "OFFENSIVE", label: "Ngôn từ xúc phạm" },
  { key: "FAKE", label: "Nội dung sai sự thật" },
  { key: "OTHER", label: "Lý do khác" },
];

interface ReportReviewModalProps {
  visible: boolean;
  reviewId: number | null;
  onClose: () => void;
}

export const ReportReviewModal: React.FC<ReportReviewModalProps> = ({
  visible,
  reviewId,
  onClose,
}) => {
  const [reason, setReason] = useState("SPAM");
  const [note, setNote] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleReport = async () => {
    if (!reviewId) return;
    setSubmitting(true);
    try {
      await axiosClient.post(`/location-reviews/${reviewId}/report`, {
        reason,
        note: note.trim() || undefined,
      });
      Alert.alert("Đã gửi", "Báo cáo đánh giá vi phạm đã được chuyển tới Quản trị viên.");
      setNote("");
      onClose();
    } catch {
      Alert.alert("Lỗi", "Không thể gửi báo cáo. Vui lòng thử lại.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <View style={styles.card}>
          <Text style={styles.title}>Báo cáo đánh giá vi phạm</Text>
          {REASONS.map((item) => (
            <TouchableOpacity
              key={item.key}
              style={[styles.option, reason === item.key && styles.optionActive]}
              onPress={() => setReason(item.key)}
            >
              <Text style={styles.optionText}>{item.label}</Text>
            </TouchableOpacity>
          ))}
          <TextInput
            style={styles.input}
            placeholder="Ghi chú thêm (tùy chọn)..."
            placeholderTextColor={theme.colors.mutedForeground}
            value={note}
            onChangeText={setNote}
          />
          <View style={styles.actions}>
            <TouchableOpacity style={styles.cancelBtn} onPress={onClose}>
              <Text style={styles.cancelText}>Hủy</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.submitBtn}
              disabled={submitting}
              onPress={handleReport}
            >
              <Text style={styles.submitText}>Gửi báo cáo</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: "rgba(15, 23, 42, 0.5)",
    justifyContent: "center",
    padding: 20,
  },
  card: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radius.lg,
    padding: 18,
    gap: 10,
  },
  title: {
    ...theme.typography.h3,
    color: theme.colors.foreground,
    marginBottom: 4,
  },
  option: {
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: theme.radius.sm,
    paddingVertical: 10,
    paddingHorizontal: 12,
  },
  optionActive: {
    borderColor: theme.colors.danger,
    backgroundColor: "#FEF2F2",
  },
  optionText: {
    color: theme.colors.foreground,
    fontWeight: "500",
  },
  input: {
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: theme.radius.sm,
    padding: 10,
    color: theme.colors.foreground,
  },
  actions: {
    flexDirection: "row",
    gap: 10,
    marginTop: 6,
  },
  cancelBtn: {
    flex: 1,
    paddingVertical: 11,
    borderRadius: theme.radius.sm,
    borderWidth: 1,
    borderColor: theme.colors.border,
    alignItems: "center",
  },
  cancelText: {
    color: theme.colors.mutedForeground,
    fontWeight: "600",
  },
  submitBtn: {
    flex: 1,
    paddingVertical: 11,
    borderRadius: theme.radius.sm,
    backgroundColor: theme.colors.danger,
    alignItems: "center",
  },
  submitText: {
    color: "#FFFFFF",
    fontWeight: "700",
  },
});
