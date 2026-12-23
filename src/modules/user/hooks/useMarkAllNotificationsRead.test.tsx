import React from "react";
import { act, renderHook } from "@testing-library/react-native";
import { beforeEach, describe, expect, it, jest } from "@jest/globals";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { axiosClient } from "@/shared/api/axiosClient";
import { useAuthStore } from "@/shared/stores/authStore";
import { NotificationItem, NotificationListResponse } from "@/shared/types";
import { useMarkAllNotificationsRead, userKeys } from "./useUserQueries";

const notice = (id: number, isRead = false): NotificationItem => ({
  id,
  userId: 10,
  type: "GENERAL",
  title: `Tin ${id}`,
  message: "x",
  isRead,
  createdAt: "2026-12-18T03:00:00.000Z",
  updatedAt: "2026-12-18T03:00:00.000Z",
});
const key = userKeys.notifications(10);
const before: NotificationListResponse = {
  items: [notice(1)],
  unreadCount: 130,
  pages: 1,
  hasOlder: true,
};

const setup = () => {
  const client = new QueryClient({
    defaultOptions: { queries: { gcTime: Infinity }, mutations: { gcTime: 0 } },
  });
  client.setQueryData(key, before);
  let resolve!: (value: unknown) => void;
  let reject!: (error: Error) => void;
  const patch = jest.spyOn(axiosClient, "patch").mockReturnValue(
    new Promise((yes, no) => {
      resolve = yes;
      reject = no;
    }) as never
  );
  const { result } = renderHook(() => useMarkAllNotificationsRead(), {
    wrapper: ({ children }: { children: React.ReactNode }) => (
      <QueryClientProvider client={client}>{children}</QueryClientProvider>
    ),
  });
  return {
    client,
    patch,
    result,
    resolve: (data: unknown = { updated: 130 }) => resolve({ data }),
    reject: () => reject(new Error("Network Error")),
  };
};

describe("useMarkAllNotificationsRead", () => {
  beforeEach(() => {
    jest.restoreAllMocks();
    useAuthStore.setState({
      user: { id: 10, email: "cust@example.com", userRole: 2 },
      isAuthenticated: true,
      isLoading: false,
    });
  });

  it("marks all once confirmed and leaves later arrivals unread", async () => {
    const { client, patch, result, resolve } = setup();
    await act(async () => {
      const pending = result.current.mutateAsync();
      await Promise.resolve();
      expect(client.getQueryData(key)).toEqual(before);
      client.setQueryData(key, {
        ...before,
        items: [notice(2), notice(1)],
        unreadCount: 131,
      });
      resolve();
      expect(await pending).toBe(true);
    });
    expect(patch.mock.calls).toEqual([["/notifications/read-all"]]);
    expect(client.getQueryData(key)).toEqual({
      ...before,
      items: [notice(2), notice(1, true)],
      unreadCount: 1,
    });
    expect(client.getQueryState(key)?.isInvalidated).toBe(true);
  });

  it("does not let a list that was already loading bring the unread marks back", async () => {
    const { client, result, resolve } = setup();
    let finishLoading!: (list: NotificationListResponse) => void;
    const loading = client
      .fetchQuery({
        queryKey: key,
        queryFn: () =>
          new Promise<NotificationListResponse>((done) => {
            finishLoading = done;
          }),
      })
      .catch(() => undefined);
    await act(async () => {
      const pending = result.current.mutateAsync();
      resolve();
      expect(await pending).toBe(true);
      finishLoading(before);
      await loading;
    });
    expect(client.getQueryData(key)).toMatchObject({
      items: [{ id: 1, isRead: true }],
      unreadCount: 0,
    });
  });

  it.each([null, {}, { updated: -1 }, { updated: "3" }])(
    "keeps everything unread when the answer is %j",
    async (answer) => {
      const { client, result, resolve } = setup();
      await act(async () => {
        const pending = result.current.mutateAsync();
        resolve(answer);
        await expect(pending).rejects.toThrow();
      });
      expect(client.getQueryData(key)).toEqual(before);
    }
  );

  it.each(["resolve", "reject"] as const)(
    "ignores a prior session that ends in %s, for the same account too",
    async (end) => {
      const { client, result, ...request } = setup();
      await act(async () => {
        const pending = result.current.mutateAsync();
        await Promise.resolve();
        // What signing out does.
        client.clear();
        client.setQueryData(key, before);
        request[end]();
        expect(await pending).toBe(false);
      });
      expect(client.getQueryData(key)).toEqual(before);
    }
  );
});
