import * as SecureStore from "expo-secure-store";

const ACCESS_TOKEN_KEY = "accessToken";
const REFRESH_TOKEN_KEY = "refreshToken";
const PUSH_TOKEN_KEY = "fcmPushToken";
/** Every prefix ticketCache has ever written; each keeps its codes under `<prefix>index`. */
const TICKET_CACHE_PREFIXES = ["ticket_cache_", "ticket_cache_v2_"];

const listTicketCacheKeys = async (prefix: string): Promise<string[]> => {
  const indexKey = `${prefix}index`;
  try {
    const codes: unknown = JSON.parse(
      (await SecureStore.getItemAsync(indexKey)) ?? "[]"
    );
    if (!Array.isArray(codes)) return [indexKey];
    return [
      indexKey,
      ...codes
        .filter((c): c is string => typeof c === "string" && c.length > 0)
        .map((code) => `${prefix}${code}`),
    ];
  } catch {
    return [indexKey];
  }
};

let sessionWipes = 0;

export const secureStorage = {
  /** Changes on every wipe, so slow work can tell that its session is gone. */
  getSessionMark: (): number => sessionWipes,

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
    sessionWipes += 1;
    const ticketKeys = (
      await Promise.all(TICKET_CACHE_PREFIXES.map(listTicketCacheKeys))
    ).flat();

    const keysToDelete = [
      ACCESS_TOKEN_KEY,
      REFRESH_TOKEN_KEY,
      PUSH_TOKEN_KEY,
      ...ticketKeys,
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
