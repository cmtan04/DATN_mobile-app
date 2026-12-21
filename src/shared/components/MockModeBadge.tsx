import React from "react";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { isMockModeEnabled, MOCK_MOBILE_USER } from "@/shared/services/mock";
import { useAuthStore } from "@/shared/stores/authStore";
import { theme } from "@/app/theme";

export const MockModeBadge: React.FC = () => {
  const { isAuthenticated, setAuth } = useAuthStore();

  if (!isMockModeEnabled()) {
    return null;
  }

  const handleDemoLogin = async () => {
    await setAuth(
      {
        id: MOCK_MOBILE_USER.id,
        email: MOCK_MOBILE_USER.email,
        userRole: MOCK_MOBILE_USER.role,
        status: "ACTIVE",
        profile: {
          fullName: MOCK_MOBILE_USER.fullName,
          phoneNumber: MOCK_MOBILE_USER.phoneNumber,
        },
      },
      "mock-mobile-access-token",
      "mock-mobile-refresh-token"
    );
  };

  return (
    <View style={styles.bar}>
      <View style={styles.left}>
        <Ionicons name="flask-outline" size={14} color={theme.colors.accent} />
        <Text style={styles.text}>MOCK MODE · OTP 123456</Text>
      </View>
      {!isAuthenticated && (
        <TouchableOpacity style={styles.btn} onPress={handleDemoLogin}>
          <Text style={styles.btnText}>Demo Login</Text>
        </TouchableOpacity>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  bar: {
    backgroundColor: "#0F172A",
    paddingHorizontal: 14,
    paddingVertical: 6,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  left: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  text: {
    color: "#F8FAFC",
    fontSize: 11,
    fontWeight: "600",
  },
  btn: {
    backgroundColor: theme.colors.primary,
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 6,
  },
  btnText: {
    color: "#FFFFFF",
    fontSize: 11,
    fontWeight: "700",
  },
});
