import React, { useState, useEffect } from "react";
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
import { OtpInput } from "../components/OtpInput";
import { AuthButton } from "../components/AuthButton";
import {
  useVerifyOtpMutation,
  useSendOtpMutation,
} from "../hooks/useAuthMutations";

type Props = NativeStackScreenProps<AuthStackParamList, "OtpVerify">;

export const OtpVerifyScreen: React.FC<Props> = ({ navigation, route }) => {
  const { email } = route.params;
  const [otp, setOtp] = useState("");
  const [countdown, setCountdown] = useState(60);
  const [generalError, setGeneralError] = useState("");

  const verifyOtpMutation = useVerifyOtpMutation();
  const resendOtpMutation = useSendOtpMutation();

  useEffect(() => {
    if (countdown <= 0) return;
    const timer = setInterval(() => {
      setCountdown((prev) => prev - 1);
    }, 1000);
    return () => clearInterval(timer);
  }, [countdown]);

  const handleResendOtp = () => {
    if (countdown > 0) return;
    setGeneralError("");

    resendOtpMutation.mutate(
      { email },
      {
        onSuccess: () => {
          setCountdown(60);
          setOtp("");
        },
        onError: (error: any) => {
          const apiMessage =
            error?.response?.data?.message ||
            error?.message ||
            "Không thể gửi lại mã OTP. Vui lòng thử lại sau.";
          setGeneralError(
            Array.isArray(apiMessage) ? apiMessage.join(", ") : apiMessage
          );
        },
      }
    );
  };

  const handleVerify = () => {
    if (otp.length < 6) {
      setGeneralError("Vui lòng nhập đủ 6 chữ số mã OTP");
      return;
    }
    setGeneralError("");

    verifyOtpMutation.mutate(
      { email, otp },
      {
        onSuccess: (data) => {
          const token = data.resetToken || "token-placeholder";
          navigation.navigate("ResetPassword", {
            resetToken: token,
            email,
          });
        },
        onError: (error: any) => {
          const apiMessage =
            error?.response?.data?.message ||
            error?.message ||
            "Mã OTP không chính xác hoặc đã hết hạn";
          setGeneralError(
            Array.isArray(apiMessage) ? apiMessage.join(", ") : apiMessage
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
              name="shield-checkmark-outline"
              size={32}
              color={theme.colors.primary}
            />
          </View>
          <Text style={styles.title}>Xác Thực Mã OTP 📩</Text>
          <Text style={styles.subtitle}>
            Chúng tôi đã gửi mã xác nhận 6 số đến email{"\n"}
            <Text style={styles.emailHighlight}>{email}</Text>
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
          <OtpInput
            value={otp}
            onChange={(val) => {
              setOtp(val);
              if (generalError) setGeneralError("");
            }}
            disabled={verifyOtpMutation.isPending}
          />

          <View style={styles.resendContainer}>
            {countdown > 0 ? (
              <Text style={styles.countdownText}>
                Gửi lại mã sau{" "}
                <Text style={styles.countdownHighlight}>{countdown}s</Text>
              </Text>
            ) : (
              <TouchableOpacity
                onPress={handleResendOtp}
                disabled={resendOtpMutation.isPending}
                activeOpacity={0.7}
              >
                <Text style={styles.resendLink}>
                  {resendOtpMutation.isPending
                    ? "Đang gửi lại..."
                    : "Gửi lại mã OTP"}
                </Text>
              </TouchableOpacity>
            )}
          </View>

          <AuthButton
            title="Xác Thực OTP"
            onPress={handleVerify}
            loading={verifyOtpMutation.isPending}
            disabled={otp.length < 6}
            style={styles.submitButton}
          />
        </View>

        <View style={styles.footer}>
          <TouchableOpacity
            style={styles.backButton}
            onPress={() => navigation.goBack()}
            activeOpacity={0.7}
          >
            <Ionicons
              name="arrow-back"
              size={18}
              color={theme.colors.mutedForeground}
            />
            <Text style={styles.backButtonText}> Đổi email khác</Text>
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
    marginBottom: theme.spacing.lg,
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
    lineHeight: 22,
  },
  emailHighlight: {
    color: theme.colors.foreground,
    fontWeight: "700",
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
  resendContainer: {
    alignItems: "center",
    marginBottom: theme.spacing.xl,
  },
  countdownText: {
    ...theme.typography.body,
    color: theme.colors.mutedForeground,
  },
  countdownHighlight: {
    color: theme.colors.primary,
    fontWeight: "700",
  },
  resendLink: {
    ...theme.typography.body,
    color: theme.colors.accent,
    fontWeight: "700",
  },
  submitButton: {
    marginTop: theme.spacing.sm,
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
