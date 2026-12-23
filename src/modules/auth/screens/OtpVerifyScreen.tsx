import React, { useState, useEffect, useRef } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
} from "react-native";
import { NativeStackScreenProps } from "@react-navigation/native-stack";
import { Ionicons } from "@expo/vector-icons";
import { AuthStackParamList } from "@/app/navigation/types";
import { theme } from "@/app/theme";
import { extractApiErrorMessage } from "@/shared/utils/apiError";
import { OTP_REGEX } from "@/shared/utils/authValidation";
import { OtpInput } from "../components/OtpInput";
import { AuthButton } from "../components/AuthButton";
import {
  useVerifyOtpMutation,
  useVerifyEmailMutation,
  useSendOtpMutation,
} from "../hooks/useAuthMutations";
import { Alert } from "@/shared/components/AppDialog";

type Props = NativeStackScreenProps<AuthStackParamList, "OtpVerify">;

export const OtpVerifyScreen: React.FC<Props> = ({ navigation, route }) => {
  const { email, purpose = "RESET", autoSend = false } = route.params;
  const [otp, setOtp] = useState("");
  const [countdown, setCountdown] = useState(60);
  const [generalError, setGeneralError] = useState("");
  const didAutoSendRef = useRef(false);

  const verifyOtpMutation = useVerifyOtpMutation();
  const verifyEmailMutation = useVerifyEmailMutation();
  const resendOtpMutation = useSendOtpMutation();

  const isVerifying =
    verifyOtpMutation.isPending || verifyEmailMutation.isPending;

  useEffect(() => {
    if (!autoSend || didAutoSendRef.current) return;
    didAutoSendRef.current = true;
    resendOtpMutation.mutate(
      { email, purpose },
      {
        onSuccess: () => {
          setCountdown(60);
        },
        onError: (error: unknown) => {
          setCountdown(0);
          setGeneralError(
            extractApiErrorMessage(
              error,
              "Không thể gửi mã OTP. Vui lòng thử lại sau."
            )
          );
        },
      }
    );
  }, [autoSend, email, purpose, resendOtpMutation]);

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
      { email, purpose },
      {
        onSuccess: () => {
          setCountdown(60);
          setOtp("");
        },
        onError: (error: unknown) => {
          setGeneralError(
            extractApiErrorMessage(
              error,
              "Không thể gửi lại mã OTP. Vui lòng thử lại sau."
            )
          );
        },
      }
    );
  };

  const handleVerify = () => {
    const trimmedOtp = otp.trim();
    if (!OTP_REGEX.test(trimmedOtp)) {
      setGeneralError("Vui lòng nhập đủ 6 chữ số mã OTP");
      return;
    }
    setGeneralError("");

    if (purpose === "REG") {
      verifyEmailMutation.mutate(
        { email, otp: trimmedOtp },
        {
          onSuccess: (data) => {
            Alert.alert(
              "Xác Thực Thành Công",
              data.message ||
                "Email của bạn đã được xác thực. Vui lòng đăng nhập để tiếp tục.",
              [
                {
                  text: "Đăng Nhập",
                  onPress: () => navigation.navigate("SignIn", { email }),
                },
              ]
            );
          },
          onError: (error: unknown) => {
            setGeneralError(
              extractApiErrorMessage(
                error,
                "Mã OTP không chính xác hoặc đã hết hạn"
              )
            );
          },
        }
      );
      return;
    }

    verifyOtpMutation.mutate(
      { email, otp: trimmedOtp, purpose: "RESET" },
      {
        onSuccess: (data) => {
          const token = data.resetToken?.trim();
          if (!token) {
            const msg =
              "Không nhận được mã đặt lại mật khẩu từ máy chủ. Vui lòng thử lại.";
            setGeneralError(msg);
            Alert.alert("Lỗi xác thực", msg);
            return;
          }
          navigation.navigate("ResetPassword", {
            resetToken: token,
            email,
          });
        },
        onError: (error: unknown) => {
          setGeneralError(
            extractApiErrorMessage(
              error,
              "Mã OTP không chính xác hoặc đã hết hạn"
            )
          );
        },
      }
    );
  };

  return (
    <View style={styles.container}>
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
          <Text style={styles.title}>
            {purpose === "REG" ? "Xác Thực Email" : "Xác Thực Mã OTP"}
          </Text>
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
            disabled={isVerifying}
          />

          <View style={styles.resendContainer}>
            {countdown > 0 ? (
              <Text style={styles.countdownText}>
                Gửi lại mã sau{" "}
                <Text style={styles.countdownHighlight}>{countdown}s</Text>
              </Text>
            ) : (
              <TouchableOpacity
                accessibilityRole="button"
                hitSlop={12}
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
            loading={isVerifying}
            disabled={otp.length < 6}
            style={styles.submitButton}
          />
        </View>

        <View style={styles.footer}>
          <TouchableOpacity
            accessibilityRole="button"
            hitSlop={12}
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
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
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
