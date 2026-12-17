import * as SecureStore from "expo-secure-store";

const ACCESS_TOKEN_KEY = "accessToken";
const REFRESH_TOKEN_KEY = "refreshToken";
const PUSH_TOKEN_KEY = "fcmPushToken";

export const secureStorage = {
  async getAccessToken(): Promise<string | null> {
    try {
      return await SecureStore.getItemAsync(ACCESS_TOKEN_KEY);
    } catch {
      return null;
    }
  },

  async getRefreshToken(): Promise<string | null> {
    try {
      return await SecureStore.getItemAsync(REFRESH_TOKEN_KEY);
    } catch {
      return null;
    }
  },

  async setTokens(accessToken: string, refreshToken: string): Promise<void> {
    await Promise.all([
      SecureStore.setItemAsync(ACCESS_TOKEN_KEY, accessToken),
      SecureStore.setItemAsync(REFRESH_TOKEN_KEY, refreshToken),
    ]);
  },

  async clearTokens(): Promise<void> {
    await Promise.all([
      SecureStore.deleteItemAsync(ACCESS_TOKEN_KEY),
      SecureStore.deleteItemAsync(REFRESH_TOKEN_KEY),
    ]);
  },

  async clearAllSessionData(): Promise<void> {
    const TICKET_CACHE_PREFIX = "ticket_cache_";
    const TICKET_INDEX_KEY = "ticket_cache_index";

    let cachedCodes: string[] = [];
    try {
      const rawIndex = await SecureStore.getItemAsync(TICKET_INDEX_KEY);
      if (rawIndex) {
        const parsed = JSON.parse(rawIndex);
        if (Array.isArray(parsed)) {
          cachedCodes = parsed.filter((c): c is string => typeof c === "string" && c.length > 0);
        }
      }
    } catch {
      cachedCodes = [];
    }

    const keysToDelete = [
      ACCESS_TOKEN_KEY,
      REFRESH_TOKEN_KEY,
      PUSH_TOKEN_KEY,
      TICKET_INDEX_KEY,
      ...cachedCodes.map((code) => `${TICKET_CACHE_PREFIX}${code}`),
    ];

    await Promise.allSettled(
      keysToDelete.map((key) => SecureStore.deleteItemAsync(key))
    );
  },

  async getPushToken(): Promise<string | null> {
    try {
      return await SecureStore.getItemAsync(PUSH_TOKEN_KEY);
    } catch {
      return null;
    }
  },

  async setPushToken(token: string): Promise<void> {
    try {
      await SecureStore.setItemAsync(PUSH_TOKEN_KEY, token);
    } catch {
      // Ignore secure store write errors for non-critical push token cache
    }
  },
};
