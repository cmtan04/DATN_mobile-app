import React from "react";
import { Alert, Text } from "react-native";
import { afterEach, describe, expect, it, jest } from "@jest/globals";
import { act, fireEvent, render, screen } from "@testing-library/react-native";
import { NavigationContainer, createNavigationContainerRef } from "@react-navigation/native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { authService } from "@/modules/auth/services/authService";
import { axiosClient } from "@/shared/api/axiosClient";
import { useAuthStore } from "@/shared/stores/authStore";
import { AuthNavigator } from "./AuthNavigator";
import { RootStackParamList } from "./types";

const Stack = createNativeStackNavigator<RootStackParamList>();
const Home = () => <Text>Trang chủ</Text>;

describe("AuthNavigator", () => {
  afterEach(() => {
    jest.restoreAllMocks();
    act(() => useAuthStore.setState({ user: null, isAuthenticated: false }));
  });

  const openAuth = (params: RootStackParamList["Auth"]) => {
    const ref = createNavigationContainerRef<RootStackParamList>();
    render(
      <QueryClientProvider
        client={new QueryClient({ defaultOptions: { mutations: { gcTime: 0 }, queries: { gcTime: 0 } } })}
      >
        <NavigationContainer ref={ref}>
          <Stack.Navigator>
            <Stack.Screen name="MainTabs" component={Home} />
            <Stack.Screen name="Auth" component={AuthNavigator} />
          </Stack.Navigator>
        </NavigationContainer>
      </QueryClientProvider>
    );
    act(() => ref.navigate("Auth", params));
    return ref;
  };

  const signIn = async () => {
    jest
      .spyOn(authService, "login")
      .mockResolvedValue({ accessToken: "a", refreshToken: "r" } as never);
    jest.spyOn(axiosClient, "get").mockResolvedValue({
      data: { id: 1, email: "e2e@test.vn", userRole: 2 },
    } as never);
    fireEvent.changeText(
      await screen.findByPlaceholderText("nhap.email@example.com"),
      "e2e@test.vn"
    );
    fireEvent.changeText(screen.getByPlaceholderText("••••••••"), "secret123");
    fireEvent.press(screen.getByText("Đăng Nhập"));
  };

  it("returns to the app after a new customer verifies the email and signs in", async () => {
    jest.spyOn(authService, "verifyEmail").mockResolvedValue({ message: "ok" } as never);
    const alert = jest.spyOn(Alert, "alert").mockImplementation(() => {});
    const ref = openAuth({ screen: "SignIn" });
    act(() => ref.navigate("Auth", { screen: "OtpVerify", params: { email: "e2e@test.vn", purpose: "REG" } }));

    const input = await screen.findByText("Xác Thực OTP");
    for (let i = 0; i < 6; i++) fireEvent.changeText(screen.getByTestId(`otp-input-${i}`), "1");
    await act(async () => fireEvent.press(input));
    const buttons = alert.mock.calls[0][2];
    act(() => buttons?.[0].onPress?.());
    await signIn();

    expect(await screen.findByText("Trang chủ")).toBeTruthy();
    expect(ref.getCurrentRoute()?.name).toBe("MainTabs");
  });

  it("returns to the app after a plain sign-in", async () => {
    const ref = openAuth({ screen: "SignIn" });
    await signIn();
    expect(await screen.findByText("Trang chủ")).toBeTruthy();
    expect(ref.getCurrentRoute()?.name).toBe("MainTabs");
  });
});
