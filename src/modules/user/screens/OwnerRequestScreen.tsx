import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import * as ImagePicker from "expo-image-picker";
import { theme } from "@/app/theme";
import {
  OWNER_REQUEST_STATUS,
  USER_ROLE,
} from "@/shared/types";
import { useAuthStore } from "@/shared/stores/authStore";
import { extractApiErrorMessage } from "@/shared/utils/apiError";
import { isValidHttpUrl, OTP_REGEX } from "@/shared/utils/authValidation";
import {
  useSendOtpMutation,
  useVerifyOtpMutation,
} from "@/modules/auth/hooks/useAuthMutations";
import { useOwnerRequest } from "../hooks/useUserQueries";
import { userService } from "../services/userService";
import { Alert } from "@/shared/components/AppDialog";

const REQUEST_STATUS_MAP: Record<
  number,
  { label: string; color: string; desc: string }
> = {
  [OWNER_REQUEST_STATUS.NONE]: {
    label: "Chưa đăng ký",
    color: theme.colors.mutedForeground,
    desc: "Điền thông tin cơ sở kinh doanh và xác thực Email OTP để nâng cấp tài khoản thành Chủ nhà.",
  },
  [OWNER_REQUEST_STATUS.PENDING]: {
    label: "Đang chờ duyệt",
    color: theme.colors.warning,
    desc: "Hồ sơ của bạn đang được Ban quản trị xét duyệt.",
  },
  [OWNER_REQUEST_STATUS.APPROVED]: {
    label: "Đã phê duyệt",
    color: theme.colors.success,
    desc: "Bạn đã là Chủ nhà chính thức. Hãy truy cập Web CMS để quản lý cơ sở lưu trú.",
  },
  [OWNER_REQUEST_STATUS.REJECTED]: {
    label: "Bị từ chối",
    color: theme.colors.danger,
    desc: "Yêu cầu trước đó chưa đạt yêu cầu. Vui lòng cập nhật thông tin và gửi lại.",
  },
};

export const OwnerRequestScreen: React.FC = () => {
  const user = useAuthStore((s) => s.user);
  const ownerRequest = useOwnerRequest();
  const sendOtpMutation = useSendOtpMutation();
  const verifyOtpMutation = useVerifyOtpMutation();

  const [businessName, setBusinessName] = useState("");
  const [businessAddress, setBusinessAddress] = useState("");
  const [identityDocUrl, setIdentityDocUrl] = useState("");
  const [description, setDescription] = useState("");
  const [otp, setOtp] = useState("");
  const [countdown, setCountdown] = useState(0);
  const [verificationToken, setVerificationToken] = useState("");
  const [isUploadingDoc, setIsUploadingDoc] = useState(false);

  const effectiveStatus =
    user?.userRole === USER_ROLE.OWNER
      ? OWNER_REQUEST_STATUS.APPROVED
      : user?.ownerRequestStatus ?? OWNER_REQUEST_STATUS.NONE;

  const meta =
    REQUEST_STATUS_MAP[effectiveStatus] ||
    REQUEST_STATUS_MAP[OWNER_REQUEST_STATUS.NONE];
  const canSubmit =
    user?.userRole !== USER_ROLE.OWNER &&
    (effectiveStatus === OWNER_REQUEST_STATUS.NONE ||
      effectiveStatus === OWNER_REQUEST_STATUS.REJECTED);

  useEffect(() => {
    if (countdown <= 0) return;
    const timer = setInterval(() => {
      setCountdown((prev) => prev - 1);
    }, 1000);
    return () => clearInterval(timer);
  }, [countdown]);

  const handlePickIdentityDoc = async () => {
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) {
      Alert.alert(
        "Cần quyền truy cập ảnh",
        "Vui lòng cấp quyền thư viện ảnh để tải lên giấy tờ định danh."
      );
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images"],
      quality: 0.85,
    });
    if (result.canceled || !result.assets?.[0]) return;

    const asset = result.assets[0];
    setIsUploadingDoc(true);
    try {
      const url = await userService.uploadAvatarToCloudinary(
        asset.uri,
        asset.mimeType,
        asset.fileSize,
        asset.fileName
      );
      setIdentityDocUrl(url);
    } catch (err: unknown) {
      Alert.alert(
        "Upload thất bại",
        extractApiErrorMessage(err, "Không thể tải giấy tờ lên.")
      );
    } finally {
      setIsUploadingDoc(false);
    }
  };

  const handleSendOwnOtp = async () => {
    if (!user?.email || countdown > 0) return;
    try {
      await sendOtpMutation.mutateAsync({
        email: user.email,
        purpose: "OWN",
      });
      setCountdown(60);
    } catch (err: unknown) {
      Alert.alert(
        "Gửi OTP thất bại",
        extractApiErrorMessage(err, "Không thể gửi mã OTP lúc này.")
      );
    }
  };

  const handleVerifyOwnOtp = async () => {
    if (!user?.email) return;
    const trimmedOtp = otp.trim();
    if (!OTP_REGEX.test(trimmedOtp)) {
      Alert.alert("OTP không hợp lệ", "Vui lòng nhập đủ 6 chữ số OTP.");
      return;
    }

    try {
      const res = await verifyOtpMutation.mutateAsync({
        email: user.email,
        otp: trimmedOtp,
        purpose: "OWN",
      });
      const token = res.resetToken?.trim();
      if (!token) {
        Alert.alert(
          "Xác thực thất bại",
          "Không nhận được mã xác thực Chủ nhà từ máy chủ."
        );
        return;
      }
      setVerificationToken(token);
    } catch (err: unknown) {
      Alert.alert(
        "Xác thực OTP thất bại",
        extractApiErrorMessage(err, "Mã OTP không đúng hoặc đã hết hạn.")
      );
    }
  };

  const handleSubmit = async () => {
    const trimmedName = businessName.trim();
    const trimmedAddress = businessAddress.trim();
    const trimmedDoc = identityDocUrl.trim();
    const trimmedDesc = description.trim();

    if (!trimmedName || trimmedName.length > 255) {
      Alert.alert(
        "Thiếu thông tin",
        "Tên cơ sở kinh doanh phải từ 1 đến 255 ký tự."
      );
      return;
    }
    if (!trimmedAddress || trimmedAddress.length > 500) {
      Alert.alert(
        "Thiếu thông tin",
        "Địa chỉ kinh doanh phải từ 1 đến 500 ký tự."
      );
      return;
    }
    if (trimmedDoc && !isValidHttpUrl(trimmedDoc)) {
      Alert.alert(
        "URL không hợp lệ",
        "Đường dẫn giấy tờ định danh phải là URL HTTP(S) hợp lệ (tối đa 500 ký tự)."
      );
      return;
    }
    if (trimmedDesc.length > 2000) {
      Alert.alert("Mô tả quá dài", "Mô tả hoạt động tối đa 2000 ký tự.");
      return;
    }
    if (!verificationToken) {
      Alert.alert(
        "Chưa xác thực Email OTP",
        "Vui lòng gửi và xác thực mã OTP 6 chữ số cho email tài khoản."
      );
      return;
    }

    try {
      await ownerRequest.mutateAsync({
        businessName: trimmedName,
        businessAddress: trimmedAddress,
        identityDocUrl: trimmedDoc || undefined,
        description: trimmedDesc || undefined,
        verificationToken,
      });
      Alert.alert(
        "Đã gửi yêu cầu",
        "Hồ sơ đăng ký Chủ nhà của bạn đã được gửi tới Ban quản trị."
      );
    } catch (err: unknown) {
      Alert.alert(
        "Lỗi",
        extractApiErrorMessage(err, "Không thể gửi yêu cầu lúc này.")
      );
    }
  };

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled"
    >
      <View style={styles.heroCard}>
        <Ionicons
          name="business-outline"
          size={48}
          color={theme.colors.primary}
        />
        <Text style={styles.title}>Trở thành Đối tác Chủ nhà</Text>
        <Text style={styles.subtitle}>
          Tiếp cận hàng nghìn khách du lịch mỗi tháng, quản lý lịch đặt phòng
          thông minh và thanh toán VietQR tự động.
        </Text>
      </View>

      <View style={styles.statusCard}>
        <Text style={styles.statusLabel}>Trạng thái hiện tại</Text>
        <Text style={[styles.statusValue, { color: meta.color }]}>
          {meta.label}
        </Text>
        <Text style={styles.statusDesc}>{meta.desc}</Text>
      </View>

      {canSubmit && (
        <View style={styles.formCard}>
          <Text style={styles.label}>Tên cơ sở kinh doanh *</Text>
          <TextInput
            style={styles.input}
            value={businessName}
            onChangeText={setBusinessName}
            placeholder="Ví dụ: Homestay Đồi Thông"
            placeholderTextColor={theme.colors.mutedForeground}
          />

          <Text style={styles.label}>Địa chỉ kinh doanh *</Text>
          <TextInput
            style={styles.input}
            value={businessAddress}
            onChangeText={setBusinessAddress}
            placeholder="Số nhà, đường, quận/huyện, tỉnh/thành"
            placeholderTextColor={theme.colors.mutedForeground}
          />

          <Text style={styles.label}>Giấy tờ định danh (URL hoặc tải ảnh)</Text>
          <TextInput
            style={styles.input}
            value={identityDocUrl}
            onChangeText={setIdentityDocUrl}
            placeholder="https://... (tùy chọn)"
            placeholderTextColor={theme.colors.mutedForeground}
            autoCapitalize="none"
          />
          <TouchableOpacity
            style={styles.secondaryBtn}
            onPress={handlePickIdentityDoc}
            disabled={isUploadingDoc}
          >
            {isUploadingDoc ? (
              <ActivityIndicator size="small" color={theme.colors.primary} />
            ) : (
              <Text style={styles.secondaryBtnText}>Chọn ảnh giấy tờ</Text>
            )}
          </TouchableOpacity>

          <Text style={styles.label}>Mô tả thêm (tùy chọn)</Text>
          <TextInput
            style={[styles.input, styles.textArea]}
            value={description}
            onChangeText={setDescription}
            placeholder="Giới thiệu cơ sở lưu trú (tùy chọn)"
            placeholderTextColor={theme.colors.mutedForeground}
            multiline
            numberOfLines={3}
          />

          <Text style={styles.label}>
            Xác thực Email OTP ({user?.email || ""}) *
          </Text>
          <View style={styles.otpRow}>
            <TextInput
              style={[styles.input, styles.otpInput]}
              value={otp}
              onChangeText={(val) => setOtp(val.replace(/[^0-9]/g, ""))}
              placeholder="Nhập 6 chữ số OTP"
              placeholderTextColor={theme.colors.mutedForeground}
              keyboardType="number-pad"
              maxLength={6}
            />
            <TouchableOpacity
              style={[
                styles.otpBtn,
                (countdown > 0 || sendOtpMutation.isPending) && styles.btnDisabled,
              ]}
              onPress={handleSendOwnOtp}
              disabled={countdown > 0 || sendOtpMutation.isPending}
            >
              <Text style={styles.otpBtnText}>
                {countdown > 0 ? `Gửi lại (${countdown}s)` : "Gửi mã OTP"}
              </Text>
            </TouchableOpacity>
          </View>

          <TouchableOpacity
            style={[
              styles.secondaryBtn,
              verifyOtpMutation.isPending && styles.btnDisabled,
            ]}
            onPress={handleVerifyOwnOtp}
            disabled={verifyOtpMutation.isPending}
          >
            <Text style={styles.secondaryBtnText}>
              {verifyOtpMutation.isPending ? "Đang xác thực..." : "Xác thực OTP"}
            </Text>
          </TouchableOpacity>

          {Boolean(verificationToken) && (
            <Text style={styles.verifiedBadge}>Đã xác thực Email OTP</Text>
          )}

          <TouchableOpacity
            style={[
              styles.submitBtn,
              (ownerRequest.isPending || isUploadingDoc) && styles.btnDisabled,
            ]}
            disabled={ownerRequest.isPending || isUploadingDoc}
            onPress={handleSubmit}
          >
            {ownerRequest.isPending ? (
              <ActivityIndicator color={theme.colors.surface} />
            ) : (
              <Text style={styles.submitBtnText}>Gửi yêu cầu xét duyệt</Text>
            )}
          </TouchableOpacity>
        </View>
      )}
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },
  content: {
    padding: theme.spacing.lg,
    gap: theme.spacing.lg,
  },
  heroCard: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radius.xl,
    padding: theme.spacing.xl,
    alignItems: "center",
    ...theme.shadows.card,
  },
  title: {
    ...theme.typography.h2,
    color: theme.colors.foreground,
    marginTop: theme.spacing.md,
    textAlign: "center",
  },
  subtitle: {
    ...theme.typography.body,
    color: theme.colors.mutedForeground,
    textAlign: "center",
    marginTop: theme.spacing.sm,
  },
  statusCard: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radius.lg,
    padding: theme.spacing.lg,
    ...theme.shadows.card,
  },
  statusLabel: {
    ...theme.typography.caption,
    color: theme.colors.mutedForeground,
  },
  statusValue: {
    ...theme.typography.h3,
    marginTop: 4,
  },
  statusDesc: {
    ...theme.typography.body,
    color: theme.colors.foreground,
    marginTop: theme.spacing.xs,
  },
  formCard: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radius.lg,
    padding: theme.spacing.lg,
    gap: theme.spacing.sm,
    ...theme.shadows.card,
  },
  label: {
    ...theme.typography.caption,
    color: theme.colors.foreground,
    fontWeight: "600",
    marginTop: theme.spacing.xs,
  },
  input: {
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: theme.radius.md,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: 10,
    color: theme.colors.foreground,
    backgroundColor: theme.colors.background,
  },
  textArea: {
    minHeight: 80,
    textAlignVertical: "top",
  },
  otpRow: {
    flexDirection: "row",
    gap: theme.spacing.sm,
    alignItems: "center",
  },
  otpInput: {
    flex: 1,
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
  secondaryBtn: {
    borderWidth: 1,
    borderColor: theme.colors.primary,
    borderRadius: theme.radius.md,
    paddingVertical: 10,
    alignItems: "center",
  },
  secondaryBtnText: {
    ...theme.typography.caption,
    color: theme.colors.primary,
    fontWeight: "700",
  },
  verifiedBadge: {
    ...theme.typography.caption,
    color: theme.colors.success,
    fontWeight: "700",
  },
  submitBtn: {
    marginTop: theme.spacing.sm,
    backgroundColor: theme.colors.primary,
    borderRadius: theme.radius.md,
    paddingVertical: 14,
    alignItems: "center",
  },
  btnDisabled: {
    opacity: 0.5,
  },
  submitBtnText: {
    ...theme.typography.bodyLarge,
    color: theme.colors.surface,
    fontWeight: "700",
  },
});
