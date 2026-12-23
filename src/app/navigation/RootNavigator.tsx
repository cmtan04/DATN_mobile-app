import React, { useState } from "react";
import { View, ActivityIndicator, StyleSheet, Text } from "react-native";
import {
  NavigationContainer,
  useNavigationContainerRef,
} from "@react-navigation/native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { RootStackParamList } from "./types";
import { AuthNavigator } from "./AuthNavigator";
import { MainTabNavigator } from "./MainTabNavigator";
import { useAuthStore } from "@/shared/stores/authStore";
import { useNotificationStream } from "@/shared/hooks/useNotificationStream";
import { usePushNotifications } from "@/shared/hooks/usePushNotifications";
import { theme } from "@/app/theme";

import {
  LocationListScreen,
  LocationDetailScreen,
} from "@/modules/location";
import {
  BookingTicketScreen,
  LocationBookingScreen,
} from "@/modules/booking";
import {
  PaymentQRCodeScreen,
  PaymentResultScreen,
} from "@/modules/payment";
import {
  MyBookingsScreen,
  EditProfileScreen,
  ChangePasswordScreen,
  NotificationsScreen,
  OwnerRequestScreen,
} from "@/modules/user";
import { SupportScreen } from "@/modules/support";

const Stack = createNativeStackNavigator<RootStackParamList>();

export const RootNavigator: React.FC = () => {
  const { isLoading } = useAuthStore();
  const [isNavigationReady, setIsNavigationReady] = useState(false);
  const navigationRef = useNavigationContainerRef<RootStackParamList>();
  usePushNotifications(navigationRef, isNavigationReady);
  useNotificationStream();

  if (isLoading) {
    return (
      <View style={styles.splashContainer}>
        <ActivityIndicator size="large" color={theme.colors.primary} />
        <Text style={styles.splashText}>Đang nạp ứng dụng...</Text>
      </View>
    );
  }

  return (
    <NavigationContainer
      ref={navigationRef}
      onReady={() => setIsNavigationReady(true)}
    >
      <Stack.Navigator
        screenOptions={{
          headerStyle: { backgroundColor: theme.colors.surface },
          headerTintColor: theme.colors.primary,
          headerTitleStyle: { fontWeight: "700" },
          contentStyle: { backgroundColor: theme.colors.background },
        }}
      >
        <Stack.Screen
          name="MainTabs"
          component={MainTabNavigator}
          options={{ headerShown: false }}
        />
        <Stack.Screen
          name="Auth"
          component={AuthNavigator}
          options={{ headerShown: false }}
        />
        <Stack.Screen
          name="LocationList"
          component={LocationListScreen}
          options={{ headerShown: false }}
        />
        <Stack.Screen
          name="LocationDetail"
          component={LocationDetailScreen}
          options={{ headerShown: false }}
        />
        <Stack.Screen
          name="LocationBooking"
          component={LocationBookingScreen}
          options={{ title: "Xác nhận đặt phòng" }}
        />
        <Stack.Screen
          name="PaymentQRCode"
          component={PaymentQRCodeScreen}
          options={{ title: "Quét mã thanh toán" }}
        />
        <Stack.Screen
          name="PaymentResult"
          component={PaymentResultScreen}
          options={{ title: "Kết quả đặt phòng", headerBackVisible: false }}
        />
        <Stack.Screen
          name="BookingTicket"
          component={BookingTicketScreen}
          options={{ title: "Vé điện tử Check-in" }}
        />
        <Stack.Screen
          name="MyBookings"
          component={MyBookingsScreen}
          options={{ title: "Lịch sử đặt phòng" }}
        />
        <Stack.Screen
          name="EditProfile"
          component={EditProfileScreen}
          options={{ title: "Chỉnh sửa hồ sơ" }}
        />
        <Stack.Screen
          name="ChangePassword"
          component={ChangePasswordScreen}
          options={{ title: "Đổi mật khẩu" }}
        />
        <Stack.Screen
          name="Notifications"
          component={NotificationsScreen}
          options={{ title: "Thông báo cá nhân" }}
        />
        <Stack.Screen
          name="Support"
          component={SupportScreen}
          options={{ title: "Hỗ trợ khách hàng" }}
        />
        <Stack.Screen
          name="OwnerRequest"
          component={OwnerRequestScreen}
          options={{ title: "Trở thành chủ nhà" }}
        />
      </Stack.Navigator>
    </NavigationContainer>
  );
};

const styles = StyleSheet.create({
  splashContainer: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: theme.colors.background,
  },
  splashText: {
    ...theme.typography.body,
    color: theme.colors.mutedForeground,
    marginTop: theme.spacing.md,
  },
});
