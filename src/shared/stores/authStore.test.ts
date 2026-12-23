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

describe("restoring the session at launch", () => {
  const user = {
    id: 2,
    email: "user@example.com",
    userRole: 2,
    profile: { fullName: "User", phoneNumber: "0912345678" },
  };
  const saved = {
    accessToken: "acc",
    refreshToken: "ref",
    sessionUser: JSON.stringify(user),
    ticket_cache_v2_index: JSON.stringify(["BK-1"]),
    "ticket_cache_v2_BK-1": "{}",
  };

  beforeEach(() => {
    resetMockSecureStore();
    jest.restoreAllMocks();
    setLogoutCleanupHandler(null);
    useAuthStore.setState({ user: null, isAuthenticated: false, isLoading: true });
  });

  it.each([
    ["offline", new Error("Network Error")],
    ["the server is down", { response: { status: 502 } }],
    ["the ngrok tunnel is closed", { response: { status: 404 } }],
  ])("keeps the user signed in and the tickets saved when %s", async (_name, error) => {
    seedMockSecureStore(saved);
    jest.spyOn(axiosClient, "get").mockRejectedValueOnce(error);

    await useAuthStore.getState().initializeAuth();

    expect(useAuthStore.getState()).toMatchObject({ user, isAuthenticated: true, isLoading: false });
    expect(getMockSecureStoreSnapshot()).toEqual(saved);
  });

  it.each([401, 403])("signs out when the server answers %s", async (status) => {
    seedMockSecureStore(saved);
    jest.spyOn(axiosClient, "get").mockRejectedValueOnce({ response: { status } });

    await useAuthStore.getState().initializeAuth();

    expect(useAuthStore.getState()).toMatchObject({ user: null, isAuthenticated: false, isLoading: false });
    expect(getMockSecureStoreSnapshot()).toEqual({});
  });

  it("keeps the session for the next launch when no user was saved yet", async () => {
    const { sessionUser: _none, ...older } = saved;
    seedMockSecureStore(older);
    jest.spyOn(axiosClient, "get").mockRejectedValueOnce(new Error("Network Error"));

    await useAuthStore.getState().initializeAuth();

    expect(useAuthStore.getState()).toMatchObject({ isAuthenticated: false, isLoading: false });
    expect(getMockSecureStoreSnapshot()).toEqual(older);
  });

  it("saves the user after login, launch and a profile change", async () => {
    const savedUser = () => JSON.parse(getMockSecureStoreSnapshot().sessionUser ?? "null");
    await useAuthStore.getState().setAuth(user, "acc", "ref");
    expect(savedUser()).toEqual(user);

    const renamed = { ...user, profile: { ...user.profile, fullName: "New" } };
    useAuthStore.getState().setUser(renamed);
    await Promise.resolve();
    expect(savedUser()).toEqual(renamed);

    jest.spyOn(axiosClient, "get").mockResolvedValueOnce({ data: user } as never);
    await useAuthStore.getState().initializeAuth();
    expect(savedUser()).toEqual(user);
  });

  it("drops another account's saved tickets when its login was cut short", async () => {
    seedMockSecureStore({ ...saved, accessToken: "acc-3", refreshToken: "ref-3" });
    jest.spyOn(axiosClient, "get").mockResolvedValueOnce({ data: { ...user, id: 3 } } as never);

    await useAuthStore.getState().initializeAuth();

    const snap = getMockSecureStoreSnapshot();
    expect(snap["ticket_cache_v2_BK-1"]).toBeUndefined();
    expect(snap).toMatchObject({ accessToken: "acc-3", refreshToken: "ref-3" });
    expect(useAuthStore.getState().user?.id).toBe(3);
  });

  it("keeps this account's saved tickets when the launch check succeeds", async () => {
    seedMockSecureStore(saved);
    jest.spyOn(axiosClient, "get").mockResolvedValueOnce({ data: user } as never);

    await useAuthStore.getState().initializeAuth();

    expect(getMockSecureStoreSnapshot()).toEqual(saved);
  });

  it("drops another account's saved tickets on login", async () => {
    seedMockSecureStore(saved);
    await useAuthStore.getState().setAuth({ ...user, id: 3 }, "acc-3", "ref-3");

    const snap = getMockSecureStoreSnapshot();
    expect(snap["ticket_cache_v2_BK-1"]).toBeUndefined();
    expect(snap).toMatchObject({ accessToken: "acc-3", refreshToken: "ref-3" });
  });
});
