import React, { useEffect, useRef, useState } from "react";
import { StyleSheet, Text, TextInput, View } from "react-native";
import { theme } from "@/app/theme";
import type { AccountLock, LoginRequest, UnlockRequest } from "@/shared/types";
import { extractApiErrorMessage, isOutcomeUnknown } from "@/shared/utils/apiError";
import { formatVnDateTime } from "@/shared/utils/vnTime";
import { authService } from "../services/authService";
import { AuthButton } from "./AuthButton";

interface BlockedAccountProps {
  credentials: LoginRequest;
  lock: AccountLock;
  /** Signing in again, which is the only way to learn the present state. */
  isChecking: boolean;
  onAsk: () => void;
  onAsked: (request: UnlockRequest) => void;
  onCheck: () => void;
  onLeave: () => void;
}

/** Why the account is locked, and the way to ask for unlocking it. */
export const BlockedAccount: React.FC<BlockedAccountProps> = ({
  credentials,
  lock,
  isChecking,
  onAsk,
  onAsked,
  onCheck,
  onLeave,
}) => {
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [isSending, setIsSending] = useState(false);
  const isSent = useRef(false);

  const request = lock.unlockRequest;
  const isWaiting = request?.status === "PENDING";
  // It arrived even if the answer was lost, so do not offer it again.
  useEffect(() => {
    if (isWaiting) setMessage("");
  }, [isWaiting]);

  // Not a mutation: its cache would hold the password after leaving the screen.
  const ask = async () => {
    if (isSent.current) return;
    const text = message.trim();
    if (!text) {
      setError("Vui lòng nhập lời nhắn.");
      return;
    }
    isSent.current = true;
    setIsSending(true);
    setError("");
    onAsk();
    try {
      const { email, password } = credentials;
      onAsked(await authService.askUnlock({ email, password, message: text }));
    } catch (failure) {
      setError(
        isOutcomeUnknown(failure)
          ? "Chưa rõ kết quả. Hãy bấm Kiểm tra lại trước khi gửi lại."
          : extractApiErrorMessage(failure, "Không gửi được yêu cầu.")
      );
    } finally {
      isSent.current = false;
      setIsSending(false);
    }
  };

  const lockedAt = formatVnDateTime(lock.lockedAt);

  return (
    <View>
      <Text style={styles.email}>{credentials.email}</Text>
      <View
        accessibilityLiveRegion="polite"
        style={[styles.notice, { borderLeftColor: theme.colors.danger }]}
      >
        <Text accessibilityRole="header" style={styles.noticeTitle}>
          {lockedAt ? `Tài khoản bị khóa từ ${lockedAt}` : "Tài khoản đang bị khóa"}
        </Text>
        <Text style={styles.text}>Lý do: {lock.reason || "Không có lý do được lưu"}</Text>
      </View>

      {isWaiting ? (
        <View
          accessibilityLiveRegion="polite"
          style={[styles.notice, { borderLeftColor: theme.colors.primary }]}
        >
          <Text style={styles.noticeTitle}>
            Đang chờ quản trị viên xử lý · gửi {formatVnDateTime(request.createdAt)}
          </Text>
          <Text style={styles.text}>{request.message}</Text>
        </View>
      ) : (
        <>
          {request?.status === "REJECTED" && (
            <View
              accessibilityLiveRegion="polite"
              style={[styles.notice, { borderLeftColor: theme.colors.warning }]}
            >
              <Text style={styles.noticeTitle}>Yêu cầu trước bị từ chối</Text>
              <Text style={styles.text}>Lý do: {request.rejectReason}</Text>
              <Text style={styles.hint}>Bạn đã gửi: {request.message}</Text>
            </View>
          )}
          <Text style={styles.label}>Lời nhắn cho quản trị viên</Text>
          <TextInput
            accessibilityLabel="Lời nhắn cho quản trị viên"
            style={styles.input}
            value={message}
            onChangeText={(text) => {
              setMessage(text);
              if (error) setError("");
            }}
            editable={!isSending}
            multiline
            maxLength={1000}
            placeholder="Nêu những gì bạn đã sửa để được mở khóa"
            placeholderTextColor={theme.colors.mutedForeground}
          />
          <Text style={styles.counter}>{message.length}/1000</Text>
          {Boolean(error) && (
            <Text accessibilityRole="alert" accessibilityLiveRegion="polite" style={styles.error}>
              {error}
            </Text>
          )}
          <AuthButton
            title="Gửi yêu cầu mở khóa"
            onPress={() => void ask()}
            loading={isSending}
            disabled={isChecking}
          />
        </>
      )}

      <Text style={[styles.hint, styles.note]}>
        Kết quả được gửi qua email và hiện ở đây khi bạn đăng nhập lại.
      </Text>
      <AuthButton
        title="Kiểm tra lại"
        variant="outline"
        loading={isChecking}
        disabled={isSending}
        onPress={() => {
          setError("");
          onCheck();
        }}
      />
      <AuthButton
        title="Dùng tài khoản khác"
        variant="secondary"
        disabled={isSending || isChecking}
        onPress={onLeave}
        style={styles.leave}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  email: {
    ...theme.typography.body,
    color: theme.colors.mutedForeground,
    textAlign: "center",
    marginBottom: theme.spacing.md,
  },
  notice: {
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderLeftWidth: 4,
    borderColor: theme.colors.border,
    borderRadius: theme.radius.sm,
    padding: theme.spacing.md,
    marginBottom: theme.spacing.md,
  },
  noticeTitle: {
    ...theme.typography.h3,
    color: theme.colors.foreground,
    marginBottom: theme.spacing.xs,
  },
  text: { ...theme.typography.body, color: theme.colors.foreground },
  hint: { ...theme.typography.body, color: theme.colors.mutedForeground },
  note: { marginVertical: theme.spacing.md },
  label: {
    ...theme.typography.body,
    fontWeight: "600",
    color: theme.colors.foreground,
    marginBottom: theme.spacing.xs,
  },
  input: {
    ...theme.typography.body,
    minHeight: 96,
    textAlignVertical: "top",
    color: theme.colors.foreground,
    backgroundColor: theme.colors.surface,
    borderWidth: 1.5,
    borderColor: theme.colors.border,
    borderRadius: theme.radius.md,
    padding: theme.spacing.md,
  },
  counter: {
    ...theme.typography.caption,
    color: theme.colors.mutedForeground,
    textAlign: "right",
    marginVertical: theme.spacing.xs,
  },
  error: {
    ...theme.typography.body,
    color: theme.colors.danger,
    marginBottom: theme.spacing.sm,
  },
  leave: { marginTop: theme.spacing.sm },
});
