import React, { useRef, useState } from "react";
import {
  ActivityIndicator,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { theme } from "@/app/theme";
import { useAuthStore } from "@/shared/stores/authStore";
import { extractApiErrorMessage } from "@/shared/utils/apiError";
import { formatVnDateTime } from "@/shared/utils/vnTime";
import { useAskQuestion, useLocationQuestions } from "../hooks/useQuestionQueries";

interface LocationQuestionsSectionProps {
  locationId: number;
  isOwner: boolean;
  onSignIn: () => void;
}

export const LocationQuestionsSection: React.FC<LocationQuestionsSectionProps> = ({
  locationId,
  isOwner,
  onSignIn,
}) => {
  const { user, isAuthenticated } = useAuthStore();
  const list = useLocationQuestions(locationId, user?.id ?? null);
  const ask = useAskQuestion(locationId);
  const [content, setContent] = useState("");
  const [error, setError] = useState<string | null>(null);
  const sending = useRef(false);

  // A new question shifts the pages, so the same one can come back twice.
  const questions = [
    ...new Map(
      (list.data?.pages ?? []).flatMap((page) => page.data).map((q) => [q.id, q])
    ).values(),
  ];

  const handleSubmit = async () => {
    const trimmed = content.trim();
    if (!trimmed || sending.current) return;
    sending.current = true;
    setError(null);
    try {
      await ask.mutateAsync(trimmed);
      setContent("");
    } catch (err) {
      setError(extractApiErrorMessage(err, "Không thể gửi câu hỏi lúc này."));
    } finally {
      sending.current = false;
    }
  };

  return (
    <View style={styles.card}>
      <Text style={styles.header} accessibilityRole="header">
        Hỏi đáp với chủ phòng
      </Text>

      {isOwner ? null : isAuthenticated ? (
        <View style={styles.form}>
          <TextInput
            style={styles.input}
            multiline
            maxLength={500}
            placeholder="Bạn muốn hỏi gì về chỗ ở này?"
            accessibilityLabel="Nội dung câu hỏi"
            placeholderTextColor={theme.colors.mutedForeground}
            value={content}
            onChangeText={setContent}
          />
          <Text style={styles.hint}>
            Câu hỏi được hiện công khai. Không ghi số điện thoại, email hoặc liên kết.
          </Text>
          {error ? (
            <Text style={styles.error} accessibilityRole="alert">
              {error}
            </Text>
          ) : null}
          <TouchableOpacity
            style={[styles.submit, !content.trim() && styles.submitDisabled]}
            disabled={!content.trim() || ask.isPending}
            onPress={() => void handleSubmit()}
            accessibilityRole="button"
            accessibilityLabel="Gửi câu hỏi"
            accessibilityState={{ disabled: !content.trim() || ask.isPending }}
          >
            <Text style={styles.submitText}>
              {ask.isPending ? "Đang gửi..." : "Gửi câu hỏi"}
            </Text>
          </TouchableOpacity>
        </View>
      ) : (
        <LinkButton label="Đăng nhập để đặt câu hỏi" onPress={onSignIn} />
      )}

      {questions.map((q) => (
        <View key={q.id} style={styles.item}>
          <Text style={styles.asker}>
            {q.isMine ? "Câu hỏi của bạn" : q.asker.fullName || "Khách hàng"}
          </Text>
          <Text style={styles.text}>{q.content}</Text>
          <Text style={styles.hint}>{formatVnDateTime(q.createdAt)}</Text>
          {q.answer ? (
            <View style={styles.answer}>
              <Text style={styles.asker}>Chủ phòng trả lời</Text>
              <Text style={styles.text}>{q.answer}</Text>
              <Text style={styles.hint}>{formatVnDateTime(q.answeredAt)}</Text>
            </View>
          ) : (
            <Text style={styles.hint}>Đang chờ chủ phòng trả lời</Text>
          )}
        </View>
      ))}

      {list.isFetching && !list.isRefetching ? (
        <ActivityIndicator color={theme.colors.primary} />
      ) : list.isError ? (
        <>
          <Text style={styles.error}>Không tải được câu hỏi.</Text>
          <LinkButton
            label="Thử lại"
            accessibilityLabel="Tải lại câu hỏi"
            onPress={() =>
              void (list.isFetchNextPageError ? list.fetchNextPage() : list.refetch())
            }
          />
        </>
      ) : list.hasNextPage ? (
        <LinkButton label="Xem thêm câu hỏi" onPress={() => void list.fetchNextPage()} />
      ) : list.data && questions.length === 0 ? (
        <Text style={styles.hint}>Chưa có câu hỏi nào.</Text>
      ) : null}
    </View>
  );
};

const LinkButton: React.FC<{
  label: string;
  accessibilityLabel?: string;
  onPress: () => void;
}> = ({ label, accessibilityLabel, onPress }) => (
  <TouchableOpacity
    style={styles.link}
    onPress={onPress}
    accessibilityRole="button"
    accessibilityLabel={accessibilityLabel ?? label}
  >
    <Text style={styles.linkText}>{label}</Text>
  </TouchableOpacity>
);

const styles = StyleSheet.create({
  card: {
    backgroundColor: theme.colors.surface,
    padding: theme.spacing.lg,
    marginTop: theme.spacing.sm,
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: theme.colors.border,
    gap: theme.spacing.md,
  },
  header: { ...theme.typography.h3, color: theme.colors.foreground },
  form: { gap: theme.spacing.sm },
  input: {
    minHeight: 72,
    textAlignVertical: "top",
    backgroundColor: theme.colors.background,
    borderRadius: theme.radius.md,
    borderWidth: 1,
    borderColor: theme.colors.border,
    padding: theme.spacing.md,
    ...theme.typography.body,
    color: theme.colors.foreground,
  },
  hint: { ...theme.typography.caption, color: theme.colors.mutedForeground },
  error: { ...theme.typography.body, color: theme.colors.danger },
  submit: {
    minHeight: 44,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: theme.radius.md,
    backgroundColor: theme.colors.primary,
  },
  submitDisabled: { opacity: 0.5 },
  submitText: {
    ...theme.typography.body,
    color: theme.colors.surface,
    fontWeight: "700",
  },
  item: {
    gap: theme.spacing.xs,
    paddingTop: theme.spacing.md,
    borderTopWidth: 1,
    borderTopColor: theme.colors.border,
  },
  asker: {
    ...theme.typography.body,
    color: theme.colors.foreground,
    fontWeight: "700",
  },
  text: { ...theme.typography.body, color: theme.colors.foreground },
  answer: {
    gap: theme.spacing.xs,
    padding: theme.spacing.md,
    borderRadius: theme.radius.md,
    backgroundColor: theme.colors.secondary,
  },
  link: { minHeight: 44, justifyContent: "center", alignSelf: "flex-start" },
  linkText: {
    ...theme.typography.body,
    color: theme.colors.primary,
    fontWeight: "700",
    textDecorationLine: "underline",
  },
});
