import React from "react";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { AuthStackParamList } from "./types";
import { theme } from "@/app/theme";
import {
  SignInScreen,
  SignUpScreen,
  ForgotPasswordScreen,
  OtpVerifyScreen,
  ResetPasswordScreen,
  OwnerRegisterScreen,
} from "@/modules/auth";

const Stack = createNativeStackNavigator<AuthStackParamList>();

export const AuthNavigator: React.FC = () => {
  return (
    <Stack.Navigator
      screenOptions={{
        headerStyle: { backgroundColor: theme.colors.surface },
        headerTintColor: theme.colors.primary,
        headerTitleStyle: { fontWeight: "700" },
        contentStyle: { backgroundColor: theme.colors.background },
      }}
    >
      <Stack.Screen
        name="SignIn"
        component={SignInScreen}
        options={{ title: "Đăng nhập", headerShown: false }}
      />
      <Stack.Screen
        name="SignUp"
        component={SignUpScreen}
        options={{ title: "Đăng ký tài khoản" }}
      />
      <Stack.Screen
        name="ForgotPassword"
        component={ForgotPasswordScreen}
        options={{ title: "Quên mật khẩu" }}
      />
      <Stack.Screen
        name="OtpVerify"
        component={OtpVerifyScreen}
        options={{ title: "Xác thực OTP" }}
      />
      <Stack.Screen
        name="ResetPassword"
        component={ResetPasswordScreen}
        options={{ title: "Đặt lại mật khẩu" }}
      />
      <Stack.Screen
        name="OwnerRegister"
        component={OwnerRegisterScreen}
        options={{ title: "Đăng ký Chủ nhà" }}
      />
    </Stack.Navigator>
  );
};
