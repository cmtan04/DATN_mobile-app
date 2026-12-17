import { describe, it, expect, beforeEach } from "@jest/globals";
import {
  resetMockSecureStore,
  seedMockSecureStore,
  getMockSecureStoreSnapshot,
} from "../../test/setup";
import { secureStorage } from "./secureStore";

describe("secureStorage.clearAllSessionData", () => {
  beforeEach(() => {
    resetMockSecureStore();
  });

  it("deletes accessToken, refreshToken, fcmPushToken, indexed ticket caches, and ticket_cache_index", async () => {
    seedMockSecureStore({
      accessToken: "acc-123",
      refreshToken: "ref-456",
      fcmPushToken: "ExponentPushToken[abc]",
      ticket_cache_index: JSON.stringify(["BK-001", "BK-002"]),
      ticket_cache_BK_001_unused: "keep-only-non-index-if-separate",
      "ticket_cache_BK-001": "{\"code\":\"BK-001\"}",
      "ticket_cache_BK-002": "{\"code\":\"BK-002\"}",
    });

    await secureStorage.clearAllSessionData();

    const remaining = getMockSecureStoreSnapshot();
    expect(remaining.accessToken).toBeUndefined();
    expect(remaining.refreshToken).toBeUndefined();
    expect(remaining.fcmPushToken).toBeUndefined();
    expect(remaining.ticket_cache_index).toBeUndefined();
    expect(remaining["ticket_cache_BK-001"]).toBeUndefined();
    expect(remaining["ticket_cache_BK-002"]).toBeUndefined();
  });

  it("handles empty or malformed ticket_cache_index without throwing", async () => {
    seedMockSecureStore({
      accessToken: "acc-123",
      ticket_cache_index: "{not-json",
    });

    await expect(secureStorage.clearAllSessionData()).resolves.toBeUndefined();
    expect(getMockSecureStoreSnapshot().accessToken).toBeUndefined();
    expect(getMockSecureStoreSnapshot().ticket_cache_index).toBeUndefined();
  });
});
