import { fork, type ChildProcess } from "node:child_process";
import { once } from "node:events";
import * as http from "node:http";
import * as path from "node:path";
import axios, { AxiosError, type AxiosResponse, type InternalAxiosRequestConfig } from "axios";
import React from "react";
import { Alert } from "react-native";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, jest } from "@jest/globals";
import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react-native";
import { NavigationContainer } from "@react-navigation/native";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { axiosClient } from "@/shared/api/axiosClient";
import { locationCatalog } from "@/shared/api/locationCatalog";
import { AuthNavigator } from "@/app/navigation/AuthNavigator";
import { authService } from "@/modules/auth/services/authService";
import { bookingService } from "@/modules/booking/services/bookingService";
import { BookingTicketScreen } from "@/modules/booking/screens/BookingTicketScreen";
import { ticketCache } from "@/modules/booking/utils/ticketUtils";
import { LocationQuestionsSection } from "@/modules/location/components/LocationQuestionsSection";
import { questionService } from "@/modules/location/services/questionService";
import { paymentService } from "@/modules/payment/services/paymentService";
import { MyBookingsScreen } from "@/modules/user/screens/MyBookingsScreen";
import { NotificationsScreen } from "@/modules/user/screens/NotificationsScreen";
import * as mobileApi from "@/shared/api/axiosClient";
import { useNotificationStream } from "@/shared/hooks/useNotificationStream";
import { resolveNotificationNavigationTarget } from "@/shared/utils/notificationNavigation";
import { userService } from "@/modules/user/services/userService";
import { useAuthStore } from "@/shared/stores/authStore";

jest.mock("react-native-qrcode-svg", () => () => null);
jest.mock("expo-clipboard", () => ({ setStringAsync: jest.fn(async () => true) }));

const describeLive = process.env.LIVE_E2E === "1" ? describe : describe.skip;
const BE_DIR =
  process.env.BE_DATN_DIR ?? path.resolve(__dirname, "../../be-datn");
const HELPER = path.resolve(__dirname, "helpers/uc07-live-backend.cjs");
const LIVE_URL = "http://127.0.0.1:8107";
const SLOW = { timeout: 10_000 };

const nodeHttpAdapter = (config: InternalAxiosRequestConfig): Promise<AxiosResponse> =>
  new Promise((resolve, reject) => {
    const rawUrl = config.url?.startsWith("http")
      ? config.url
      : `${(config.baseURL || LIVE_URL).replace(/\/+$/, "")}/${(config.url || "").replace(/^\/+/, "")}`;
    const target = new URL(rawUrl);
    for (const [k, v] of Object.entries((config.params ?? {}) as Record<string, unknown>)) {
      if (v !== undefined && v !== null) target.searchParams.set(k, String(v));
    }
    const bodyStr =
      typeof config.data === "string"
        ? config.data
        : config.data !== undefined && config.data !== null
          ? JSON.stringify(config.data)
          : undefined;
    const reqHeaders: Record<string, string> = {};
    const configHeaders =
      typeof (config.headers as { toJSON?: () => Record<string, unknown> })?.toJSON === "function"
        ? (config.headers as { toJSON: () => Record<string, unknown> }).toJSON()
        : ((config.headers as unknown as Record<string, unknown>) || {});
    for (const [k, v] of Object.entries(configHeaders)) {
      if (v !== undefined && v !== null) reqHeaders[k] = String(v);
    }
    if (bodyStr && !reqHeaders["Content-Length"] && !reqHeaders["content-length"]) {
      reqHeaders["Content-Length"] = String(Buffer.byteLength(bodyStr));
    }
    const req = http.request(
      target,
      { method: (config.method || "GET").toUpperCase(), headers: reqHeaders },
      (res) => {
        const chunks: Buffer[] = [];
        res.on("data", (c: Buffer) => chunks.push(c));
        res.on("end", () => {
          const text = Buffer.concat(chunks).toString("utf8");
          let parsed: unknown = text;
          try {
            parsed = text ? JSON.parse(text) : {};
          } catch {
            /* plain text */
          }
          const status = res.statusCode || 500;
          const response: AxiosResponse = {
            data: parsed,
            status,
            statusText: res.statusMessage || "",
            headers: res.headers as Record<string, string>,
            config,
          };
          if (status >= 200 && status < 300) resolve(response);
          else
            reject(
              new AxiosError(`Request failed with status code ${status}`, undefined, config, req, response)
            );
        });
      }
    );
    req.on("error", reject);
    if (bodyStr) req.write(bodyStr);
    req.end();
  });

/** Enough of XMLHttpRequest for react-native-sse, passing on data as it arrives. */
class StreamingXhr {
  static LOADING = 3;
  static DONE = 4;
  static live = new Set<StreamingXhr>();
  readyState = 0;
  status = 0;
  responseText = "";
  onreadystatechange?: () => void;
  onerror?: () => void;
  private url = "";
  private headers: Record<string, string> = {};
  private req?: http.ClientRequest;
  open(_method: string, url: string) {
    this.url = url;
  }
  setRequestHeader(name: string, value: string) {
    this.headers[name] = value;
  }
  private move(state: number) {
    this.readyState = state;
    act(() => this.onreadystatechange?.());
  }
  send() {
    this.req = http.get(this.url, { headers: this.headers }, (res) => {
      StreamingXhr.live.add(this);
      this.status = res.statusCode ?? 0;
      res.on("data", (chunk: Buffer) => {
        this.responseText += chunk.toString("utf8");
        this.move(StreamingXhr.LOADING);
      });
      res.on("end", () => this.move(StreamingXhr.DONE));
      res.on("error", () => undefined);
    });
    this.req.on("error", () => this.onerror?.());
  }
  abort() {
    StreamingXhr.live.delete(this);
    this.req?.destroy();
  }
}

const LiveNotifications = () => {
  useNotificationStream();
  return (
    <NavigationContainer>
      <NotificationsScreen />
    </NavigationContainer>
  );
};

interface ReadyMsg {
  type: "ready";
  owner: { id: number; email: string };
  customer: { id: number; email: string };
  admin: { id: number; email: string };
  locked: { id: number; email: string };
  password: string;
  codes: Record<"soon" | "later" | "stuck" | "rejected" | "noShow" | "hourly", string>;
  locationId: number;
}
type Msg = ReadyMsg | { type: "cleaned" } | { type: "failed"; phase: string; code?: string };

const waitMsg = <T extends Msg["type"]>(child: ChildProcess, type: T, timeout = 60_000) =>
  new Promise<Extract<Msg, { type: T }>>((res, rej) => {
    const timer = setTimeout(() => done(new Error("IPC timeout: " + type)), timeout);
    const onMsg = (m: Msg) => {
      if (m.type === "failed") done(new Error(`${m.phase} ${m.code || ""}`));
      else if (m.type === type) done(undefined, m as Extract<Msg, { type: T }>);
    };
    const onExit = (code: number | null) => done(new Error("Fixture exited: " + code));
    const done = (err?: Error, val?: Extract<Msg, { type: T }>) => {
      clearTimeout(timer);
      child.off("message", onMsg);
      child.off("exit", onExit);
      if (err) rej(err);
      else if (val) res(val);
    };
    child.on("message", onMsg);
    child.once("exit", onExit);
  });

/** The buttons and texts of one booking card. */
const cardOf = async (code: string) => {
  let node = await screen.findByText(`#${code}`, {}, SLOW);
  while (within(node).queryByText("Xem chi tiết") === null) {
    if (!node.parent) throw new Error("No card for " + code);
    node = node.parent;
  }
  return within(node);
};

const fillAccount = async () => {
  fireEvent.changeText(await screen.findByLabelText("Tìm ngân hàng", {}, SLOW), "vietcombank");
  fireEvent.press(screen.getAllByLabelText(/^Chọn ngân hàng/)[0]);
  fireEvent.changeText(screen.getByLabelText("Số tài khoản nhận tiền"), "0123 456 789");
  fireEvent.changeText(screen.getByLabelText("Tên chủ tài khoản"), "Nguyen Van A");
};

const bookingOf = async (code: string) =>
  (await bookingService.getMyBookings({ search: code })).data[0];

describeLive("Customer API sync against a real backend", () => {
  let child: ChildProcess;
  let fixture: ReadyMsg;
  const origBaseUrl = axiosClient.defaults.baseURL;
  const origAdapter = axiosClient.defaults.adapter;

  const signIn = async ({ email }: { email: string }) => {
    const { accessToken = "", refreshToken = "" } = await authService.login({
      email,
      password: fixture.password,
    });
    const me = await axiosClient.get("/users/me", {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    await act(() => useAuthStore.getState().setAuth(me.data, accessToken, refreshToken));
  };

  const show = (ui: React.ReactElement) =>
    render(
      <QueryClientProvider
        client={
          new QueryClient({
            defaultOptions: {
              queries: { retry: false, gcTime: 0 },
              mutations: { gcTime: 0 },
            },
          })
        }
      >
        {ui}
      </QueryClientProvider>
    );
  const showBookings = () =>
    show(
      <MyBookingsScreen
        navigation={{ navigate: jest.fn() } as never}
        route={{ key: "mb", name: "MyBookings", params: undefined }}
      />
    );
  const showTicket = (bookingCode: string) =>
    show(
      <BookingTicketScreen
        navigation={{ goBack: jest.fn() } as never}
        route={{ key: "t", name: "BookingTicket", params: { bookingCode } }}
      />
    );

  beforeAll(async () => {
    child = fork(HELPER, [], {
      cwd: BE_DIR,
      env: { ...process.env, VITE_API_BASE_URL: LIVE_URL },
      stdio: ["ignore", "pipe", "pipe", "ipc"],
    });
    fixture = await waitMsg(child, "ready");
    axiosClient.defaults.baseURL = LIVE_URL;
    axiosClient.defaults.adapter = nodeHttpAdapter;
    await signIn(fixture.customer);
  }, 60_000);

  beforeEach(() => {
    jest.spyOn(Alert, "alert").mockImplementation(() => {});
  });
  afterEach(() => {
    jest.restoreAllMocks();
  });

  afterAll(async () => {
    await act(() => useAuthStore.getState().logout());
    axiosClient.defaults.baseURL = origBaseUrl;
    axiosClient.defaults.adapter = origAdapter;
    if (!child) return;
    const cleaned = waitMsg(child, "cleaned", 20_000);
    const exited = once(child, "exit");
    child.send("stop");
    await cleaned;
    await exited;
  }, 30_000);

  it("shows the host number on the ticket only inside 72 hours, and forgets it on logout", async () => {
    const { soon, later } = fixture.codes;
    showTicket(soon);
    expect(
      await screen.findByLabelText("Gọi chủ phòng 0901234567", {}, SLOW)
    ).toBeTruthy();
    screen.unmount();
    showTicket(later);
    expect(await screen.findByText(/^Số điện thoại hiện từ 14:00/, {}, SLOW)).toBeTruthy();
    expect(screen.queryByText(/0901234567/)).toBeNull();
    screen.unmount();

    await waitFor(async () => expect(await ticketCache.get(later)).not.toBeNull());
    await act(() => useAuthStore.getState().logout());
    expect(await ticketCache.get(soon)).toBeNull();
    expect(await ticketCache.get(later)).toBeNull();
    await signIn(fixture.customer);
  }, 40_000);

  it("cancels a paid booking with a bank from the list", async () => {
    const { later } = fixture.codes;
    showBookings();
    fireEvent.press((await cardOf(later)).getByText("Hủy đơn"));
    await fillAccount();
    fireEvent.press(screen.getByText("Xác nhận hủy phòng"));
    await waitFor(async () => {
      expect((await cardOf(later)).getByText(/^Chờ duyệt hoàn tiền \(150\.000 đ\)$/)).toBeTruthy();
    }, SLOW);
    expect(await bookingOf(later)).toMatchObject({ status: 3, refundStatus: "PENDING" });
  }, 40_000);

  it("sends a new refund account once, and explains a rejected refund", async () => {
    const { stuck, rejected } = fixture.codes;
    showBookings();
    const card = await cardOf(stuck);
    expect(card.getByText("Quản trị viên đã hủy đơn: Phòng gặp sự cố")).toBeTruthy();
    expect(card.getByText("Lý do cần cập nhật: Số tài khoản không tồn tại")).toBeTruthy();
    const refused = await cardOf(rejected);
    expect(refused.getByText("Lý do từ chối: Đơn đã được hoàn trước đó")).toBeTruthy();
    expect(refused.getByText("Zalo hỗ trợ: 0900000000")).toBeTruthy();

    fireEvent.press(card.getByText("Cập nhật tài khoản nhận tiền"));
    await fillAccount();
    fireEvent.press(screen.getByLabelText("Gửi tài khoản nhận tiền"));
    await waitFor(async () => {
      expect((await cardOf(stuck)).getByText(/^Chờ duyệt hoàn tiền/)).toBeTruthy();
    }, SLOW);
    const [bank] = await paymentService.getBanks();
    await expect(
      paymentService.updateRefundAccount({
        bookingCode: stuck,
        bankBin: bank.bin,
        accountNumber: "0123456789",
        accountHolder: "NGUYEN VAN A",
      })
    ).rejects.toMatchObject({ response: { status: 409 } });
  }, 40_000);

  it("answers a no-show report once", async () => {
    const { noShow } = fixture.codes;
    showBookings();
    await cardOf(noShow);
    fireEvent.press(screen.getAllByText("Khách không đến")[0]);
    const card = await cardOf(noShow);
    expect(card.getByText(/^Hạn phản hồi: \d\d:\d\d \d\d\/\d\d\/\d{4}$/)).toBeTruthy();
    fireEvent.press(card.getByText("Tôi đã đến"));
    fireEvent.changeText(screen.getByLabelText("Mô tả việc bạn đã đến"), "Tôi đến lúc 15:00");
    fireEvent.press(screen.getByLabelText("Gửi phản hồi đã đến"));
    await waitFor(async () => {
      expect((await cardOf(noShow)).getByText("Đang chờ quản trị viên xem xét")).toBeTruthy();
    }, SLOW);
    await expect(bookingService.claimArrival(noShow, "Lần nữa")).rejects.toMatchObject({
      response: { status: 409 },
    });
  }, 40_000);

  it("shows hourly stays in Vietnam time and hides types the admin turned off", async () => {
    showBookings();
    expect((await cardOf(fixture.codes.hourly)).getByText(/^14:00 – 17:00, /)).toBeTruthy();
    const types = await locationCatalog.getLocationTypes();
    expect(types.map((t) => t.code)).toContain("VILLA");
    expect(types.map((t) => t.code)).not.toContain("UC07OFF");
  }, 40_000);

  it("asks a question that only the asker sees until it is answered", async () => {
    const { locationId } = fixture;
    show(<LocationQuestionsSection locationId={locationId} isOwner={false} onSignIn={jest.fn()} />);
    const input = await screen.findByLabelText("Nội dung câu hỏi", {}, SLOW);
    fireEvent.changeText(input, "Gọi tôi qua số 0912345678 nhé");
    fireEvent.press(screen.getByLabelText("Gửi câu hỏi"));
    expect(await screen.findByText(/không được chứa/, {}, SLOW)).toBeTruthy();

    fireEvent.changeText(input, "Phòng có bếp không?");
    fireEvent.press(screen.getByLabelText("Gửi câu hỏi"));
    expect(await screen.findByText("Đang chờ trả lời", {}, SLOW)).toBeTruthy();
    screen.unmount();

    await act(() => useAuthStore.getState().logout());
    expect((await questionService.getLocationQuestions(locationId)).data).toEqual([]);

    // Hosts sign in to the management site, so they need their own client here.
    const host = axios.create({ baseURL: LIVE_URL, adapter: nodeHttpAdapter });
    const login = await host.post("/auth/sign-in", {
      email: fixture.owner.email,
      password: fixture.password,
      audience: "cms",
    });
    const headers = { Authorization: `Bearer ${login.data.accessToken}` };
    const { data } = await host.get("/owner/questions", { headers });
    await host.patch(
      `/owner/questions/${data.data[0].id}/answer`,
      { answer: "Có, đủ dụng cụ." },
      { headers }
    );
    const [answered] = (await questionService.getLocationQuestions(locationId)).data;
    expect(answered).toMatchObject({ answer: "Có, đủ dụng cụ.", isMine: false });
  }, 40_000);

  it("shows the answer to a question at once, without pulling to refresh", async () => {
    const realXhr = global.XMLHttpRequest;
    global.XMLHttpRequest = StreamingXhr as never;
    jest.replaceProperty(mobileApi, "BASE_URL", LIVE_URL);
    try {
      await signIn(fixture.customer);
      await questionService.createQuestion(fixture.locationId, "Có chỗ để xe không?");
      show(<LiveNotifications />);
      await waitFor(() => expect(StreamingXhr.live.size).toBe(1), SLOW);
      const items = () => screen.queryAllByTestId(/^notification-item-/).length;
      const before = (await userService.getMyNotifications()).items.length;
      await waitFor(() => expect(items()).toBe(before), SLOW);

      const host = axios.create({ baseURL: LIVE_URL, adapter: nodeHttpAdapter });
      const login = await host.post("/auth/sign-in", {
        email: fixture.owner.email,
        password: fixture.password,
        audience: "cms",
      });
      const headers = { Authorization: `Bearer ${login.data.accessToken}` };
      const { data } = await host.get("/owner/questions", { headers });
      const asked = data.data.find((q: { content: string }) => q.content === "Có chỗ để xe không?");
      await host.patch(`/owner/questions/${asked.id}/answer`, { answer: "Có, miễn phí." }, { headers });

      await waitFor(() => expect(items()).toBe(before + 1), SLOW);
      const [newest] = (await userService.getMyNotifications()).items;
      expect(resolveNotificationNavigationTarget(newest)).toEqual({
        screen: "LocationDetail",
        params: { locationId: fixture.locationId },
      });

      await act(() => useAuthStore.getState().logout());
      expect(StreamingXhr.live.size).toBe(0);
    } finally {
      global.XMLHttpRequest = realXhr;
    }
  }, 40_000);

  it("lets a locked customer ask at sign-in, be refused, ask again and get in", async () => {
    const { admin, locked, password } = fixture;
    await act(() => useAuthStore.getState().logout());
    const office = axios.create({ baseURL: LIVE_URL, adapter: nodeHttpAdapter });
    const login = await office.post("/auth/sign-in", { email: admin.email, password, audience: "cms" });
    office.defaults.headers.common.Authorization = `Bearer ${login.data.accessToken}`;
    const setStatus = (body: object) => office.patch(`/admin/users/${locked.id}/status`, body);
    const waiting = async () =>
      (await office.get("/admin/account-unlock-requests", { params: { status: "PENDING" } })).data.data;
    await setStatus({ status: 2, reason: "Đăng nội dung sai" });

    show(
      <NavigationContainer>
        <AuthNavigator />
      </NavigationContainer>
    );
    const press = (name: string) => fireEvent.press(screen.getByRole("button", { name }));
    const signInWith = (secret: string) => {
      fireEvent.changeText(screen.getByPlaceholderText("nhap.email@example.com"), locked.email);
      fireEvent.changeText(screen.getByPlaceholderText("••••••••"), secret);
      press("Đăng Nhập");
    };
    // Someone without the password learns nothing about the lock.
    signInWith("Wrong-password-1");
    await screen.findByText(/mật khẩu không/i, {}, SLOW);
    expect(screen.queryByText(/Đăng nội dung sai/)).toBeNull();

    signInWith(password);
    await screen.findByText(/Đăng nội dung sai/, {}, SLOW);
    const ask = async (message: string) => {
      fireEvent.changeText(screen.getByLabelText("Lời nhắn cho quản trị viên"), message);
      press("Gửi yêu cầu mở khóa");
      await screen.findByText(/Đang chờ quản trị viên xử lý/, {}, SLOW);
      const rows = await waiting();
      expect(rows).toMatchObject([{ message, user: { id: locked.id } }]);
      return rows[0].id;
    };
    const id = await ask("Tôi đã gỡ nội dung");
    await office.patch(`/admin/account-unlock-requests/${id}/reject`, { reason: "Vẫn còn một bài" });

    press("Kiểm tra lại");
    await screen.findByText(/Vẫn còn một bài/, {}, SLOW);
    await ask("Đã gỡ nốt");
    await setStatus({ status: 0 });
    expect(await waiting()).toEqual([]);

    press("Kiểm tra lại");
    await waitFor(() => expect(useAuthStore.getState().user?.email).toBe(locked.email), SLOW);
    expect(useAuthStore.getState().isAuthenticated).toBe(true);
  }, 40_000);
});
