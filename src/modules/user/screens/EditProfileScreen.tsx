import React, { useState } from "react";
import {
  ActivityIndicator,
  Image,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { NativeStackScreenProps } from "@react-navigation/native-stack";
import { Ionicons } from "@expo/vector-icons";
import * as ImagePicker from "expo-image-picker";
import { RootStackParamList } from "@/app/navigation/types";
import { theme } from "@/app/theme";
import { useAuthStore } from "@/shared/stores/authStore";
import { extractApiErrorMessage } from "@/shared/utils/apiError";
import {
  isValidHttpUrl,
  isValidPhoneNumber,
} from "@/shared/utils/authValidation";
import { useUpdateProfile } from "../hooks/useUserQueries";
import { userService } from "../services/userService";
import { Alert } from "@/shared/components/AppDialog";

type Props = NativeStackScreenProps<RootStackParamList, "EditProfile">;

export const EditProfileScreen: React.FC<Props> = ({ navigation }) => {
  const user = useAuthStore((s) => s.user);
  const updateProfile = useUpdateProfile();

  const [fullName, setFullName] = useState(user?.profile?.fullName || "");
  const [phoneNumber, setPhoneNumber] = useState(
    user?.profile?.phoneNumber || ""
  );
  const [avatarUrl, setAvatarUrl] = useState(user?.profile?.avatarUrl || "");
  const [isUploading, setIsUploading] = useState(false);

  const handlePickAvatar = async () => {
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) {
      Alert.alert(
        "Cần quyền truy cập ảnh",
        "Vui lòng cấp quyền thư viện ảnh để đổi avatar."
      );
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images"],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.8,
    });

    if (result.canceled || !result.assets?.[0]) return;

    const asset = result.assets[0];
    setIsUploading(true);
    try {
      const uploadedUrl = await userService.uploadAvatarToCloudinary(
        asset.uri,
        asset.mimeType,
        asset.fileSize,
        asset.fileName
      );
      setAvatarUrl(uploadedUrl);
    } catch (err: unknown) {
      const msg = extractApiErrorMessage(err, "Không thể tải ảnh lên.");
      Alert.alert("Upload thất bại", msg);
    } finally {
      setIsUploading(false);
    }
  };

  const handleSave = async () => {
    const trimmedName = fullName.trim();
    const trimmedPhone = phoneNumber.trim();
    const trimmedAvatar = avatarUrl.trim();

    if (!trimmedName || trimmedName.length > 255) {
      Alert.alert("Thiếu thông tin", "Họ tên phải từ 1 đến 255 ký tự.");
      return;
    }

    if (trimmedPhone && !isValidPhoneNumber(trimmedPhone)) {
      Alert.alert(
        "Số điện thoại không hợp lệ",
        "Số điện thoại phải bắt đầu bằng 0 hoặc +84 và gồm 9–11 chữ số."
      );
      return;
    }

    if (trimmedAvatar && !isValidHttpUrl(trimmedAvatar)) {
      Alert.alert(
        "URL ảnh không hợp lệ",
        "Ảnh đại diện phải là đường dẫn HTTP(S) hợp lệ."
      );
      return;
    }

    const initialName = (user?.profile?.fullName || "").trim();
    const initialPhone = (user?.profile?.phoneNumber || "").trim();
    const initialAvatar = (user?.profile?.avatarUrl || "").trim();

    if (
      trimmedName === initialName &&
      trimmedPhone === initialPhone &&
      trimmedAvatar === initialAvatar
    ) {
      navigation.goBack();
      return;
    }

    try {
      await updateProfile.mutateAsync({
        fullName: trimmedName,
        phoneNumber: trimmedPhone || undefined,
        avatarUrl: trimmedAvatar || undefined,
      });
      Alert.alert("Thành công", "Cập nhật thông tin cá nhân thành công.", [
        { text: "Đã hiểu", onPress: () => navigation.goBack() },
      ]);
    } catch (err: unknown) {
      Alert.alert(
        "Lỗi",
        extractApiErrorMessage(err, "Không thể cập nhật hồ sơ.")
      );
    }
  };

  const initial = (fullName || user?.email || "U").charAt(0).toUpperCase();

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled"
    >
      <View style={styles.avatarSection}>
        <TouchableOpacity
          testID="avatar-picker-btn"
          onPress={handlePickAvatar}
          disabled={isUploading}
          style={styles.avatarWrapper}
        >
          {avatarUrl ? (
            <Image source={{ uri: avatarUrl }} style={styles.avatarImg} />
          ) : (
            <View style={styles.avatarPlaceholder}>
              <Text style={styles.avatarInitial}>{initial}</Text>
            </View>
          )}
          <View style={styles.cameraBadge}>
            {isUploading ? (
              <ActivityIndicator size="small" color={theme.colors.surface} />
            ) : (
              <Ionicons name="camera" size={16} color={theme.colors.surface} />
            )}
          </View>
        </TouchableOpacity>
        <Text style={styles.avatarHint}>Chạm để đổi ảnh đại diện</Text>
      </View>

      <View style={styles.card}>
        <Text style={styles.label}>Email</Text>
        <TextInput
          style={[styles.input, styles.inputDisabled]}
          value={user?.email || ""}
          editable={false}
        />

        <Text style={styles.label}>Họ và tên</Text>
        <TextInput
          style={styles.input}
          value={fullName}
          onChangeText={setFullName}
          placeholder="Nhập họ tên"
          placeholderTextColor={theme.colors.mutedForeground}
        />

        <Text style={styles.label}>Số điện thoại</Text>
        <TextInput
          style={styles.input}
          value={phoneNumber}
          onChangeText={setPhoneNumber}
          placeholder="Nhập số điện thoại"
          placeholderTextColor={theme.colors.mutedForeground}
          keyboardType="phone-pad"
        />
      </View>

      <TouchableOpacity
        style={[
          styles.saveBtn,
          (updateProfile.isPending || isUploading) && styles.btnDisabled,
        ]}
        disabled={updateProfile.isPending || isUploading}
        onPress={handleSave}
      >
        {updateProfile.isPending ? (
          <ActivityIndicator color={theme.colors.surface} />
        ) : (
          <Text style={styles.saveBtnText}>Lưu thay đổi</Text>
        )}
      </TouchableOpacity>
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
  avatarSection: {
    alignItems: "center",
    marginTop: theme.spacing.sm,
  },
  avatarWrapper: {
    position: "relative",
  },
  avatarImg: {
    width: 96,
    height: 96,
    borderRadius: 48,
  },
  avatarPlaceholder: {
    width: 96,
    height: 96,
    borderRadius: 48,
    backgroundColor: theme.colors.secondary,
    alignItems: "center",
    justifyContent: "center",
  },
  avatarInitial: {
    fontSize: 36,
    fontWeight: "700",
    color: theme.colors.primary,
  },
  cameraBadge: {
    position: "absolute",
    right: 0,
    bottom: 0,
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: theme.colors.primary,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 2,
    borderColor: theme.colors.surface,
  },
  avatarHint: {
    ...theme.typography.caption,
    color: theme.colors.mutedForeground,
    marginTop: theme.spacing.sm,
  },
  card: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radius.lg,
    padding: theme.spacing.lg,
    ...theme.shadows.card,
  },
  label: {
    ...theme.typography.body,
    color: theme.colors.foreground,
    fontWeight: "600",
    marginBottom: 6,
    marginTop: theme.spacing.md,
  },
  input: {
    backgroundColor: theme.colors.background,
    borderRadius: theme.radius.md,
    borderWidth: 1,
    borderColor: theme.colors.border,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: 12,
    ...theme.typography.body,
    color: theme.colors.foreground,
  },
  inputDisabled: {
    opacity: 0.6,
  },
  saveBtn: {
    backgroundColor: theme.colors.primary,
    borderRadius: theme.radius.md,
    paddingVertical: 14,
    alignItems: "center",
  },
  btnDisabled: {
    opacity: 0.5,
  },
  saveBtnText: {
    ...theme.typography.bodyLarge,
    color: theme.colors.surface,
    fontWeight: "700",
  },
});
