import axios from "axios";
import { describe, it, expect, jest, beforeEach } from "@jest/globals";
import {
  resetMockSecureStore,
  seedMockSecureStore,
  getMockSecureStoreSnapshot,
} from "../../test/setup";
import { axiosClient, setSessionExpiredHandler } from "./axiosClient";

describe("axiosClient 401 refresh interceptor", () => {
  beforeEach(() => {
    resetMockSecureStore();
    jest.restoreAllMocks();
  });

  it("skips refresh loop on /auth/ and /otp/ endpoints", async () => {
    seedMockSecureStore({ refreshToken: "ref-token" });
    const postSpy = jest.spyOn(axios, "post");
    const responseInterceptor = (axiosClient.interceptors.response as unknown as {
      handlers: Array<{ rejected: (err: unknown) => Promise<unknown> }>;
    }).handlers[0].rejected;

    await expect(
      responseInterceptor({
        response: { status: 401 },
        config: { url: "/auth/sign-in", headers: {} },
      })
    ).rejects.toBeDefined();

    await expect(
      responseInterceptor({
        response: { status: 401 },
        config: { url: "/otp/verify", headers: {} },
      })
    ).rejects.toBeDefined();

    expect(postSpy).not.toHaveBeenCalled();
  });

  it("clears all session data and triggers sessionExpiredHandler when the server refuses the refresh", async () => {
    seedMockSecureStore({
      accessToken: "expired-acc",
      refreshToken: "expired-ref",
      fcmPushToken: "push-tok",
      ticket_cache_index: JSON.stringify(["BK-1"]),
      "ticket_cache_BK-1": "data",
    });

    const onExpired = jest.fn();
    setSessionExpiredHandler(onExpired);

    jest.spyOn(axios, "post").mockRejectedValueOnce({ response: { status: 401 } });
    const responseInterceptor = (axiosClient.interceptors.response as unknown as {
      handlers: Array<{ rejected: (err: unknown) => Promise<unknown> }>;
    }).handlers[0].rejected;

    await expect(
      responseInterceptor({
        response: { status: 401 },
        config: { url: "/users/me", headers: {} },
      })
    ).rejects.toBeDefined();

    const snap = getMockSecureStoreSnapshot();
    expect(snap.accessToken).toBeUndefined();
    expect(snap.refreshToken).toBeUndefined();
    expect(snap.fcmPushToken).toBeUndefined();
    expect(snap["ticket_cache_BK-1"]).toBeUndefined();
    expect(onExpired).toHaveBeenCalledTimes(1);
  });

  it("keeps the session when the refresh never got an answer", async () => {
    const session = { accessToken: "expired-acc", refreshToken: "ref" };
    seedMockSecureStore(session);
    const onExpired = jest.fn();
    setSessionExpiredHandler(onExpired);
    const refreshSpy = jest
      .spyOn(axios, "post")
      .mockRejectedValueOnce(new Error("Network Error"));
    const responseInterceptor = (axiosClient.interceptors.response as unknown as {
      handlers: Array<{ rejected: (err: unknown) => Promise<unknown> }>;
    }).handlers[0].rejected;

    await expect(
      responseInterceptor({
        response: { status: 401 },
        config: { url: "/users/me", headers: {} },
      })
    ).rejects.toThrow("Network Error");

    // Without a limit, a stalled connection holds the app on its splash screen.
    expect(refreshSpy.mock.calls[0]?.[2]).toMatchObject({ timeout: 30000 });
    expect(getMockSecureStoreSnapshot()).toEqual(session);
    expect(onExpired).not.toHaveBeenCalled();
  });
});
