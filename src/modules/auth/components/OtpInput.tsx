import React, { useRef } from "react";
import {
  View,
  TextInput,
  StyleSheet,
  NativeSyntheticEvent,
  TextInputKeyPressEventData,
} from "react-native";
import { theme } from "@/app/theme";

interface OtpInputProps {
  length?: number;
  value: string;
  onChange: (value: string) => void;
  disabled?: boolean;
}

export const OtpInput: React.FC<OtpInputProps> = ({
  length = 6,
  value,
  onChange,
  disabled = false,
}) => {
  const inputRefs = useRef<Array<TextInput | null>>([]);

  const handleChangeText = (text: string, index: number) => {
    // Only accept numeric characters
    const cleanedText = text.replace(/[^0-9]/g, "");

    // Handle pasting multiple digits
    if (cleanedText.length > 1) {
      const newOtp = (value + cleanedText).slice(0, length);
      onChange(newOtp);
      const nextFocus = Math.min(newOtp.length, length - 1);
      inputRefs.current[nextFocus]?.focus();
      return;
    }

    const otpArray = value.split("");
    otpArray[index] = cleanedText;
    const newOtp = otpArray.join("");
    onChange(newOtp);

    // Auto-advance to next input if digit entered
    if (cleanedText && index < length - 1) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  const handleKeyPress = (
    e: NativeSyntheticEvent<TextInputKeyPressEventData>,
    index: number
  ) => {
    if (e.nativeEvent.key === "Backspace" && !value[index] && index > 0) {
      inputRefs.current[index - 1]?.focus();
    }
  };

  return (
    <View style={styles.container}>
      {Array.from({ length }).map((_, index) => {
        const digit = value[index] || "";
        const isFilled = Boolean(digit);

        return (
          <TextInput
            key={index}
            testID={`otp-input-${index}`}
            ref={(ref) => {
              inputRefs.current[index] = ref;
            }}
            style={[
              styles.cell,
              isFilled && styles.cellFilled,
              disabled && styles.cellDisabled,
            ]}
            keyboardType="number-pad"
            maxLength={1}
            value={digit}
            editable={!disabled}
            onChangeText={(text) => handleChangeText(text, index)}
            onKeyPress={(e) => handleKeyPress(e, index)}
            selectTextOnFocus
            textAlign="center"
          />
        );
      })}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    width: "100%",
    marginVertical: theme.spacing.lg,
  },
  cell: {
    width: 48,
    height: 54,
    borderRadius: theme.radius.md,
    backgroundColor: theme.colors.surface,
    borderWidth: 1.5,
    borderColor: theme.colors.border,
    fontSize: 22,
    fontWeight: "700",
    color: theme.colors.foreground,
    ...theme.shadows.card,
  },
  cellFilled: {
    borderColor: theme.colors.primary,
    backgroundColor: theme.colors.surface,
  },
  cellDisabled: {
    opacity: 0.5,
  },
});
