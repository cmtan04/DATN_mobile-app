import { create } from "zustand";
import { User } from "../types";
import { secureStorage } from "../services/secureStore";
import { axiosClient, setSessionExpiredHandler } from "../api/axiosClient";
import {
  ADMIN_PORTAL_BLOCKED_MESSAGE,
  isClientPortalUser,
} from "../utils/authValidation";

let logoutCleanupHandler: (() => void) | null = null;

export const setLogoutCleanupHandler = (handler: (() => void) | null) => {
  logoutCleanupHandler = handler;
};

interface AuthState {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  setAuth: (user: User, accessToken: string, refreshToken: string) => Promise<void>;
  setUser: (user: User | null) => void;
  logout: () => Promise<void>;
  initializeAuth: () => Promise<void>;
}

export const useAuthStore = create<AuthState>((set) => {
  // Register session expired handler to automatically wipe device session and reset auth state
  setSessionExpiredHandler(() => {
    void secureStorage.clearAllSessionData();
    logoutCleanupHandler?.();
    set({ user: null, isAuthenticated: false, isLoading: false });
  });

  return {
    user: null,
    isAuthenticated: false,
    isLoading: true,

    setAuth: async (user: User, accessToken: string, refreshToken: string) => {
      if (!isClientPortalUser(user)) {
        await secureStorage.clearAllSessionData();
        logoutCleanupHandler?.();
        set({ user: null, isAuthenticated: false, isLoading: false });
        throw new Error(ADMIN_PORTAL_BLOCKED_MESSAGE);
      }
      await secureStorage.setTokens(accessToken, refreshToken);
      set({ user, isAuthenticated: true, isLoading: false });
    },

    setUser: (user: User | null) => {
      set({ user });
    },

    logout: async () => {
      const refreshToken = await secureStorage.getRefreshToken();
      // Without it the server keeps sending this account's notifications here.
      const deviceToken = await secureStorage.getPushToken();
      try {
        await axiosClient.post("/auth/logout", {
          ...(refreshToken && { refreshToken }),
          ...(deviceToken && { deviceToken }),
        });
      } catch {
        // Ignore logout network/401 errors; local cleanup must always succeed
      } finally {
        await secureStorage.clearAllSessionData();
        logoutCleanupHandler?.();
        set({ user: null, isAuthenticated: false, isLoading: false });
      }
    },

    initializeAuth: async () => {
      set({ isLoading: true });
      const token = await secureStorage.getAccessToken();
      if (!token) {
        set({ user: null, isAuthenticated: false, isLoading: false });
        return;
      }

      try {
        const response = await axiosClient.get<User>("/users/me");
        if (!isClientPortalUser(response.data)) {
          throw new Error(ADMIN_PORTAL_BLOCKED_MESSAGE);
        }
        set({ user: response.data, isAuthenticated: true, isLoading: false });
      } catch {
        await secureStorage.clearAllSessionData();
        logoutCleanupHandler?.();
        set({ user: null, isAuthenticated: false, isLoading: false });
      }
    },
  };
});
