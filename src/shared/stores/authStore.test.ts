import { describe, it, expect, jest, beforeEach } from "@jest/globals";
import {
  resetMockSecureStore,
  seedMockSecureStore,
  getMockSecureStoreSnapshot,
} from "../../test/setup";
import { axiosClient } from "../api/axiosClient";
import {
  useAuthStore,
  setLogoutCleanupHandler,
} from "./authStore";

describe("US2: authStore logout & session cleanup", () => {
  beforeEach(() => {
    resetMockSecureStore();
    jest.restoreAllMocks();
    useAuthStore.setState({
      user: {
        id: 2,
        email: "user@example.com",
        userRole: 2,
        ownerRequestStatus: 0,
        status: "ACTIVE",
        profile: { fullName: "User", phoneNumber: "0912345678" },
      },
      isAuthenticated: true,
      isLoading: false,
    });
  });

  it("calls POST /auth/logout with refreshToken and the push token, then wipes SecureStore + ticket cache + queryClient", async () => {
    seedMockSecureStore({
      accessToken: "acc",
      refreshToken: "ref-abc",
      fcmPushToken: "push-xyz",
      ticket_cache_index: JSON.stringify(["BK-101"]),
      "ticket_cache_BK-101": "{\"qr\":\"abc\"}",
    });

    const postSpy = jest.spyOn(axiosClient, "post").mockResolvedValueOnce({ data: { message: "OK" } } as never);
    const cleanupSpy = jest.fn();
    setLogoutCleanupHandler(cleanupSpy);

    await useAuthStore.getState().logout();

    expect(postSpy).toHaveBeenCalledWith("/auth/logout", {
      refreshToken: "ref-abc",
      deviceToken: "push-xyz",
    });
    expect(cleanupSpy).toHaveBeenCalledTimes(1);

    const snap = getMockSecureStoreSnapshot();
    expect(snap.accessToken).toBeUndefined();
    expect(snap.refreshToken).toBeUndefined();
    expect(snap.fcmPushToken).toBeUndefined();
    expect(snap.ticket_cache_index).toBeUndefined();
    expect(snap["ticket_cache_BK-101"]).toBeUndefined();
    expect(useAuthStore.getState().isAuthenticated).toBe(false);
    expect(useAuthStore.getState().user).toBeNull();
  });

  it("leaves out the push token when this phone never registered one", async () => {
    seedMockSecureStore({ accessToken: "acc", refreshToken: "ref-abc" });
    const postSpy = jest.spyOn(axiosClient, "post").mockResolvedValueOnce({ data: {} } as never);

    await useAuthStore.getState().logout();

    expect(postSpy.mock.calls[0]?.[1]).toStrictEqual({ refreshToken: "ref-abc" });
  });

  it("still clears SecureStore and queryClient when offline or server rejects logout", async () => {
    seedMockSecureStore({
      accessToken: "acc",
      refreshToken: "ref-abc",
      fcmPushToken: "push-xyz",
      ticket_cache_index: JSON.stringify(["BK-202"]),
      "ticket_cache_BK-202": "{\"qr\":\"def\"}",
    });

    jest.spyOn(axiosClient, "post").mockRejectedValueOnce(new Error("Network Error"));
    const cleanupSpy = jest.fn();
    setLogoutCleanupHandler(cleanupSpy);

    await useAuthStore.getState().logout();

    expect(cleanupSpy).toHaveBeenCalledTimes(1);
    expect(getMockSecureStoreSnapshot()).toEqual({});
    expect(useAuthStore.getState().isAuthenticated).toBe(false);
  });
});
