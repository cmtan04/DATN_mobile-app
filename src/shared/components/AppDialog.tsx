import React from "react";
import {
  Alert as NativeAlert,
  AlertButton,
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { create } from "zustand";
import { theme } from "@/app/theme";

interface Dialog {
  title: string;
  message?: string;
  buttons: AlertButton[];
}

const useDialogs = create<{ queue: Dialog[] }>(() => ({ queue: [] }));

/** Same call as React Native's Alert, drawn by AppDialogHost on Android. */
export const Alert = {
  alert: (
    ...args: [title: string, message?: string, buttons?: AlertButton[]]
  ) => {
    // iOS cannot present a second Modal over an open sheet: the message would be lost
    if (Platform.OS !== "android") {
      NativeAlert.alert(...args);
      return;
    }
    const [title, message, buttons] = args;
    const dialog = {
      title,
      message,
      buttons: buttons?.length ? buttons : [{ text: "Đã hiểu" }],
    };
    useDialogs.setState(({ queue }) => ({ queue: [...queue, dialog] }));
  },
};

/** Mounted once at the app root; shows one dialog at a time. */
export const AppDialogHost: React.FC = () => {
  const dialog = useDialogs((state) => state.queue[0]);
  if (!dialog) return null;

  const { title, message, buttons } = dialog;
  const isDanger = buttons.some((button) => button.style === "destructive");

  const press = (button?: AlertButton) => {
    // A quick second tap must not run the action twice
    if (!button || useDialogs.getState().queue[0] !== dialog) return;
    useDialogs.setState(({ queue }) => ({ queue: queue.slice(1) }));
    button.onPress?.();
  };

  return (
    <Modal
      visible
      transparent
      statusBarTranslucent
      navigationBarTranslucent
      animationType="fade"
      onRequestClose={() =>
        press(
          buttons.length === 1
            ? buttons[0]
            : buttons.find((button) => button.style === "cancel")
        )
      }
    >
      <View style={styles.overlay}>
        <View style={styles.card} accessibilityViewIsModal>
          <ScrollView
            style={styles.scroll}
            contentContainerStyle={styles.content}
          >
            <View style={[styles.icon, isDanger && styles.iconDanger]}>
              <Ionicons
                name={isDanger ? "warning-outline" : "information-circle-outline"}
                size={26}
                color={isDanger ? theme.colors.danger : theme.colors.primary}
              />
            </View>
            <Text style={styles.title} accessibilityRole="header">
              {title}
            </Text>
            {!!message && <Text style={styles.message}>{message}</Text>}
          </ScrollView>
          <View style={styles.buttons}>
            {buttons.map((button) => (
              <TouchableOpacity
                key={button.text}
                style={[
                  styles.button,
                  button.style === "cancel" && styles.buttonCancel,
                  button.style === "destructive" && styles.buttonDanger,
                ]}
                onPress={() => press(button)}
                accessibilityRole="button"
              >
                <Text
                  style={[
                    styles.buttonText,
                    button.style === "cancel" && styles.buttonTextCancel,
                  ]}
                >
                  {button.text}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: theme.spacing.xxl,
    backgroundColor: "rgba(9, 9, 11, 0.5)",
  },
  card: {
    width: "100%",
    maxWidth: 360,
    maxHeight: "80%",
    padding: theme.spacing.xl,
    borderRadius: theme.radius.xl,
    backgroundColor: theme.colors.surface,
    ...theme.shadows.modal,
  },
  scroll: { flexGrow: 0 },
  content: { alignItems: "center", paddingBottom: theme.spacing.xl },
  icon: {
    width: 52,
    height: 52,
    marginBottom: theme.spacing.md,
    borderRadius: theme.radius.full,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: theme.colors.secondary,
  },
  iconDanger: { backgroundColor: "#FEF2F2" },
  title: {
    ...theme.typography.h3,
    fontSize: 17,
    textAlign: "center",
    color: theme.colors.foreground,
  },
  message: {
    ...theme.typography.body,
    marginTop: theme.spacing.xs,
    textAlign: "center",
    color: theme.colors.mutedForeground,
  },
  buttons: { flexDirection: "row", gap: theme.spacing.md },
  button: {
    flex: 1,
    minHeight: 48,
    paddingHorizontal: theme.spacing.sm,
    paddingVertical: theme.spacing.sm,
    borderRadius: theme.radius.md,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: theme.colors.primary,
  },
  buttonCancel: { backgroundColor: theme.colors.secondary },
  buttonDanger: { backgroundColor: theme.colors.danger },
  buttonText: {
    ...theme.typography.body,
    fontWeight: "600",
    textAlign: "center",
    color: theme.colors.surface,
  },
  buttonTextCancel: { color: theme.colors.primary },
});
