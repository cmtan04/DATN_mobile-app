import React from "react";
import { AccessibilityInfo, View, Text } from "react-native";
import { describe, it, expect, jest, beforeEach } from "@jest/globals";
import { render, fireEvent, waitFor, act } from "@testing-library/react-native";
import { NavigationContainer } from "@react-navigation/native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { NotificationsScreen } from "./NotificationsScreen";
import { axiosClient } from "@/shared/api/axiosClient";
import { useAuthStore } from "@/shared/stores/authStore";
import { RootStackParamList } from "@/app/navigation/types";
import { NotificationItem } from "@/shared/types";

const Stack = createNativeStackNavigator<RootStackParamList>();

const StubAuth = () => (
  <View>
    <Text>AUTH_SIGNIN_STUB</Text>
  </View>
);

const StubMyBookings = ({
  route,
}: {
  route: { params?: { refreshedAt?: number } };
}) => <Text>{`MY_BOOKINGS ${typeof route.params?.refreshedAt}`}</Text>;
const StubLocationDetail = ({
  route,
}: {
  route: { params: { locationId: number } };
}) => <Text>{`LOCATION ${route.params.locationId}`}</Text>;
const StubOwnerRequest = () => <Text>OWNER_REQUEST</Text>;

const makeNotification = (overrides: Partial<NotificationItem> = {}): NotificationItem => ({
  id: 1,
  userId: 10,
  type: "GENERAL",
  title: "Thanh toán thành công",
  message: "Đơn BK-101 đã được xác nhận.",
  isRead: false,
  createdAt: "2026-12-18T03:00:00.000Z",
  updatedAt: "2026-12-18T03:00:00.000Z",
  ...overrides,
});

const createTestQueryClient = () =>
  new QueryClient({
    defaultOptions: {
      queries: { retry: false, gcTime: 0 },
      mutations: { retry: false, gcTime: 0 },
    },
  });

const renderNotifications = (qc: QueryClient) =>
  render(
    <QueryClientProvider client={qc}>
      <NavigationContainer>
        <Stack.Navigator initialRouteName="Notifications">
          <Stack.Screen name="Notifications" component={NotificationsScreen} />
          <Stack.Screen name="Auth" component={StubAuth} />
          <Stack.Screen name="MyBookings" component={StubMyBookings} />
          <Stack.Screen name="OwnerRequest" component={StubOwnerRequest} />
          <Stack.Screen name="LocationDetail" component={StubLocationDetail} />
        </Stack.Navigator>
      </NavigationContainer>
    </QueryClientProvider>
  );

describe("NotificationsScreen UC-02.1", () => {
  beforeEach(() => {
    jest.restoreAllMocks();
    act(() => {
      useAuthStore.setState({
        user: { id: 10, email: "cust@example.com", userRole: 2 },
        isAuthenticated: true,
        isLoading: false,
      });
    });
  });

  it("blocks unauthenticated guest fetches and navigates to Auth SignIn on CTA tap", async () => {
    act(() => {
      useAuthStore.setState({ user: null, isAuthenticated: false, isLoading: false });
    });
    const getSpy = jest.spyOn(axiosClient, "get");

    const tree = renderNotifications(createTestQueryClient());
    expect(tree.getByText(/Vui lòng đăng nhập/i)).toBeTruthy();
    expect(getSpy).not.toHaveBeenCalled();

    fireEvent.press(tree.getByTestId("notifications-signin-button"));
    await waitFor(() => expect(tree.getByText("AUTH_SIGNIN_STUB")).toBeTruthy());
  });

  it("transitions cleanly to guest prompt when session expires while mounted", async () => {
    jest.spyOn(axiosClient, "get").mockResolvedValueOnce({
      data: {
        items: [makeNotification()],
        unreadCount: 1,
      },
    } as never);

    const tree = renderNotifications(createTestQueryClient());
    await waitFor(() => expect(tree.getByText("Đơn BK-101 đã được xác nhận.")).toBeTruthy());

    act(() => {
      useAuthStore.setState({ user: null, isAuthenticated: false, isLoading: false });
    });

    await waitFor(() => expect(tree.getByTestId("notifications-signin-button")).toBeTruthy());
    expect(tree.queryByText("Đơn BK-101 đã được xác nhận.")).toBeNull();
  });

  it("renders newest-first items, category labels with Chung fallback, and loading state", async () => {
    let resolveFetch!: (val: unknown) => void;
    jest.spyOn(axiosClient, "get").mockReturnValueOnce(
      new Promise((resolve) => {
        resolveFetch = resolve;
      }) as never
    );

    const tree = renderNotifications(createTestQueryClient());
    expect(tree.getByTestId("notifications-loading")).toBeTruthy();

    resolveFetch({
      data: {
        items: [
          makeNotification({
            id: 22,
            type: "PAYMENT_SUCCEEDED",
            title: "Mới nhất",
            message: "Nội dung mới",
            isRead: false,
          }),
          makeNotification({
            id: 21,
            type: "UNKNOWN_EVENT",
            title: "Thông báo cũ",
            message: "Nội dung cũ",
            isRead: true,
          }),
        ],
        unreadCount: 1,
      },
    });

    await waitFor(() => expect(tree.getByText("Mới nhất")).toBeTruthy());
    expect(tree.getByText("Thanh toán thành công")).toBeTruthy();
    expect(tree.getByText("Chung")).toBeTruthy();
    expect(tree.getByTestId("notification-unread-dot-22")).toBeTruthy();
    expect(tree.queryByTestId("notification-unread-dot-21")).toBeNull();
  });

  it("renders empty state when account has no notifications", async () => {
    jest.spyOn(axiosClient, "get").mockResolvedValueOnce({
      data: { items: [], unreadCount: 0 },
    } as never);

    const tree = renderNotifications(createTestQueryClient());
    await waitFor(() => expect(tree.getByText("Chưa có thông báo nào")).toBeTruthy());
  });

  it("renders error state with retry CTA on initial fetch failure and recovers on retry", async () => {
    const getSpy = jest
      .spyOn(axiosClient, "get")
      .mockRejectedValueOnce(new Error("Network Error"))
      .mockResolvedValueOnce({
        data: {
          items: [makeNotification({ id: 5, title: "Sau khi thử lại" })],
          unreadCount: 1,
        },
      } as never);

    const tree = renderNotifications(createTestQueryClient());
    await waitFor(() => expect(tree.getByTestId("notifications-retry-button")).toBeTruthy());
    expect(tree.getByText(/Không thể tải thông báo/i)).toBeTruthy();

    fireEvent.press(tree.getByTestId("notifications-retry-button"));
    await waitFor(() => expect(tree.getByText("Sau khi thử lại")).toBeTruthy());
    expect(getSpy).toHaveBeenCalledTimes(2);
  });

  it("preserves cached items and shows dismissible inline error banner when refresh fails", async () => {
    jest
      .spyOn(axiosClient, "get")
      .mockResolvedValueOnce({
        data: {
          items: [makeNotification({ id: 9, title: "Cached Item" })],
          unreadCount: 1,
        },
      } as never)
      .mockRejectedValueOnce({
        response: { data: { message: "Máy chủ tạm gián đoạn" } },
      });

    const tree = renderNotifications(createTestQueryClient());
    await waitFor(() => expect(tree.getByText("Cached Item")).toBeTruthy());

    const list = tree.getByTestId("notifications-list");
    await act(async () => {
      await list.props.refreshControl.props.onRefresh();
    });

    await waitFor(() =>
      expect(tree.getByText("Máy chủ tạm gián đoạn")).toBeTruthy()
    );
    expect(tree.getByText("Cached Item")).toBeTruthy();
  });
});

describe("NotificationsScreen UC-02.2 mark read & error resync", () => {
  beforeEach(() => {
    jest.restoreAllMocks();
    act(() => {
      useAuthStore.setState({
        user: { id: 10, email: "cust@example.com", userRole: 2 },
        isAuthenticated: true,
        isLoading: false,
      });
    });
  });

  it("marks unread item read once, decrements unreadCount by 1, and ignores repeated taps", async () => {
    const item = makeNotification({ id: 31, isRead: false, title: "Chưa đọc 31" });
    jest
      .spyOn(axiosClient, "get")
      .mockResolvedValueOnce({
        data: { items: [item], unreadCount: 2 },
      } as never)
      .mockResolvedValue({
        data: { items: [{ ...item, isRead: true }], unreadCount: 1 },
      } as never);

    let resolvePatch!: (v: unknown) => void;
    const patchSpy = jest.spyOn(axiosClient, "patch").mockReturnValueOnce(
      new Promise((resolve) => {
        resolvePatch = resolve;
      }) as never
    );

    const qc = createTestQueryClient();
    const tree = renderNotifications(qc);
    await waitFor(() => expect(tree.getByText("Chưa đọc 31")).toBeTruthy());

    // Rapid double tap while request is in flight -> only 1 PATCH call
    fireEvent.press(tree.getByTestId("notification-item-31"));
    fireEvent.press(tree.getByTestId("notification-item-31"));
    await waitFor(() => expect(patchSpy).toHaveBeenCalledTimes(1));
    expect(patchSpy).toHaveBeenCalledWith("/notifications/31/read");

    await act(async () => {
      resolvePatch({ data: { ...item, isRead: true } });
    });

    await waitFor(() => {
      const cached = qc.getQueryData<{ items: NotificationItem[]; unreadCount: number }>([
        "user",
        "notifications",
        10,
      ]);
      expect(cached?.unreadCount).toBe(1);
      expect(cached?.items[0]?.isRead).toBe(true);
    });
    expect(tree.queryByTestId("notification-unread-dot-31")).toBeNull();

    // Subsequent tap on already-read item -> 0 extra PATCH calls
    fireEvent.press(tree.getByTestId("notification-item-31"));
    expect(patchSpy).toHaveBeenCalledTimes(1);
  });

  it("keeps item unread and shows dismissible error banner on 400/network failure without resyncing", async () => {
    const item = makeNotification({ id: 41, isRead: false, title: "Lỗi mạng 41" });
    const getSpy = jest.spyOn(axiosClient, "get").mockResolvedValueOnce({
      data: { items: [item], unreadCount: 1 },
    } as never);
    jest.spyOn(axiosClient, "patch").mockRejectedValueOnce({
      response: { status: 400, data: { message: "Mã thông báo không hợp lệ" } },
    });

    const qc = createTestQueryClient();
    const tree = renderNotifications(qc);
    await waitFor(() => expect(tree.getByText("Lỗi mạng 41")).toBeTruthy());

    fireEvent.press(tree.getByTestId("notification-item-41"));

    await waitFor(() =>
      expect(tree.getByText("Mã thông báo không hợp lệ")).toBeTruthy()
    );
    expect(tree.getByTestId("notification-unread-dot-41")).toBeTruthy();
    expect(getSpy).toHaveBeenCalledTimes(1);

    fireEvent.press(tree.getByTestId("notifications-error-dismiss"));
    expect(tree.queryByTestId("notifications-error-banner")).toBeNull();
  });

  it.each([403, 404])(
    "preserves unread state, shows error banner, and triggers list resync on %s",
    async (status) => {
      const item = makeNotification({ id: 51, isRead: false, title: "Mục không khớp" });
      const getSpy = jest
        .spyOn(axiosClient, "get")
        .mockResolvedValueOnce({
          data: { items: [item], unreadCount: 1 },
        } as never)
        .mockResolvedValueOnce({
          data: { items: [], unreadCount: 0 },
        } as never);

      jest.spyOn(axiosClient, "patch").mockRejectedValueOnce({
        response: {
          status,
          data: { message: status === 403 ? "Không có quyền truy cập" : "Thông báo không tồn tại" },
        },
      });

      const qc = createTestQueryClient();
      const tree = renderNotifications(qc);
      await waitFor(() => expect(tree.getByText("Mục không khớp")).toBeTruthy());

      fireEvent.press(tree.getByTestId("notification-item-51"));

      await waitFor(() => expect(getSpy).toHaveBeenCalledTimes(2));
      expect(tree.getByTestId("notifications-error-banner")).toBeTruthy();
    }
  );
});

describe("NotificationsScreen destinations", () => {
  beforeEach(() => {
    jest.restoreAllMocks();
    act(() => {
      useAuthStore.setState({
        user: { id: 10, email: "cust@example.com", userRole: 2 },
        isAuthenticated: true,
        isLoading: false,
      });
    });
  });

  it.each([
    ["REFUND_DECIDED", false, "MY_BOOKINGS number", null],
    ["NO_SHOW_DECIDED", true, "MY_BOOKINGS number", null],
    ["OWNER_APPLICATION_DECIDED", true, "OWNER_REQUEST", null],
    ["QUESTION_ANSWERED", false, "LOCATION 42", 42],
    ["REVIEW_REPLIED", true, "LOCATION 42", 42],
  ])("opens the destination of %s (already read: %p)", async (type, isRead, destination, locationId) => {
    const item = makeNotification({ id: 61, type, isRead, title: "Mở màn", locationId });
    jest
      .spyOn(axiosClient, "get")
      .mockResolvedValue({ data: { items: [item], unreadCount: 1 } } as never);
    const patch = jest
      .spyOn(axiosClient, "patch")
      .mockResolvedValue({ data: { ...item, isRead: true } } as never);
    const tree = renderNotifications(createTestQueryClient());
    fireEvent.press(await tree.findByTestId("notification-item-61"));
    expect(await tree.findByText(destination)).toBeTruthy();
    expect(patch).toHaveBeenCalledTimes(isRead ? 0 : 1);
  });

  it("stays on the list for a type without a destination", async () => {
    const item = makeNotification({ id: 62, type: "QUESTION_ANSWERED", isRead: true });
    jest
      .spyOn(axiosClient, "get")
      .mockResolvedValue({ data: { items: [item], unreadCount: 0 } } as never);
    const tree = renderNotifications(createTestQueryClient());
    fireEvent.press(await tree.findByTestId("notification-item-62"));
    expect(tree.getByText("Câu hỏi được trả lời")).toBeTruthy();
  });

  describe("older notifications", () => {
    const pageOf = (page: number) =>
      page === 1
        ? Array.from({ length: 100 }, (_, i) => makeNotification({ id: 150 - i }))
        : // The first one repeats page 1: a new notification pushed it down.
          Array.from({ length: 51 }, (_, i) => makeNotification({ id: 51 - i }));
    const shown = (tree: ReturnType<typeof render>) =>
      tree.getByTestId("notifications-list").props.data.length;

    it("loads them, hides the button at the end, and keeps them after a refresh", async () => {
      const getSpy = jest.spyOn(axiosClient, "get").mockImplementation((async (
        _url: string,
        config: { params: { page?: number } }
      ) => ({ data: { items: pageOf(config.params.page ?? 1), unreadCount: 150 } })) as never);
      const tree = renderNotifications(createTestQueryClient());
      await waitFor(() => expect(shown(tree)).toBe(100));

      fireEvent.press(tree.getByText("Xem thông báo cũ hơn"));
      await waitFor(() => expect(shown(tree)).toBe(150));
      expect(tree.queryByText("Xem thông báo cũ hơn")).toBeNull();

      getSpy.mockClear();
      await act(async () => {
        tree.getByTestId("notifications-list").props.refreshControl.props.onRefresh();
      });
      await waitFor(() => expect(getSpy).toHaveBeenCalledTimes(2));
      expect(shown(tree)).toBe(150);
    });

    it("still offers older ones when a full page repeats an item", async () => {
      jest.spyOn(axiosClient, "get").mockImplementation((async (
        _url: string,
        config: { params: { page?: number } }
      ) => ({
        data: {
          items: Array.from({ length: 100 }, (_, i) =>
            makeNotification({ id: (config.params.page ? 201 : 300) - i })
          ),
          unreadCount: 250,
        },
      })) as never);
      const tree = renderNotifications(createTestQueryClient());
      await waitFor(() => expect(shown(tree)).toBe(100));
      fireEvent.press(tree.getByText("Xem thông báo cũ hơn"));
      await waitFor(() => expect(shown(tree)).toBe(199));
      await waitFor(() => expect(tree.getByText("Xem thông báo cũ hơn")).toBeTruthy());
    });

    it("keeps the list and the button when they cannot be loaded", async () => {
      jest.spyOn(axiosClient, "get").mockImplementation((async (
        _url: string,
        config: { params: { page?: number } }
      ) => {
        if (config.params.page) throw new Error("Network Error");
        return { data: { items: pageOf(1), unreadCount: 150 } };
      }) as never);
      const tree = renderNotifications(createTestQueryClient());
      await waitFor(() => expect(shown(tree)).toBe(100));

      fireEvent.press(tree.getByText("Xem thông báo cũ hơn"));
      await waitFor(() => expect(tree.getByTestId("notifications-error-banner")).toBeTruthy());
      expect(shown(tree)).toBe(100);
      expect(tree.getByText("Xem thông báo cũ hơn")).toBeTruthy();
    });
  });

  describe("mark all as read", () => {
    const LABEL = "Đánh dấu tất cả là đã đọc";
    const FAILED = "Không thể đánh dấu tất cả là đã đọc. Vui lòng thử lại.";
    const button = (tree: ReturnType<typeof renderNotifications>) =>
      tree.queryByRole("button", { name: LABEL });
    const respond = (isRead: boolean, unreadCount: number) =>
      jest.spyOn(axiosClient, "get").mockResolvedValue({
        data: { items: [makeNotification({ id: 41, isRead })], unreadCount },
      } as never);
    const holdPatch = () => {
      const settle: { resolve: () => void; reject: () => void }[] = [];
      const patch = jest.spyOn(axiosClient, "patch").mockImplementation(
        () =>
          new Promise((resolve, reject) => {
            settle.push({
              resolve: () => resolve({ data: { updated: 3 } } as never),
              reject: () => reject(new Error("Cannot PATCH /notifications/read-all")),
            });
          }) as never
      );
      return { patch, settle };
    };

    it("goes by the server's count, sends once for two taps, and says when done", async () => {
      const announce = jest
        .spyOn(AccessibilityInfo, "announceForAccessibility")
        .mockImplementation(() => undefined);
      // Everything loaded is read, so what is unread is further down.
      respond(true, 3);
      const { patch, settle } = holdPatch();
      const tree = renderNotifications(createTestQueryClient());
      await waitFor(() => expect(button(tree)).toBeTruthy());

      fireEvent.press(button(tree)!);
      fireEvent.press(button(tree)!);
      await waitFor(() => expect(patch).toHaveBeenCalledTimes(1));
      expect(button(tree)!.props.accessibilityState).toMatchObject({ busy: true });

      respond(true, 0);
      await act(async () => settle[0].resolve());
      await waitFor(() => expect(Boolean(button(tree))).toBe(false));
      expect(announce).toHaveBeenCalledWith("Đã đánh dấu tất cả là đã đọc");
      expect(patch).toHaveBeenCalledTimes(1);
    });

    it("is not there when nothing is unread", async () => {
      respond(true, 0);
      const tree = renderNotifications(createTestQueryClient());
      await waitFor(() => expect(tree.getByTestId("notification-item-41")).toBeTruthy());
      expect(Boolean(button(tree))).toBe(false);
    });

    it("says it failed in its own words, keeps the notices unread, and can try again", async () => {
      respond(false, 1);
      const { patch, settle } = holdPatch();
      const tree = renderNotifications(createTestQueryClient());
      await waitFor(() => expect(button(tree)).toBeTruthy());
      fireEvent.press(button(tree)!);
      await waitFor(() => expect(settle).toHaveLength(1));
      await act(async () => settle[0].reject());

      await waitFor(() => expect(tree.getByText(FAILED)).toBeTruthy());
      expect(tree.getByTestId("notification-unread-dot-41")).toBeTruthy();
      fireEvent.press(button(tree)!);
      await waitFor(() => expect(patch).toHaveBeenCalledTimes(2));
      expect(tree.queryByText(FAILED)).toBeNull();
    });

    it("lets a new session start at once and hides the old one's failure", async () => {
      respond(false, 1);
      const { patch, settle } = holdPatch();
      const qc = createTestQueryClient();
      const tree = renderNotifications(qc);
      await waitFor(() => expect(button(tree)).toBeTruthy());
      fireEvent.press(button(tree)!);
      await waitFor(() => expect(settle).toHaveLength(1));

      const { user } = useAuthStore.getState();
      act(() => {
        qc.clear();
        useAuthStore.setState({ user: null, isAuthenticated: false });
      });
      act(() => useAuthStore.setState({ user, isAuthenticated: true }));
      await waitFor(() => expect(button(tree)).toBeTruthy());
      fireEvent.press(button(tree)!);
      await waitFor(() => expect(patch).toHaveBeenCalledTimes(2));

      await act(async () => settle[0].reject());
      expect(tree.queryByText(FAILED)).toBeNull();
      // Still waiting for its own request.
      expect(button(tree)!.props.accessibilityState).toMatchObject({ busy: true });
      await act(async () => settle[1].reject());
      await waitFor(() => expect(tree.getByText(FAILED)).toBeTruthy());
    });
  });
});
