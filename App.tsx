import React, { useEffect } from "react";
import { KeyboardAvoidingView, StyleSheet } from "react-native";
import { StatusBar } from "expo-status-bar";
import { AppProviders } from "./src/app/providers/AppProviders";
import { RootNavigator } from "./src/app/navigation/RootNavigator";
import { useAuthStore } from "./src/shared/stores/authStore";
import { MockModeBadge } from "./src/shared/components/MockModeBadge";
import { AppDialogHost } from "./src/shared/components/AppDialog";

function AppContent() {
  const { initializeAuth } = useAuthStore();

  useEffect(() => {
    initializeAuth();
  }, [initializeAuth]);

  return (
    <>
      <StatusBar style="dark" />
      <MockModeBadge />
      {/* Covers every screen; modals are separate windows and wrap themselves */}
      <KeyboardAvoidingView style={styles.root} behavior="padding">
        <RootNavigator />
      </KeyboardAvoidingView>
      <AppDialogHost />
    </>
  );
}

export default function App() {
  return (
    <AppProviders>
      <AppContent />
    </AppProviders>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
});
