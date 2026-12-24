import React from "react";
import { AxiosError } from "axios";
import { beforeEach, describe, expect, it, jest } from "@jest/globals";
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react-native";
import { NavigationContainer } from "@react-navigation/native";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { AuthNavigator } from "@/app/navigation/AuthNavigator";
import { axiosClient } from "@/shared/api/axiosClient";
import { useAuthStore } from "@/shared/stores/authStore";
import { getMockSecureStoreSnapshot, resetMockSecureStore } from "../src/test/setup";

const request = {
  id: 5,
  message: "Tôi đã sửa",
  status: "PENDING",
  rejectReason: null as string | null,
  createdAt: "2026-12-23T04:00:00.000Z",
  decidedAt: null,
};
const refusal = (status: number, data: object) =>
  new AxiosError("refused", "ERR_BAD_REQUEST", { data: "Pass1234" } as never, undefined, {
    status, data, statusText: "", headers: {}, config: {} as never,
  });
const locked = (changes: object = {}) =>
  refusal(401, {
    code: "AUTH_ACCOUNT_BLOCKED",
    message: "Tài khoản đã bị khóa",
    lock: {
      reason: "Đăng nội dung sai",
      lockedAt: "2026-12-23T03:00:00.000Z",
      unlockRequest: null,
      ...changes,
    },
  });

const post = jest.spyOn(axiosClient, "post");
const press = (name: string) => fireEvent.press(screen.getByRole("button", { name }));
const emailBox = () => screen.queryByPlaceholderText("nhap.email@example.com");
const box = () => screen.queryByLabelText("Lời nhắn cho quản trị viên");
const isDisabled = (name: string) =>
  screen.getByRole("button", { name }).props.accessibilityState.disabled;

const signIn = async (error: unknown) => {
  const client = new QueryClient({ defaultOptions: { queries: { gcTime: 0 } } });
  render(
    <QueryClientProvider client={client}>
      <NavigationContainer>
        <AuthNavigator />
      </NavigationContainer>
    </QueryClientProvider>
  );
  post.mockRejectedValueOnce(error);
  fireEvent.changeText(emailBox()!, "khach@example.com");
  fireEvent.changeText(screen.getByPlaceholderText("••••••••"), "Pass1234");
  press("Đăng Nhập");
  return client;
};
const signInLocked = async (changes?: object) => {
  const client = await signIn(locked(changes));
  await screen.findByText(/^Tài khoản .*bị khóa/);
  return client;
};
const ask = (message: string) => {
  fireEvent.changeText(box()!, message);
  press("Gửi yêu cầu mở khóa");
};

describe("UC-01.1: a locked account asks for unlocking at sign-in", () => {
  beforeEach(() => {
    resetMockSecureStore();
    post.mockReset();
    act(() => useAuthStore.setState({ user: null, isAuthenticated: false, isLoading: false }));
  });

  it("shows why instead of the form, keeping nothing on the device", async () => {
    const client = await signInLocked();
    expect(screen.getByText(/Đăng nội dung sai/)).toBeTruthy();
    expect(screen.getByText("Tài khoản bị khóa từ 10:00 23/12/2026")).toBeTruthy();
    expect(emailBox()).toBeNull();
    expect(screen.queryByText("Tài khoản đã bị khóa")).toBeNull();
    expect(screen.queryByText(/Đăng ký/)).toBeNull();
    expect(JSON.stringify(getMockSecureStoreSnapshot())).not.toContain("Pass1234");
    await waitFor(() => expect(client.getMutationCache().getAll()).toEqual([]));
  });

  it("says so when no reason or time was saved", async () => {
    await signInLocked({ reason: null, lockedAt: null });
    expect(screen.getByText(/Không có lý do được lưu/)).toBeTruthy();
    expect(screen.getByText("Tài khoản đang bị khóa")).toBeTruthy();
  });

  it.each([
    ["a wrong password", { code: "AUTH_INVALID_CREDENTIALS", message: "Sai thông tin" }],
    ["an answer without the lock", { code: "AUTH_ACCOUNT_BLOCKED", message: "Sai thông tin" }],
  ])("keeps the form after %s", async (_, data) => {
    await signIn(refusal(401, data));
    expect(await screen.findByText("Sai thông tin")).toBeTruthy();
    expect(emailBox()!.props.value).toBe("khach@example.com");
    expect(box()).toBeNull();
  });

  it("sends one trimmed message, then waits", async () => {
    const client = await signInLocked();
    expect(box()!.props.maxLength).toBe(1000);
    post.mockResolvedValueOnce({ data: request } as never);
    fireEvent.changeText(box()!, "  Tôi đã sửa ");
    const { onClick } = screen.getByRole("button", { name: "Gửi yêu cầu mở khóa" }).props;
    act(() => {
      onClick({ stopPropagation: () => undefined });
      onClick({ stopPropagation: () => undefined });
    });
    expect(await screen.findByText(/Đang chờ quản trị viên/)).toBeTruthy();
    expect(box()).toBeNull();
    expect(post.mock.calls.slice(1)).toEqual([
      ["/auth/unlock-requests", { email: "khach@example.com", password: "Pass1234", message: "Tôi đã sửa" }],
    ]);
    expect(JSON.stringify(getMockSecureStoreSnapshot())).not.toContain("Pass1234");
    expect(client.getMutationCache().getAll()).toEqual([]);
  });

  it("asks for a message", async () => {
    await signInLocked();
    ask("   ");
    expect(await screen.findByText("Vui lòng nhập lời nhắn.")).toBeTruthy();
    expect(post).toHaveBeenCalledTimes(1);
  });

  it("shows why the last request was rejected, and lets them ask again", async () => {
    await signInLocked({ unlockRequest: { ...request, status: "REJECTED", rejectReason: "Chưa đủ" } });
    expect(screen.getByText(/Chưa đủ/)).toBeTruthy();
    expect(screen.getByText(/Bạn đã gửi: Tôi đã sửa/)).toBeTruthy();
    expect(box()!.props.value).toBe("");
  });

  it.each([
    ["the reason given", refusal(409, { message: "Tài khoản này không bị khóa" }), /Tài khoản này không bị khóa/],
    ["a refused password", refusal(401, { message: "Sai thông tin" }), /Sai thông tin/],
    ["an unknown outcome", new AxiosError("Network Error"), /Chưa rõ kết quả/],
    ["a crash", refusal(500, { message: "Lỗi" }), /Chưa rõ kết quả/],
  ])("shows %s when sending fails, and keeps the message", async (_, error, text) => {
    await signInLocked();
    post.mockRejectedValueOnce(error);
    ask("Xin mở");
    expect(await screen.findByText(text)).toBeTruthy();
    expect(box()!.props.value).toBe("Xin mở");
  });

  it("does not offer again a message that was sent without an answer", async () => {
    await signInLocked();
    post.mockRejectedValueOnce(new AxiosError("Network Error"));
    ask("Xin mở");
    await screen.findByText(/Chưa rõ kết quả/);
    for (const unlockRequest of [request, { ...request, status: "REJECTED", rejectReason: "Chưa đủ" }]) {
      post.mockRejectedValueOnce(locked({ unlockRequest }));
      press("Kiểm tra lại");
      await screen.findByText(unlockRequest.rejectReason ? /Chưa đủ/ : /Đang chờ quản trị viên/);
    }
    expect(box()!.props.value).toBe("");
  });

  it("allows nothing else while sending or checking", async () => {
    await signInLocked();
    let refuse: (error: unknown) => void = () => undefined;
    const pending = () => post.mockReturnValueOnce(new Promise((_, reject) => (refuse = reject)) as never);
    pending();
    ask("Xin mở");
    await waitFor(() => expect(isDisabled("Dùng tài khoản khác")).toBe(true));
    expect(isDisabled("Kiểm tra lại")).toBe(true);
    await act(async () => refuse(refusal(409, { message: "Chưa được" })));
    await waitFor(() => expect(isDisabled("Kiểm tra lại")).toBe(false));
    pending();
    press("Kiểm tra lại");
    await waitFor(() => expect(isDisabled("Gửi yêu cầu mở khóa")).toBe(true));
    expect(isDisabled("Dùng tài khoản khác")).toBe(true);
    await act(async () => refuse(locked()));
    await waitFor(() => expect(isDisabled("Dùng tài khoản khác")).toBe(false));
  });

  it("enters the app once unlocked", async () => {
    await signInLocked();
    post.mockResolvedValueOnce({
      data: { accessToken: "a", refreshToken: "r", user: { id: 2, email: "khach@example.com", userRole: 2 } },
    } as never);
    press("Kiểm tra lại");
    await waitFor(() => expect(useAuthStore.getState().isAuthenticated).toBe(true));
    expect(post.mock.calls[1]).toEqual(post.mock.calls[0]);
  });

  it("shows the newest state when still locked", async () => {
    await signInLocked({ unlockRequest: request });
    post.mockRejectedValueOnce(
      locked({ unlockRequest: { ...request, status: "REJECTED", rejectReason: "Chưa đủ" } })
    );
    press("Kiểm tra lại");
    expect(await screen.findByText(/Chưa đủ/)).toBeTruthy();
    expect(screen.getByText("Tài khoản vẫn đang bị khóa.")).toBeTruthy();
  });

  it("returns to the form when refused for another reason", async () => {
    await signInLocked();
    post.mockRejectedValueOnce(refusal(401, { message: "Sai thông tin" }));
    press("Kiểm tra lại");
    expect(await screen.findByText("Sai thông tin")).toBeTruthy();
    expect(emailBox()!.props.value).toBe("khach@example.com");
    expect(screen.getByPlaceholderText("••••••••").props.value).toBe("");
  });

  it.each([
    ["too many tries", refusal(429, { message: "Thử lại sau" })],
    ["a crash", refusal(503, { message: "Thử lại sau" })],
    ["no answer", new AxiosError("Thử lại sau")],
  ])("stays after %s, then forgets the account on leaving it", async (_, error) => {
    await signInLocked();
    post.mockRejectedValueOnce(error);
    press("Kiểm tra lại");
    expect(await screen.findByText(/Thử lại sau/)).toBeTruthy();
    expect(screen.getByText(/Đăng nội dung sai/)).toBeTruthy();
    press("Dùng tài khoản khác");
    expect(emailBox()!.props.value).toBe("");
    expect(screen.getByPlaceholderText("••••••••").props.value).toBe("");
    expect(screen.queryByText(/Đăng nội dung sai|Thử lại sau/)).toBeNull();
  });
});
