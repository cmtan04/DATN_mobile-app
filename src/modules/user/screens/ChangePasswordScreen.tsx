import React, { useState } from "react";
import {
  ActivityIndicator,
  Alert,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { NativeStackScreenProps } from "@react-navigation/native-stack";
import { RootStackParamList } from "@/app/navigation/types";
import { theme } from "@/app/theme";
import { extractApiErrorMessage } from "@/shared/utils/apiError";
import { isValidPassword } from "@/shared/utils/authValidation";
import { useChangePassword } from "../hooks/useUserQueries";

type Props = NativeStackScreenProps<RootStackParamList, "ChangePassword">;

export const ChangePasswordScreen: React.FC<Props> = ({ navigation }) => {
  const changePassword = useChangePassword();
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const handleSubmit = async () => {
    if (!currentPassword || !newPassword || !confirmPassword) {
      Alert.alert("Thiếu thông tin", "Vui lòng nhập đầy đủ các trường.");
      return;
    }
    if (!isValidPassword(newPassword)) {
      Alert.alert(
        "Mật khẩu yếu",
        "Mật khẩu mới phải dài 6–255 ký tự, gồm ít nhất 1 chữ cái và 1 chữ số."
      );
      return;
    }
    if (newPassword !== confirmPassword) {
      Alert.alert("Không khớp", "Xác nhận mật khẩu mới không trùng khớp.");
      return;
    }

    try {
      await changePassword.mutateAsync({
        currentPassword,
        newPassword,
        confirmPassword,
      });
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      Alert.alert("Thành công", "Đổi mật khẩu thành công.", [
        { text: "OK", onPress: () => navigation.goBack() },
      ]);
    } catch (err: unknown) {
      Alert.alert(
        "Đổi mật khẩu thất bại",
        extractApiErrorMessage(
          err,
          "Mật khẩu hiện tại không đúng hoặc có lỗi xảy ra."
        )
      );
    }
  };

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled"
    >
      <View style={styles.card}>
        <Text style={styles.label}>Mật khẩu hiện tại</Text>
        <TextInput
          style={styles.input}
          value={currentPassword}
          onChangeText={setCurrentPassword}
          secureTextEntry
          placeholder="Nhập mật khẩu hiện tại"
          placeholderTextColor={theme.colors.mutedForeground}
        />

        <Text style={styles.label}>Mật khẩu mới</Text>
        <TextInput
          style={styles.input}
          value={newPassword}
          onChangeText={setNewPassword}
          secureTextEntry
          placeholder="Tối thiểu 6 ký tự"
          placeholderTextColor={theme.colors.mutedForeground}
        />

        <Text style={styles.label}>Xác nhận mật khẩu mới</Text>
        <TextInput
          style={styles.input}
          value={confirmPassword}
          onChangeText={setConfirmPassword}
          secureTextEntry
          placeholder="Nhập lại mật khẩu mới"
          placeholderTextColor={theme.colors.mutedForeground}
        />
      </View>

      <TouchableOpacity
        style={[
          styles.submitBtn,
          changePassword.isPending && styles.btnDisabled,
        ]}
        disabled={changePassword.isPending}
        onPress={handleSubmit}
      >
        {changePassword.isPending ? (
          <ActivityIndicator color={theme.colors.surface} />
        ) : (
          <Text style={styles.submitBtnText}>Cập nhật mật khẩu</Text>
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
  submitBtn: {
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
