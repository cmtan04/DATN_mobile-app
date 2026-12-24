import React from "react";
import { AppState } from "react-native";
import { afterEach, beforeEach, describe, expect, it, jest } from "@jest/globals";
import { act, render } from "@testing-library/react-native";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { userService } from "@/modules/user/services/userService";
import { secureStorage } from "@/shared/services/secureStore";
import { useAuthStore } from "@/shared/stores/authStore";
import { useNotificationStream } from "./useNotificationStream";

type Handler = (event: Record<string, unknown>) => void;
interface FakeSource {
  url: string;
  closed: boolean;
  emit: (type: string, event?: Record<string, unknown>) => void;
}
const mockSources: FakeSource[] = [];
let mockModeOn = false;

jest.mock("@/shared/services/mock", () => ({ isMockModeEnabled: () => mockModeOn }));

jest.mock("react-native-sse", () => ({
  __esModule: true,
  default: function (url: string) {
    const handlers: Record<string, Handler[]> = {};
    const source = {
      url,
      closed: false,
      addEventListener: (type: string, handler: Handler) => {
        (handlers[type] ??= []).push(handler);
      },
      emit: (type: string, event: Record<string, unknown> = {}) =>
        handlers[type]?.forEach((handler) => handler({ type, ...event })),
      close: () => {
        source.closed = true;
      },
    };
    mockSources.push(source);
    return source;
  },
}));

const Harness = () => {
  useNotificationStream();
  return null;
};

describe("useNotificationStream", () => {
  let queryClient: QueryClient;
  let refreshed: string[];
  let changeAppState: (state: string) => void;
  let getMe: jest.SpiedFunction<typeof userService.getMe>;

  const flush = (ms = 0) => act(() => jest.advanceTimersByTimeAsync(ms));
  const signIn = (id: number | null) =>
    act(() =>
      useAuthStore.setState({
        user: id === null ? null : ({ id } as never),
        isAuthenticated: id !== null,
        isLoading: false,
      })
    );
  const show = async () => {
    const view = render(
      <QueryClientProvider client={queryClient}>
        <Harness />
      </QueryClientProvider>
    );
    await flush();
    return view;
  };
  const last = () => mockSources[mockSources.length - 1];

  beforeEach(() => {
    jest.useFakeTimers();
    mockSources.length = 0;
    mockModeOn = false;
    refreshed = [];
    queryClient = new QueryClient();
    jest.spyOn(queryClient, "invalidateQueries").mockImplementation(async (filters) => {
      refreshed.push((filters?.queryKey ?? []).join("/"));
    });
    jest.spyOn(secureStorage, "getAccessToken").mockResolvedValue("a+b");
    jest.spyOn(secureStorage, "setUser").mockResolvedValue(undefined);
    getMe = jest.spyOn(userService, "getMe").mockRejectedValue(new Error("offline"));
    jest.spyOn(AppState, "addEventListener").mockImplementation((_type, handler) => {
      changeAppState = handler as never;
      return { remove: jest.fn() } as never;
    });
    signIn(7);
  });

  afterEach(() => {
    signIn(null);
    jest.restoreAllMocks();
    jest.useRealTimers();
  });

  it("listens as the signed-in user and refreshes the lists on a new notification", async () => {
    await show();
    expect(mockSources).toHaveLength(1);
    expect(last().url).toMatch(/\/notifications\/stream\/7\?token=a%2Bb&audience=client$/);

    last().emit("message", { data: JSON.stringify({ id: 1, userId: 7 }) });
    expect(refreshed).toEqual(["user/notifications", "bookings/me", "location-questions"]);
  });

  it("ignores broken messages and those of someone else", async () => {
    await show();
    last().emit("message", { data: "ping" });
    last().emit("message", { data: "null" });
    last().emit("message", { data: JSON.stringify({ id: 1, userId: 8 }) });
    expect(refreshed).toEqual([]);
  });

  it("catches up on what it missed whenever the stream opens", async () => {
    await show();
    last().emit("open");
    expect(refreshed).toContain("user/notifications");
  });

  it("shows the new role as soon as the owner application is approved", async () => {
    await show();
    getMe.mockResolvedValue({ id: 7, userRole: 1, ownerRequestStatus: 2 } as never);
    last().emit("message", { data: JSON.stringify({ id: 1, userId: 7 }) });
    await flush();
    expect(useAuthStore.getState().user).toMatchObject({ userRole: 1, ownerRequestStatus: 2 });
    expect(mockSources).toHaveLength(1);
  });

  it("keeps the newest account data when answers arrive late or after logout", async () => {
    await show();
    const answers: ((user: unknown) => void)[] = [];
    getMe.mockImplementation(() => new Promise((resolve) => answers.push(resolve as never)));
    last().emit("open");
    last().emit("message", { data: JSON.stringify({ id: 1, userId: 7 }) });
    answers[1]({ id: 7, ownerRequestStatus: 2 });
    await flush();
    answers[0]({ id: 7, ownerRequestStatus: 1 });
    await flush();
    expect(useAuthStore.getState().user?.ownerRequestStatus).toBe(2);

    last().emit("open");
    signIn(null);
    answers[2]({ id: 7 });
    await flush();
    expect(useAuthStore.getState().user).toBeNull();
  });

  it("does not undo a profile change saved while the account was loading", async () => {
    await show();
    let answer: (user: unknown) => void = () => undefined;
    getMe.mockReturnValue(new Promise((resolve) => (answer = resolve as never)));
    last().emit("open");
    const edited = { id: 7, profile: { fullName: "New" } } as never;
    act(() => useAuthStore.setState({ user: edited }));
    answer({ id: 7, profile: { fullName: "Old" } });
    await flush();
    expect(useAuthStore.getState().user).toBe(edited);
  });

  it("does not connect for guests or in mock mode", async () => {
    signIn(null);
    await show();
    mockModeOn = true;
    signIn(7);
    await flush();
    expect(mockSources).toHaveLength(0);
  });

  it("reconnects after a lost connection, waiting longer each time", async () => {
    await show();
    last().emit("error", { xhrStatus: 0 });
    last().emit("error", { xhrStatus: 0 });
    await flush(4_900);
    expect(mockSources[0].closed).toBe(true);
    expect(mockSources).toHaveLength(1);
    await flush(200);
    expect(mockSources).toHaveLength(2);

    last().emit("error", { xhrStatus: 0 });
    await flush(9_900);
    expect(mockSources).toHaveLength(2);
    await flush(200);
    expect(mockSources).toHaveLength(3);
  });

  it("renews an expired session before it reconnects", async () => {
    const renew = jest.spyOn(userService, "getMyNotifications").mockImplementation(async () => {
      jest.spyOn(secureStorage, "getAccessToken").mockResolvedValue("new");
      return { items: [], unreadCount: 0 } as never;
    });
    await show();
    last().emit("error", { xhrStatus: 401 });
    await flush(5_100);
    expect(renew).toHaveBeenCalledTimes(1);
    expect(mockSources).toHaveLength(2);
    expect(last().url).toContain("token=new&");
  });

  it("closes in the background and reconnects when the app is opened again", async () => {
    await show();
    changeAppState("background");
    expect(last().closed).toBe(true);
    await flush(120_000);
    expect(mockSources).toHaveLength(1);

    changeAppState("active");
    await flush();
    expect(mockSources).toHaveLength(2);
    changeAppState("inactive");
    changeAppState("active");
    await flush();
    expect(mockSources).toHaveLength(2);
  });

  it("waits for the app to be opened when sign-in finishes in the background", async () => {
    const realState = AppState.currentState;
    AppState.currentState = "background";
    try {
      await show();
    } finally {
      AppState.currentState = realState;
    }
    expect(mockSources).toHaveLength(0);
    changeAppState("active");
    await flush();
    expect(mockSources).toHaveLength(1);
  });

  it("stops at logout, even while it is still connecting or waiting to retry", async () => {
    await show();
    last().emit("error", { xhrStatus: 0 });
    signIn(null);
    await flush(120_000);
    expect(mockSources).toHaveLength(1);
    expect(mockSources[0].closed).toBe(true);

    let giveToken: (token: string) => void = () => undefined;
    jest
      .spyOn(secureStorage, "getAccessToken")
      .mockReturnValue(new Promise((resolve) => (giveToken = resolve)));
    signIn(7);
    signIn(null);
    giveToken("late");
    await flush();
    expect(mockSources).toHaveLength(1);
  });
});
