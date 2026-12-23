import React, { useState } from "react";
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
import {
  isValidEmail,
  isValidPassword,
  isValidPhoneNumber,
} from "@/shared/utils/authValidation";
import { AuthInput } from "../components/AuthInput";
import { AuthButton } from "../components/AuthButton";
import { useRegisterMutation } from "../hooks/useAuthMutations";

type Props = NativeStackScreenProps<AuthStackParamList, "SignUp">;

export const SignUpScreen: React.FC<Props> = ({ navigation }) => {
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phoneNumber, setPhoneNumber] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [termsAccepted, setTermsAccepted] = useState(false);

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [generalError, setGeneralError] = useState("");

  const registerMutation = useRegisterMutation();

  const validate = (): boolean => {
    const newErrors: Record<string, string> = {};
    setGeneralError("");

    const trimmedFullName = fullName.trim();
    if (!trimmedFullName) {
      newErrors.fullName = "Vui lòng nhập họ và tên";
    } else if (trimmedFullName.length > 255) {
      newErrors.fullName = "Họ và tên tối đa 255 ký tự";
    }

    const trimmedEmail = email.trim();
    if (!trimmedEmail) {
      newErrors.email = "Vui lòng nhập địa chỉ email";
    } else if (!isValidEmail(trimmedEmail)) {
      newErrors.email = "Địa chỉ email không đúng định dạng";
    }

    const trimmedPhone = phoneNumber.trim();
    if (!trimmedPhone) {
      newErrors.phoneNumber = "Vui lòng nhập số điện thoại";
    } else if (!isValidPhoneNumber(trimmedPhone)) {
      newErrors.phoneNumber = "Số điện thoại Việt Nam không hợp lệ (bắt đầu bằng 0 hoặc +84)";
    }

    if (!password) {
      newErrors.password = "Vui lòng nhập mật khẩu";
    } else if (!isValidPassword(password)) {
      newErrors.password = "Mật khẩu phải dài 6–255 ký tự, gồm ít nhất 1 chữ cái và 1 chữ số";
    }

    if (!confirmPassword) {
      newErrors.confirmPassword = "Vui lòng xác nhận mật khẩu";
    } else if (password !== confirmPassword) {
      newErrors.confirmPassword = "Mật khẩu xác nhận không khớp";
    }

    if (!termsAccepted) {
      newErrors.terms = "Bạn cần đồng ý với Điều khoản dịch vụ";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSignUp = () => {
    if (!validate()) return;

    const trimmedEmail = email.trim();
    registerMutation.mutate(
      {
        fullName: fullName.trim(),
        email: trimmedEmail,
        phoneNumber: phoneNumber.trim(),
        password,
      },
      {
        onSuccess: () => {
          navigation.navigate("OtpVerify", {
            email: trimmedEmail,
            purpose: "REG",
          });
        },
        onError: (error: unknown) => {
          setGeneralError(
            extractApiErrorMessage(
              error,
              "Đăng ký thất bại. Vui lòng thử lại."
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
          <Text style={styles.title}>Tạo Tài Khoản Mới</Text>
          <Text style={styles.subtitle}>
            Trải nghiệm đặt homestay nhanh chóng, an toàn và tiện lợi.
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
            label="Họ và tên"
            iconName="person-outline"
            placeholder="Ví dụ: Nguyễn Văn A"
            value={fullName}
            onChangeText={(text) => {
              setFullName(text);
              if (errors.fullName) setErrors({ ...errors, fullName: "" });
            }}
            error={errors.fullName}
          />

          <AuthInput
            label="Địa chỉ Email"
            iconName="mail-outline"
            placeholder="nhap.email@example.com"
            value={email}
            onChangeText={(text) => {
              setEmail(text);
              if (errors.email) setErrors({ ...errors, email: "" });
            }}
            keyboardType="email-address"
            autoCapitalize="none"
            autoCorrect={false}
            error={errors.email}
          />

          <AuthInput
            label="Số điện thoại"
            iconName="call-outline"
            placeholder="0912345678"
            value={phoneNumber}
            onChangeText={(text) => {
              setPhoneNumber(text);
              if (errors.phoneNumber) setErrors({ ...errors, phoneNumber: "" });
            }}
            keyboardType="phone-pad"
            error={errors.phoneNumber}
          />

          <AuthInput
            label="Mật khẩu"
            iconName="lock-closed-outline"
            placeholder="Tối thiểu 6 ký tự"
            value={password}
            onChangeText={(text) => {
              setPassword(text);
              if (errors.password) setErrors({ ...errors, password: "" });
            }}
            isPassword={true}
            autoCapitalize="none"
            error={errors.password}
          />

          <AuthInput
            label="Xác nhận mật khẩu"
            iconName="lock-closed-outline"
            placeholder="Nhập lại mật khẩu"
            value={confirmPassword}
            onChangeText={(text) => {
              setConfirmPassword(text);
              if (errors.confirmPassword)
                setErrors({ ...errors, confirmPassword: "" });
            }}
            isPassword={true}
            autoCapitalize="none"
            error={errors.confirmPassword}
          />

          <TouchableOpacity
            accessibilityRole="checkbox"
            accessibilityState={{ checked: termsAccepted }}
            hitSlop={{ top: 8, bottom: 8 }}
            style={styles.termsRow}
            onPress={() => {
              setTermsAccepted(!termsAccepted);
              setErrors((prev) => ({ ...prev, terms: "" }));
            }}
            activeOpacity={0.7}
          >
            <Ionicons
              name={termsAccepted ? "checkbox" : "square-outline"}
              size={20}
              color={
                termsAccepted
                  ? theme.colors.primary
                  : theme.colors.mutedForeground
              }
            />
            <Text style={styles.termsText}>
              Tôi đồng ý với{" "}
              <Text style={styles.termsHighlight}>Điều khoản dịch vụ</Text> &{" "}
              <Text style={styles.termsHighlight}>Chính sách bảo mật</Text>
            </Text>
          </TouchableOpacity>
          {Boolean(errors.terms) && (
            <Text style={styles.termsError}>{errors.terms}</Text>
          )}

          <AuthButton
            title="Đăng Ký Tài Khoản"
            onPress={handleSignUp}
            loading={registerMutation.isPending}
            style={styles.signUpButton}
          />
        </View>

        <View style={styles.footer}>
          <Text style={styles.footerText}>Đã có tài khoản?</Text>
          <TouchableOpacity
            accessibilityRole="button"
            hitSlop={12}
            onPress={() => navigation.navigate("SignIn")}
            activeOpacity={0.7}
          >
            <Text style={styles.signInLink}> Đăng nhập</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.ownerFooter}>
          <Text style={styles.footerText}>Bạn muốn kinh doanh homestay?</Text>
          <TouchableOpacity
            accessibilityRole="button"
            hitSlop={12}
            onPress={() => navigation.navigate("OwnerRegister")}
            activeOpacity={0.7}
          >
            <Text style={styles.ownerLink}> Đăng ký Chủ nhà</Text>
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
    paddingVertical: theme.spacing.xl,
    justifyContent: "center",
  },
  header: {
    alignItems: "center",
    marginBottom: theme.spacing.lg,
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
  termsRow: {
    flexDirection: "row",
    alignItems: "center",
    marginVertical: theme.spacing.xs,
  },
  termsText: {
    ...theme.typography.caption,
    color: theme.colors.foreground,
    marginLeft: theme.spacing.xs,
    flex: 1,
  },
  termsHighlight: {
    color: theme.colors.primary,
    fontWeight: "600",
  },
  termsError: {
    ...theme.typography.caption,
    color: theme.colors.danger,
    marginTop: theme.spacing.xs,
    marginLeft: theme.spacing.xs,
  },
  signUpButton: {
    marginTop: theme.spacing.md,
  },
  footer: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    marginTop: theme.spacing.xl,
  },
  footerText: {
    ...theme.typography.body,
    color: theme.colors.mutedForeground,
  },
  signInLink: {
    ...theme.typography.body,
    color: theme.colors.primary,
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
    color: theme.colors.accent,
    fontWeight: "700",
  },
});
