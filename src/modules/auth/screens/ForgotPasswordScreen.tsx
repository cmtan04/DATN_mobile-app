import React, { useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
} from "react-native";
import { NativeStackScreenProps } from "@react-navigation/native-stack";
import { Ionicons } from "@expo/vector-icons";
import { AuthStackParamList } from "@/app/navigation/types";
import { theme } from "@/app/theme";
import { extractApiErrorMessage } from "@/shared/utils/apiError";
import { isValidEmail } from "@/shared/utils/authValidation";
import { AuthInput } from "../components/AuthInput";
import { AuthButton } from "../components/AuthButton";
import { useSendOtpMutation } from "../hooks/useAuthMutations";

type Props = NativeStackScreenProps<AuthStackParamList, "ForgotPassword">;

export const ForgotPasswordScreen: React.FC<Props> = ({ navigation }) => {
  const [email, setEmail] = useState("");
  const [emailError, setEmailError] = useState("");
  const [generalError, setGeneralError] = useState("");

  const sendOtpMutation = useSendOtpMutation();

  const validate = (): boolean => {
    setEmailError("");
    setGeneralError("");

    const trimmedEmail = email.trim();
    if (!trimmedEmail) {
      setEmailError("Vui lòng nhập địa chỉ email");
      return false;
    }
    if (!isValidEmail(trimmedEmail)) {
      setEmailError("Địa chỉ email không đúng định dạng");
      return false;
    }
    return true;
  };

  const handleSendOtp = () => {
    if (!validate()) return;

    const trimmedEmail = email.trim();
    sendOtpMutation.mutate(
      { email: trimmedEmail, purpose: "RESET" },
      {
        onSuccess: () => {
          navigation.navigate("OtpVerify", {
            email: trimmedEmail,
            purpose: "RESET",
          });
        },
        onError: (error: unknown) => {
          setGeneralError(
            extractApiErrorMessage(
              error,
              "Không thể gửi mã OTP. Vui lòng kiểm tra lại email."
            )
          );
        },
      }
    );
  };

  return (
    <KeyboardAvoidingView
      style={styles.keyboardContainer}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <ScrollView
        contentContainerStyle={styles.scrollContainer}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.header}>
          <View style={styles.iconBadge}>
            <Ionicons
              name="key-outline"
              size={32}
              color={theme.colors.primary}
            />
          </View>
          <Text style={styles.title}>Quên Mật Khẩu? 🔐</Text>
          <Text style={styles.subtitle}>
            Nhập email của bạn và chúng tôi sẽ gửi mã OTP gồm 6 chữ số để đặt lại
            mật khẩu.
          </Text>
        </View>

        {Boolean(generalError) && (
          <View style={styles.errorBanner}>
            <Ionicons
              name="alert-circle-outline"
              size={18}
              color={theme.colors.danger}
              style={styles.errorIcon}
            />
            <Text style={styles.errorBannerText}>{generalError}</Text>
          </View>
        )}

        <View style={styles.formContainer}>
          <AuthInput
            label="Địa chỉ Email"
            iconName="mail-outline"
            placeholder="nhap.email@example.com"
            value={email}
            onChangeText={(text) => {
              setEmail(text);
              if (emailError) setEmailError("");
            }}
            keyboardType="email-address"
            autoCapitalize="none"
            autoCorrect={false}
            error={emailError}
          />

          <AuthButton
            title="Gửi Mã Xác Nhận"
            onPress={handleSendOtp}
            loading={sendOtpMutation.isPending}
            style={styles.submitButton}
          />
        </View>

        <View style={styles.footer}>
          <TouchableOpacity
            style={styles.backButton}
            onPress={() => navigation.navigate("SignIn")}
            activeOpacity={0.7}
          >
            <Ionicons
              name="arrow-back"
              size={18}
              color={theme.colors.mutedForeground}
            />
            <Text style={styles.backButtonText}> Quay lại Đăng nhập</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  keyboardContainer: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },
  scrollContainer: {
    flexGrow: 1,
    paddingHorizontal: theme.spacing.xl,
    paddingVertical: theme.spacing.xxxl,
    justifyContent: "center",
  },
  header: {
    alignItems: "center",
    marginBottom: theme.spacing.xl,
  },
  iconBadge: {
    width: 64,
    height: 64,
    borderRadius: theme.radius.xl,
    backgroundColor: theme.colors.secondary,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: theme.spacing.md,
  },
  title: {
    ...theme.typography.h1,
    color: theme.colors.foreground,
    marginBottom: theme.spacing.xs,
    textAlign: "center",
  },
  subtitle: {
    ...theme.typography.body,
    color: theme.colors.mutedForeground,
    textAlign: "center",
    paddingHorizontal: theme.spacing.md,
  },
  errorBanner: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(212, 24, 61, 0.08)",
    borderWidth: 1,
    borderColor: "rgba(212, 24, 61, 0.2)",
    borderRadius: theme.radius.md,
    padding: theme.spacing.md,
    marginBottom: theme.spacing.md,
  },
  errorIcon: {
    marginRight: theme.spacing.sm,
  },
  errorBannerText: {
    ...theme.typography.caption,
    color: theme.colors.danger,
    flex: 1,
    fontWeight: "500",
  },
  formContainer: {
    width: "100%",
  },
  submitButton: {
    marginTop: theme.spacing.md,
  },
  footer: {
    alignItems: "center",
    marginTop: theme.spacing.xxxl,
  },
  backButton: {
    flexDirection: "row",
    alignItems: "center",
  },
  backButtonText: {
    ...theme.typography.body,
    color: theme.colors.mutedForeground,
    fontWeight: "600",
  },
});
