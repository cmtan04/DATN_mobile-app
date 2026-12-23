import React, { useRef, useState } from "react";
import {
  ActivityIndicator,
  Text,
  TextInput,
  TouchableOpacity,
} from "react-native";
import { theme } from "@/app/theme";
import { useClaimArrival } from "../hooks/useBookingQueries";
import { describeFormError } from "../utils/refundUtils";
import { BookingSheet, sheetStyles } from "./BookingSheet";
import { Alert } from "@/shared/components/AppDialog";

interface ArrivalClaimModalProps {
  bookingCode: string;
  onClose: () => void;
  /** The booking changed, here or elsewhere: reload it. */
  onChanged: () => void;
}

export const ArrivalClaimModal: React.FC<ArrivalClaimModalProps> = ({
  bookingCode,
  onClose,
  onChanged,
}) => {
  const [note, setNote] = useState("");
  const [error, setError] = useState<string | null>(null);
  const sending = useRef(false);
  const { mutateAsync, isPending } = useClaimArrival();

  const handleSubmit = async () => {
    if (sending.current) return;
    const trimmed = note.trim();
    setError(trimmed ? null : "Vui lòng mô tả việc bạn đã đến.");
    if (!trimmed) return;

    sending.current = true;
    try {
      await mutateAsync({ bookingCode, note: trimmed });
      onClose();
      onChanged();
      Alert.alert("Đã gửi", "Quản trị viên sẽ xem xét phản hồi của bạn.");
    } catch (err) {
      const { message, isStale } = describeFormError(
        err,
        "Không thể gửi phản hồi lúc này."
      );
      if (isStale) {
        onClose();
        onChanged();
        Alert.alert("Không thể gửi phản hồi", message);
      } else {
        setError(message);
      }
    } finally {
      sending.current = false;
    }
  };

  return (
    <BookingSheet visible title="Phản hồi: Tôi đã đến" onClose={onClose}>
      <Text style={sheetStyles.text}>
        Cho biết bạn đến lúc nào và đã gặp ai. Quản trị viên sẽ dựa vào đó để kết luận.
      </Text>
      <TextInput
        style={[sheetStyles.input, { minHeight: 96, textAlignVertical: "top" }]}
        multiline
        maxLength={500}
        placeholder="Ví dụ: tôi đến lúc 15:00, lễ tân báo hết phòng"
        accessibilityLabel="Mô tả việc bạn đã đến"
        placeholderTextColor={theme.colors.mutedForeground}
        value={note}
        onChangeText={setNote}
      />
      <Text style={sheetStyles.hint}>{note.length}/500</Text>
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
        accessibilityLabel="Gửi phản hồi đã đến"
        accessibilityState={{ disabled: isPending, busy: isPending }}
      >
        {isPending ? (
          <ActivityIndicator color={theme.colors.surface} />
        ) : (
          <Text style={sheetStyles.submitText}>Gửi phản hồi</Text>
        )}
      </TouchableOpacity>
    </BookingSheet>
  );
};
