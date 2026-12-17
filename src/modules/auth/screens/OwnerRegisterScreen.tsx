import React, { useEffect, useState } from "react";
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { NativeStackScreenProps } from "@react-navigation/native-stack";
import { Ionicons } from "@expo/vector-icons";
import { AuthStackParamList } from "@/app/navigation/types";
import { theme } from "@/app/theme";
import { OwnerRegisterResponse } from "@/shared/types";
import { extractApiErrorMessage } from "@/shared/utils/apiError";
import {
  isValidEmail,
  isValidHttpUrl,
  isValidPassword,
  isValidPhoneNumber,
  OTP_REGEX,
} from "@/shared/utils/authValidation";
import { AuthInput } from "../components/AuthInput";
import { AuthButton } from "../components/AuthButton";
import {
  useOwnerRegisterMutation,
  useSendOtpMutation,
  useVerifyOtpMutation,
} from "../hooks/useAuthMutations";

type Props = NativeStackScreenProps<AuthStackParamList, "OwnerRegister">;

export const OwnerRegisterScreen: React.FC<Props> = ({ navigation }) => {
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phoneNumber, setPhoneNumber] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [businessName, setBusinessName] = useState("");
  const [businessAddress, setBusinessAddress] = useState("");
  const [identityDocUrl, setIdentityDocUrl] = useState("");
  const [description, setDescription] = useState("");

  const [otp, setOtp] = useState("");
  const [countdown, setCountdown] = useState(0);
  const [verificationToken, setVerificationToken] = useState("");
  const [verifiedEmail, setVerifiedEmail] = useState("");
  const [generalError, setGeneralError] = useState("");
  const [submittedResult, setSubmittedResult] =
    useState<OwnerRegisterResponse | null>(null);

  const sendOtpMutation = useSendOtpMutation();
  const verifyOtpMutation = useVerifyOtpMutation();
  const ownerRegisterMutation = useOwnerRegisterMutation();

  useEffect(() => {
    if (countdown <= 0) return;
    const timer = setInterval(() => {
      setCountdown((prev) => prev - 1);
    }, 1000);
    return () => clearInterval(timer);
  }, [countdown]);

  const handleEmailChange = (text: string) => {
    setEmail(text);
    setGeneralError("");
    if (
      verificationToken ||
      countdown > 0 ||
      text.trim().toLowerCase() !== verifiedEmail.trim().toLowerCase()
    ) {
      setVerificationToken("");
      setVerifiedEmail("");
      setOtp("");
      setCountdown(0);
    }
  };

  const handleSendOtp = async () => {
    setGeneralError("");
    const trimmedEmail = email.trim();
    if (!isValidEmail(trimmedEmail)) {
      setGeneralError("Vui lòng nhập địa chỉ email hợp lệ trước khi gửi OTP.");
      return;
    }
    if (countdown > 0) return;

    try {
      await sendOtpMutation.mutateAsync({
        email: trimmedEmail,
        purpose: "OWN",
      });
      setCountdown(60);
    } catch (err: unknown) {
      setGeneralError(
        extractApiErrorMessage(err, "Không thể gửi mã OTP. Vui lòng thử lại.")
      );
    }
  };

  const handleVerifyOtp = async () => {
    setGeneralError("");
    const trimmedEmail = email.trim();
    const trimmedOtp = otp.trim();
    if (!isValidEmail(trimmedEmail)) {
      setGeneralError("Vui lòng nhập email hợp lệ.");
      return;
    }
    if (!OTP_REGEX.test(trimmedOtp)) {
      setGeneralError("Vui lòng nhập đủ 6 chữ số mã OTP.");
      return;
    }

    try {
      const res = await verifyOtpMutation.mutateAsync({
        email: trimmedEmail,
        otp: trimmedOtp,
        purpose: "OWN",
      });
      const token = res.resetToken?.trim();
      if (!token) {
        setGeneralError("Không nhận được mã xác thực từ máy chủ.");
        return;
      }
      setVerificationToken(token);
      setVerifiedEmail(trimmedEmail);
    } catch (err: unknown) {
      setGeneralError(
        extractApiErrorMessage(err, "Mã OTP không đúng hoặc đã hết hạn.")
      );
    }
  };

  const handleSubmit = async () => {
    setGeneralError("");
    const trimmedFullName = fullName.trim();
    const trimmedEmail = email.trim();
    const trimmedPhone = phoneNumber.trim();
    const trimmedBusinessName = businessName.trim();
    const trimmedBusinessAddress = businessAddress.trim();
    const trimmedDocUrl = identityDocUrl.trim();
    const trimmedDescription = description.trim();

    if (!trimmedFullName || trimmedFullName.length > 255) {
      setGeneralError("Họ và tên phải từ 1 đến 255 ký tự.");
      return;
    }
    if (!isValidEmail(trimmedEmail)) {
      setGeneralError("Địa chỉ email không đúng định dạng.");
      return;
    }
    if (!isValidPhoneNumber(trimmedPhone)) {
      setGeneralError(
        "Số điện thoại Việt Nam phải bắt đầu bằng 0 hoặc +84 và gồm 9–11 chữ số."
      );
      return;
    }
    if (!isValidPassword(password)) {
      setGeneralError(
        "Mật khẩu phải dài 6–255 ký tự, gồm ít nhất 1 chữ cái và 1 chữ số."
      );
      return;
    }
    if (password !== confirmPassword) {
      setGeneralError("Mật khẩu xác nhận không khớp.");
      return;
    }
    if (!trimmedBusinessName || trimmedBusinessName.length > 255) {
      setGeneralError("Tên cơ sở kinh doanh phải từ 1 đến 255 ký tự.");
      return;
    }
    if (!trimmedBusinessAddress || trimmedBusinessAddress.length > 500) {
      setGeneralError("Địa chỉ kinh doanh phải từ 1 đến 500 ký tự.");
      return;
    }
    if (trimmedDocUrl && !isValidHttpUrl(trimmedDocUrl)) {
      setGeneralError(
        "Đường dẫn giấy tờ định danh phải là URL HTTP(S) hợp lệ (tối đa 500 ký tự)."
      );
      return;
    }
    if (trimmedDescription.length > 2000) {
      setGeneralError("Mô tả hoạt động tối đa 2000 ký tự.");
      return;
    }
    if (
      !verificationToken ||
      verifiedEmail.trim().toLowerCase() !== trimmedEmail.toLowerCase()
    ) {
      setGeneralError("Vui lòng xác thực Email OTP mục đích OWN cho email đăng ký.");
      return;
    }

    try {
      const response = await ownerRegisterMutation.mutateAsync({
        fullName: trimmedFullName,
        email: trimmedEmail,
        phoneNumber: trimmedPhone,
        password,
        businessName: trimmedBusinessName,
        businessAddress: trimmedBusinessAddress,
        identityDocUrl: trimmedDocUrl || undefined,
        description: trimmedDescription || undefined,
        verificationToken,
      });
      setSubmittedResult(response);
    } catch (err: unknown) {
      setGeneralError(
        extractApiErrorMessage(err, "Đăng ký Chủ nhà thất bại. Vui lòng thử lại.")
      );
    }
  };

  if (submittedResult) {
    return (
      <ScrollView
        style={styles.keyboardContainer}
        contentContainerStyle={styles.resultContainer}
      >
        <View style={styles.resultCard}>
          <Ionicons
            name="checkmark-circle"
            size={56}
            color={theme.colors.success}
          />
          <Text style={styles.resultTitle}>Hồ Sơ Đang Chờ Duyệt</Text>
          <Text style={styles.resultAppId}>
            Mã đơn: #{submittedResult.applicationId}
          </Text>
          <Text style={styles.resultMessage}>{submittedResult.message}</Text>
          <AuthButton
            title="Đi tới Đăng nhập"
            onPress={() =>
              navigation.navigate("SignIn", { email: email.trim() })
            }
            style={styles.submitButton}
          />
        </View>
      </ScrollView>
    );
  }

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
          <Text style={styles.title}>Đăng Ký Chủ Nhà 🏡</Text>
          <Text style={styles.subtitle}>
            Tạo tài khoản đối tác mới và gửi hồ sơ cơ sở lưu trú để Ban quản trị xét duyệt.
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

        <AuthInput
          label="Họ và tên *"
          iconName="person-outline"
          placeholder="Ví dụ: Nguyễn Văn A"
          value={fullName}
          onChangeText={setFullName}
        />

        <AuthInput
          label="Địa chỉ Email *"
          iconName="mail-outline"
          placeholder="nhap.email@example.com"
          value={email}
          onChangeText={handleEmailChange}
          keyboardType="email-address"
          autoCapitalize="none"
          autoCorrect={false}
        />

        <View style={styles.otpBox}>
          <View style={styles.otpRow}>
            <TextInput
              style={styles.otpField}
              placeholder="Nhập 6 chữ số OTP"
              placeholderTextColor={theme.colors.mutedForeground}
              value={otp}
              onChangeText={(val) => setOtp(val.replace(/[^0-9]/g, ""))}
              keyboardType="number-pad"
              maxLength={6}
            />
            <TouchableOpacity
              style={[
                styles.otpBtn,
                (countdown > 0 || sendOtpMutation.isPending) && styles.btnDisabled,
              ]}
              onPress={handleSendOtp}
              disabled={countdown > 0 || sendOtpMutation.isPending}
            >
              <Text style={styles.otpBtnText}>
                {countdown > 0 ? `Gửi lại (${countdown}s)` : "Gửi mã OTP"}
              </Text>
            </TouchableOpacity>
          </View>
          <TouchableOpacity
            style={[
              styles.verifyOtpBtn,
              verifyOtpMutation.isPending && styles.btnDisabled,
            ]}
            onPress={handleVerifyOtp}
            disabled={verifyOtpMutation.isPending}
          >
            <Text style={styles.verifyOtpBtnText}>
              {verifyOtpMutation.isPending ? "Đang xác thực..." : "Xác thực OTP"}
            </Text>
          </TouchableOpacity>
          {Boolean(verificationToken) && (
            <Text style={styles.verifiedText}>Đã xác thực Email OTP</Text>
          )}
        </View>

        <AuthInput
          label="Số điện thoại *"
          iconName="call-outline"
          placeholder="0912345678"
          value={phoneNumber}
          onChangeText={setPhoneNumber}
          keyboardType="phone-pad"
        />

        <AuthInput
          label="Mật khẩu *"
          iconName="lock-closed-outline"
          placeholder="6–255 ký tự (có chữ và số)"
          value={password}
          onChangeText={setPassword}
          isPassword
          autoCapitalize="none"
        />

        <AuthInput
          label="Xác nhận mật khẩu *"
          iconName="lock-closed-outline"
          placeholder="Nhập lại mật khẩu"
          value={confirmPassword}
          onChangeText={setConfirmPassword}
          isPassword
          autoCapitalize="none"
        />

        <AuthInput
          label="Tên cơ sở kinh doanh *"
          iconName="business-outline"
          placeholder="Ví dụ: StayHub Villa Hội An"
          value={businessName}
          onChangeText={setBusinessName}
        />

        <AuthInput
          label="Địa chỉ kinh doanh *"
          iconName="location-outline"
          placeholder="Địa chỉ kinh doanh đầy đủ"
          value={businessAddress}
          onChangeText={setBusinessAddress}
        />

        <AuthInput
          label="Link giấy tờ định danh (tùy chọn)"
          iconName="document-text-outline"
          placeholder="https://... (URL ảnh/PDF giấy tờ, tùy chọn)"
          value={identityDocUrl}
          onChangeText={setIdentityDocUrl}
          autoCapitalize="none"
        />

        <AuthInput
          label="Mô tả cơ sở (tùy chọn)"
          iconName="reader-outline"
          placeholder="Giới thiệu cơ sở lưu trú (tùy chọn)"
          value={description}
          onChangeText={setDescription}
        />

        <AuthButton
          title="Hoàn tất đăng ký Chủ nhà"
          onPress={handleSubmit}
          loading={ownerRegisterMutation.isPending}
          style={styles.submitButton}
        />

        <View style={styles.footer}>
          <Text style={styles.footerText}>Đã có tài khoản?</Text>
          <TouchableOpacity onPress={() => navigation.navigate("SignIn")}>
            <Text style={styles.signInLink}> Đăng nhập</Text>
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
    paddingVertical: theme.spacing.xl,
  },
  resultContainer: {
    flexGrow: 1,
    justifyContent: "center",
    padding: theme.spacing.xl,
  },
  resultCard: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radius.xl,
    padding: theme.spacing.xl,
    alignItems: "center",
    gap: theme.spacing.sm,
    ...theme.shadows.card,
  },
  resultTitle: {
    ...theme.typography.h2,
    color: theme.colors.foreground,
    textAlign: "center",
  },
  resultAppId: {
    ...theme.typography.bodyLarge,
    color: theme.colors.primary,
    fontWeight: "700",
  },
  resultMessage: {
    ...theme.typography.body,
    color: theme.colors.mutedForeground,
    textAlign: "center",
  },
  header: {
    marginBottom: theme.spacing.lg,
  },
  title: {
    ...theme.typography.h1,
    color: theme.colors.foreground,
    marginBottom: theme.spacing.xs,
  },
  subtitle: {
    ...theme.typography.body,
    color: theme.colors.mutedForeground,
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
  otpBox: {
    gap: theme.spacing.xs,
    marginBottom: theme.spacing.md,
  },
  otpRow: {
    flexDirection: "row",
    gap: theme.spacing.sm,
    alignItems: "center",
  },
  otpField: {
    flex: 1,
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: theme.radius.md,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: 10,
    color: theme.colors.foreground,
  },
  otpBtn: {
    backgroundColor: theme.colors.primary,
    borderRadius: theme.radius.md,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: 12,
  },
  otpBtnText: {
    ...theme.typography.caption,
    color: theme.colors.surface,
    fontWeight: "700",
  },
  verifyOtpBtn: {
    borderWidth: 1,
    borderColor: theme.colors.primary,
    borderRadius: theme.radius.md,
    paddingVertical: 10,
    alignItems: "center",
  },
  verifyOtpBtnText: {
    ...theme.typography.caption,
    color: theme.colors.primary,
    fontWeight: "700",
  },
  verifiedText: {
    ...theme.typography.caption,
    color: theme.colors.success,
    fontWeight: "700",
  },
  btnDisabled: {
    opacity: 0.5,
  },
  submitButton: {
    marginTop: theme.spacing.md,
    width: "100%",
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
});
