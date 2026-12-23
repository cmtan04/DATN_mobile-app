import React from "react";
import {
  KeyboardAvoidingView,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { theme } from "@/app/theme";

interface BookingSheetProps {
  visible: boolean;
  title: string;
  onClose: () => void;
  /** iOS only: runs once the sheet is gone, when another one may open. */
  onDismiss?: () => void;
  children?: React.ReactNode;
}

/** Bottom sheet that scrolls, so long forms stay reachable on small screens. */
export const BookingSheet: React.FC<BookingSheetProps> = ({
  visible,
  title,
  onClose,
  onDismiss,
  children,
}) => (
  <Modal
    visible={visible}
    transparent
    animationType="slide"
    onRequestClose={onClose}
    onDismiss={onDismiss}
  >
    <KeyboardAvoidingView
      style={styles.overlay}
      behavior="padding"
    >
      <SafeAreaView style={styles.sheet} edges={["bottom"]}>
        <View style={styles.header}>
          <Text style={styles.title} accessibilityRole="header">
            {title}
          </Text>
          <TouchableOpacity
            style={styles.close}
            onPress={onClose}
            accessibilityRole="button"
            accessibilityLabel="Đóng"
          >
            <Ionicons name="close" size={24} color={theme.colors.foreground} />
          </TouchableOpacity>
        </View>
        <ScrollView
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={styles.body}
        >
          {children}
        </ScrollView>
      </SafeAreaView>
    </KeyboardAvoidingView>
  </Modal>
);

/** Shared by the forms shown inside a BookingSheet. */
export const sheetStyles = StyleSheet.create({
  text: { ...theme.typography.body, color: theme.colors.foreground },
  hint: { ...theme.typography.caption, color: theme.colors.mutedForeground },
  error: { ...theme.typography.body, color: theme.colors.danger },
  input: {
    minHeight: 44,
    backgroundColor: theme.colors.background,
    borderRadius: theme.radius.md,
    borderWidth: 1,
    borderColor: theme.colors.border,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: 12,
    ...theme.typography.body,
    color: theme.colors.foreground,
  },
  submit: {
    minHeight: 48,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: theme.radius.md,
    backgroundColor: theme.colors.primary,
  },
  submitText: {
    ...theme.typography.bodyLarge,
    color: theme.colors.surface,
    fontWeight: "700",
  },
});

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: "flex-end",
    backgroundColor: "rgba(0,0,0,0.45)",
  },
  sheet: {
    maxHeight: "90%",
    backgroundColor: theme.colors.surface,
    borderTopLeftRadius: theme.radius.xl,
    borderTopRightRadius: theme.radius.xl,
    padding: theme.spacing.xl,
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: theme.spacing.sm,
  },
  title: { ...theme.typography.h3, color: theme.colors.foreground, flex: 1 },
  close: {
    width: 44,
    height: 44,
    alignItems: "center",
    justifyContent: "center",
  },
  body: { gap: theme.spacing.md, paddingBottom: theme.spacing.md },
});
