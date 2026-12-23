import React, { useState } from "react";
import {
  Modal,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { axiosClient } from "@/shared/api/axiosClient";
import { theme } from "@/app/theme";
import { Alert } from "@/shared/components/AppDialog";

interface ReviewBottomSheetProps {
  visible: boolean;
  locationId: number;
  bookingId?: number;
  onClose: () => void;
  onSubmitted?: () => void;
}

export const ReviewBottomSheet: React.FC<ReviewBottomSheetProps> = ({
  visible,
  locationId,
  bookingId,
  onClose,
  onSubmitted,
}) => {
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async () => {
    setSubmitting(true);
    try {
      await axiosClient.post("/location-reviews", {
        locationId,
        bookingId,
        rating,
        comment: comment.trim(),
      });
      Alert.alert("Cảm ơn bạn", "Đánh giá của bạn đã được ghi nhận.");
      setComment("");
      setRating(5);
      onSubmitted?.();
      onClose();
    } catch {
      Alert.alert("Lỗi", "Không thể gửi đánh giá lúc này.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <View style={styles.sheet}>
          <Text style={styles.title}>Đánh giá trải nghiệm</Text>
          <View style={styles.stars}>
            {[1, 2, 3, 4, 5].map((star) => (
              <TouchableOpacity key={star} onPress={() => setRating(star)}>
                <Ionicons
                  name={star <= rating ? "star" : "star-outline"}
                  size={34}
                  color={star <= rating ? theme.colors.warning : theme.colors.border}
                />
              </TouchableOpacity>
            ))}
          </View>
          <TextInput
            style={styles.input}
            multiline
            numberOfLines={4}
            placeholder="Chia sẻ cảm nhận về phòng ở, vị trí và quy trình check-in..."
            placeholderTextColor={theme.colors.mutedForeground}
            value={comment}
            onChangeText={setComment}
          />
          <View style={styles.actions}>
            <TouchableOpacity style={styles.cancelBtn} onPress={onClose}>
              <Text style={styles.cancelText}>Đóng</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.submitBtn}
              disabled={submitting}
              onPress={handleSubmit}
            >
              <Text style={styles.submitText}>
                {submitting ? "Đang gửi..." : "Gửi đánh giá"}
              </Text>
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
    backgroundColor: "rgba(15, 23, 42, 0.45)",
    justifyContent: "flex-end",
  },
  sheet: {
    backgroundColor: theme.colors.surface,
    borderTopLeftRadius: theme.radius.xl,
    borderTopRightRadius: theme.radius.xl,
    padding: theme.spacing.xl,
    gap: 14,
  },
  title: {
    ...theme.typography.h2,
    color: theme.colors.foreground,
    textAlign: "center",
  },
  stars: {
    flexDirection: "row",
    justifyContent: "center",
    gap: 10,
  },
  input: {
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: theme.radius.md,
    padding: 12,
    minHeight: 96,
    textAlignVertical: "top",
    color: theme.colors.foreground,
    backgroundColor: theme.colors.background,
  },
  actions: {
    flexDirection: "row",
    gap: 12,
  },
  cancelBtn: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: theme.radius.md,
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
    paddingVertical: 12,
    borderRadius: theme.radius.md,
    backgroundColor: theme.colors.primary,
    alignItems: "center",
  },
  submitText: {
    color: "#FFFFFF",
    fontWeight: "700",
  },
});
