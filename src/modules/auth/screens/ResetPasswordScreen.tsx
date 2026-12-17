import React, { useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Alert,
} from "react-native";
import { NativeStackScreenProps } from "@react-navigation/native-stack";
import { Ionicons } from "@expo/vector-icons";
import { AuthStackParamList } from "@/app/navigation/types";
import { theme } from "@/app/theme";
import { extractApiErrorMessage } from "@/shared/utils/apiError";
import { isValidPassword } from "@/shared/utils/authValidation";
import { AuthInput } from "../components/AuthInput";
import { AuthButton } from "../components/AuthButton";
import { useResetPasswordMutation } from "../hooks/useAuthMutations";

type Props = NativeStackScreenProps<AuthStackParamList, "ResetPassword">;

export const ResetPasswordScreen: React.FC<Props> = ({ navigation, route }) => {
  const { resetToken, email } = route.params;
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [passwordError, setPasswordError] = useState("");
  const [confirmError, setConfirmError] = useState("");
  const [generalError, setGeneralError] = useState("");

  const resetPasswordMutation = useResetPasswordMutation();

  const validate = (): boolean => {
    let isValid = true;
    setPasswordError("");
    setConfirmError("");
    setGeneralError("");

    if (!password) {
      setPasswordError("Vui lòng nhập mật khẩu mới");
      isValid = false;
    } else if (!isValidPassword(password)) {
      setPasswordError("Mật khẩu phải dài 6–255 ký tự, gồm ít nhất 1 chữ cái và 1 chữ số");
      isValid = false;
    }

    if (!confirmPassword) {
      setConfirmError("Vui lòng xác nhận mật khẩu mới");
      isValid = false;
    } else if (password !== confirmPassword) {
      setConfirmError("Mật khẩu xác nhận không khớp");
      isValid = false;
    }

    return isValid;
  };

  const handleResetPassword = () => {
    if (!validate()) return;

    resetPasswordMutation.mutate(
      {
        resetToken,
        password,
      },
      {
        onSuccess: () => {
          Alert.alert(
            "Thành Công 🎉",
            "Mật khẩu của bạn đã được cập nhật thành công. Vui lòng đăng nhập lại.",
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
              "Đặt lại mật khẩu thất bại. Mã xác thực có thể đã hết hạn."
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
              name="lock-open-outline"
              size={32}
              color={theme.colors.primary}
            />
          </View>
          <Text style={styles.title}>Đặt Lại Mật Khẩu 🔑</Text>
          <Text style={styles.subtitle}>
            Tạo mật khẩu mới an toàn gồm ít nhất 6 ký tự cho tài khoản của bạn.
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
            label="Mật khẩu mới"
            iconName="lock-closed-outline"
            placeholder="Tối thiểu 6 ký tự"
            value={password}
            onChangeText={(text) => {
              setPassword(text);
              if (passwordError) setPasswordError("");
            }}
            isPassword={true}
            autoCapitalize="none"
            error={passwordError}
          />

          <AuthInput
            label="Xác nhận mật khẩu mới"
            iconName="lock-closed-outline"
            placeholder="Nhập lại mật khẩu mới"
            value={confirmPassword}
            onChangeText={(text) => {
              setConfirmPassword(text);
              if (confirmError) setConfirmError("");
            }}
            isPassword={true}
            autoCapitalize="none"
            error={confirmError}
          />

          <AuthButton
            title="Lưu Mật Khẩu Mới"
            onPress={handleResetPassword}
            loading={resetPasswordMutation.isPending}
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
            <Text style={styles.backButtonText}> Hủy & Quay lại</Text>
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
