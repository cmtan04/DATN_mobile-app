import React, { useRef, useState } from "react";
import { ActivityIndicator, Text, TouchableOpacity } from "react-native";
import { theme } from "@/app/theme";
import { useUpdateRefundAccount } from "@/modules/payment/hooks/usePaymentQueries";
import {
  EMPTY_REFUND_ACCOUNT,
  describeFormError,
  toRefundAccount,
  validateRefundAccount,
} from "../utils/refundUtils";
import { BookingSheet, sheetStyles } from "./BookingSheet";
import { RefundAccountFields } from "./RefundAccountFields";
import { Alert } from "@/shared/components/AppDialog";

interface RefundAccountModalProps {
  bookingCode: string;
  reason?: string | null;
  onClose: () => void;
  /** The booking changed, here or elsewhere: reload it. */
  onChanged: () => void;
}

/** Mount it only while open, so no account number outlives the form. */
export const RefundAccountModal: React.FC<RefundAccountModalProps> = ({
  bookingCode,
  reason,
  onClose,
  onChanged,
}) => {
  const [form, setForm] = useState(EMPTY_REFUND_ACCOUNT);
  const [error, setError] = useState<string | null>(null);
  const sending = useRef(false);
  const { mutateAsync, isPending } = useUpdateRefundAccount();

  const handleSubmit = async () => {
    if (sending.current) return;
    const problem = validateRefundAccount(form);
    setError(problem);
    if (problem) return;

    sending.current = true;
    try {
      await mutateAsync({ bookingCode, ...toRefundAccount(form) });
      onClose();
      onChanged();
      Alert.alert("Đã gửi", "Yêu cầu hoàn tiền đang chờ duyệt lại.");
    } catch (err) {
      const { message, isStale } = describeFormError(
        err,
        "Không thể cập nhật tài khoản lúc này."
      );
      if (isStale) {
        onClose();
        onChanged();
        Alert.alert("Không thể cập nhật", message);
      } else {
        setError(message);
      }
    } finally {
      sending.current = false;
    }
  };

  return (
    <BookingSheet visible title="Tài khoản nhận tiền hoàn" onClose={onClose}>
      {reason ? <Text style={sheetStyles.text}>Lý do: {reason}</Text> : null}
      <RefundAccountFields value={form} onChange={setForm} />
      {error ? (
        <Text style={sheetStyles.error} accessibilityRole="alert">
          {error}
        </Text>
      ) : null}
      <TouchableOpacity
        style={sheetStyles.submit}
        disabled={isPending}
        onPress={() => void handleSubmit()}
        accessibilityRole="button"
        accessibilityLabel="Gửi tài khoản nhận tiền"
        accessibilityState={{ disabled: isPending, busy: isPending }}
      >
        {isPending ? (
          <ActivityIndicator color={theme.colors.surface} />
        ) : (
          <Text style={sheetStyles.submitText}>Gửi</Text>
        )}
      </TouchableOpacity>
    </BookingSheet>
  );
};
