import React, { useEffect, useState } from "react";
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
import { isValidEmail } from "@/shared/utils/authValidation";
import { AuthInput } from "../components/AuthInput";
import { AuthButton } from "../components/AuthButton";
import { useLoginMutation } from "../hooks/useAuthMutations";

type Props = NativeStackScreenProps<AuthStackParamList, "SignIn">;

export const SignInScreen: React.FC<Props> = ({ navigation, route }) => {
  const [email, setEmail] = useState(route?.params?.email || "");
  const [password, setPassword] = useState("");
  const [rememberMe, setRememberMe] = useState(true);
  const [emailError, setEmailError] = useState("");
  const [passwordError, setPasswordError] = useState("");
  const [generalError, setGeneralError] = useState("");

  useEffect(() => {
    if (route?.params?.email) {
      setEmail(route.params.email);
    }
  }, [route?.params?.email]);

  const loginMutation = useLoginMutation();

  const validate = (): boolean => {
    let isValid = true;
    setEmailError("");
    setPasswordError("");
    setGeneralError("");

    const trimmedEmail = email.trim();
    if (!trimmedEmail) {
      setEmailError("Vui lòng nhập địa chỉ email");
      isValid = false;
    } else if (!isValidEmail(trimmedEmail)) {
      setEmailError("Địa chỉ email không đúng định dạng");
      isValid = false;
    }

    if (!password) {
      setPasswordError("Vui lòng nhập mật khẩu");
      isValid = false;
    } else if (password.length < 6 || password.length > 255) {
      setPasswordError("Mật khẩu phải từ 6 đến 255 ký tự");
      isValid = false;
    }

    return isValid;
  };

  const handleSignIn = () => {
    if (!validate()) return;

    loginMutation.mutate(
      {
        email: email.trim(),
        password,
        rememberMe,
        audience: "client",
      },
      {
        onSuccess: () => {
          // Leaves every auth screen at once: the one below may be OTP or sign-up
          const app = navigation.getParent();
          if (app?.canGoBack()) app.goBack();
        },
        onError: (error: unknown) => {
          setGeneralError(
            extractApiErrorMessage(
              error,
              "Đăng nhập thất bại. Vui lòng kiểm tra lại thông tin."
            )
          );
        },
      }
    );
  };

  const showVerifyShortcut =
    Boolean(generalError) &&
    /xác thực|chưa xác nhận|unverified|not verified|verify/i.test(
      generalError
    ) &&
    isValidEmail(email);

  return (
    <View style={styles.container}>
      <ScrollView
        contentContainerStyle={styles.scrollContainer}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.header}>
          <View style={styles.logoBadge}>
            <Ionicons name="home" size={28} color={theme.colors.surface} />
          </View>
          <Text style={styles.title}>Chào mừng trở lại! 👋</Text>
          <Text style={styles.subtitle}>
            Đăng nhập để khám phá hàng ngàn homestay và ưu đãi tuyệt vời.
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
            <View style={styles.errorContent}>
              <Text style={styles.errorBannerText}>{generalError}</Text>
              {showVerifyShortcut && (
                <TouchableOpacity
                  accessibilityRole="button"
                  hitSlop={12}
                  onPress={() =>
                    navigation.navigate("OtpVerify", {
                      email: email.trim(),
                      purpose: "REG",
                      autoSend: true,
                    })
                  }
                  style={styles.verifyShortcutBtn}
                >
                  <Text style={styles.verifyShortcutText}>
                    Xác thực email ngay
                  </Text>
                </TouchableOpacity>
              )}
            </View>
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

          <AuthInput
            label="Mật khẩu"
            iconName="lock-closed-outline"
            placeholder="••••••••"
            value={password}
            onChangeText={(text) => {
              setPassword(text);
              if (passwordError) setPasswordError("");
            }}
            isPassword={true}
            autoCapitalize="none"
            error={passwordError}
          />

          <View style={styles.optionsRow}>
            <TouchableOpacity
              accessibilityRole="checkbox"
              accessibilityState={{ checked: rememberMe }}
              hitSlop={{ top: 12, bottom: 12 }}
              style={styles.rememberRow}
              onPress={() => setRememberMe(!rememberMe)}
              activeOpacity={0.7}
            >
              <Ionicons
                name={rememberMe ? "checkbox" : "square-outline"}
                size={20}
                color={
                  rememberMe
                    ? theme.colors.primary
                    : theme.colors.mutedForeground
                }
              />
              <Text style={styles.rememberText}>Ghi nhớ đăng nhập</Text>
            </TouchableOpacity>

            <TouchableOpacity
              accessibilityRole="button"
              hitSlop={12}
              onPress={() => navigation.navigate("ForgotPassword")}
              activeOpacity={0.7}
            >
              <Text style={styles.forgotText}>Quên mật khẩu?</Text>
            </TouchableOpacity>
          </View>

          <AuthButton
            title="Đăng Nhập"
            onPress={handleSignIn}
            loading={loginMutation.isPending}
            style={styles.signInButton}
          />
        </View>

        <View style={styles.footer}>
          <Text style={styles.footerText}>Chưa có tài khoản?</Text>
          <TouchableOpacity
            accessibilityRole="button"
            hitSlop={12}
            onPress={() => navigation.navigate("SignUp")}
            activeOpacity={0.7}
          >
            <Text style={styles.signUpLink}> Đăng ký ngay</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.ownerFooter}>
          <Text style={styles.footerText}>Bạn là đối tác?</Text>
          <TouchableOpacity
            accessibilityRole="button"
            hitSlop={12}
            onPress={() => navigation.navigate("OwnerRegister")}
            activeOpacity={0.7}
          >
            <Text style={styles.ownerLink}> Đăng ký Chủ nhà ngay</Text>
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
    paddingVertical: theme.spacing.xxl,
    justifyContent: "center",
  },
  header: {
    alignItems: "center",
    marginBottom: theme.spacing.xl,
  },
  logoBadge: {
    width: 60,
    height: 60,
    borderRadius: theme.radius.lg,
    backgroundColor: theme.colors.primary,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: theme.spacing.md,
    ...theme.shadows.card,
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
  errorContent: {
    flex: 1,
  },
  errorBannerText: {
    ...theme.typography.caption,
    color: theme.colors.danger,
    fontWeight: "500",
  },
  verifyShortcutBtn: {
    marginTop: 6,
    alignSelf: "flex-start",
  },
  verifyShortcutText: {
    ...theme.typography.caption,
    color: theme.colors.primary,
    fontWeight: "700",
    textDecorationLine: "underline",
  },
  formContainer: {
    width: "100%",
  },
  optionsRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginVertical: theme.spacing.sm,
  },
  rememberRow: {
    flexDirection: "row",
    alignItems: "center",
  },
  rememberText: {
    ...theme.typography.caption,
    color: theme.colors.mutedForeground,
    marginLeft: theme.spacing.xs,
  },
  forgotText: {
    ...theme.typography.caption,
    color: theme.colors.primary,
    fontWeight: "600",
  },
  signInButton: {
    marginTop: theme.spacing.md,
  },
  footer: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    marginTop: theme.spacing.xxxl,
  },
  footerText: {
    ...theme.typography.body,
    color: theme.colors.mutedForeground,
  },
  signUpLink: {
    ...theme.typography.body,
    color: theme.colors.accent,
    fontWeight: "700",
  },
  ownerFooter: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    marginTop: theme.spacing.sm,
  },
  ownerLink: {
    ...theme.typography.caption,
    color: theme.colors.primary,
    fontWeight: "700",
  },
});
