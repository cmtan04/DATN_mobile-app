import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { userService } from "../services/userService";
import {
  ChangePasswordPayload,
  NotificationListResponse,
  OwnerRequestPayload,
  UpdateCurrentUserPayload,
  User,
} from "@/shared/types";
import { useAuthStore } from "@/shared/stores/authStore";

export const userKeys = {
  all: ["user"] as const,
  me: () => [...userKeys.all, "me"] as const,
  notificationsRoot: () => [...userKeys.all, "notifications"] as const,
  notifications: (userId?: number | null) =>
    [...userKeys.all, "notifications", userId ?? "guest"] as const,
};

export const useCurrentUser = (enabled = true) => {
  return useQuery({
    queryKey: userKeys.me(),
    queryFn: () => userService.getMe(),
    enabled,
  });
};

export const useUpdateProfile = () => {
  const queryClient = useQueryClient();
  const setUser = useAuthStore((s) => s.setUser);
  return useMutation({
    mutationFn: (payload: UpdateCurrentUserPayload) =>
      userService.updateMe(payload),
    onSuccess: (updatedUser) => {
      setUser(updatedUser);
      queryClient.invalidateQueries({ queryKey: userKeys.me() });
    },
  });
};

export const useChangePassword = () => {
  return useMutation({
    mutationFn: (payload: ChangePasswordPayload) =>
      userService.changePassword(payload),
  });
};

export const useOwnerRequest = () => {
  const queryClient = useQueryClient();
  const setUser = useAuthStore((s) => s.setUser);
  return useMutation<User, Error, OwnerRequestPayload>({
    mutationFn: (payload: OwnerRequestPayload) =>
      userService.submitOwnerRequest(payload),
    onSuccess: (updatedUser) => {
      setUser(updatedUser);
      queryClient.setQueryData(userKeys.me(), updatedUser);
      queryClient.invalidateQueries({ queryKey: userKeys.me() });
    },
  });
};

/** The server sends this many per page. */
const NOTIFICATION_PAGE_SIZE = 100;

export const useNotifications = (enabled = true) => {
  const queryClient = useQueryClient();
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const userId = useAuthStore((s) => s.user?.id ?? null);
  const queryKey = userKeys.notifications(userId);
  const query = useQuery({
    queryKey,
    queryFn: async (): Promise<NotificationListResponse> => {
      const pages =
        queryClient.getQueryData<NotificationListResponse>(queryKey)?.pages ?? 1;
      const lists = await Promise.all(
        Array.from({ length: pages }, (_, index) =>
          userService.getMyNotifications(index + 1)
        )
      );
      // A new notification moves others to the next page, so ids can repeat.
      const byId = new Map(
        lists.flatMap(({ items }) => items).map((item) => [item.id, item])
      );
      return {
        items: [...byId.values()],
        unreadCount: lists[0].unreadCount,
        pages,
        hasOlder: lists[pages - 1].items.length >= NOTIFICATION_PAGE_SIZE,
      };
    },
    enabled: enabled && isAuthenticated && Boolean(userId),
  });

  const pages = query.data?.pages ?? 1;
  const setPages = (next: number) =>
    queryClient.setQueryData<NotificationListResponse>(
      queryKey,
      (current) => current && { ...current, pages: next }
    );

  return {
    ...query,
    hasOlder: query.data?.hasOlder ?? false,
    /** False when they could not be loaded; the list then stays as it was. */
    loadOlder: async (): Promise<boolean> => {
      setPages(pages + 1);
      const { isError } = await query.refetch();
      if (isError) setPages(pages);
      return !isError;
    },
  };
};

/** Resolves to false when the session changed meanwhile; there is nothing to show then. */
export const useMarkAllNotificationsRead = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (): Promise<boolean> => {
      const scope = {
        queryKey: userKeys.notifications(useAuthStore.getState().user?.id),
        exact: true,
      };
      const cache = queryClient.getQueryCache();
      const activeQuery = cache.find(scope);
      if (!activeQuery) return false;
      // Logout clears the cache, even when the same account signs in again.
      const isCurrent = () => cache.find(scope) === activeQuery;
      const listed = new Set(
        queryClient
          .getQueryData<NotificationListResponse>(scope.queryKey)
          ?.items.map(({ id }) => id)
      );

      try {
        const result = await userService.markAllNotificationsRead();
        if (!isCurrent()) return false;
        if (!Number.isSafeInteger(result?.updated) || result.updated < 0) {
          throw new Error("Invalid mark all confirmation");
        }

        await queryClient.cancelQueries(scope);
        if (!isCurrent()) return false;
        queryClient.setQueryData<NotificationListResponse>(scope.queryKey, (current) => {
          if (!current) return current;
          // One that arrived meanwhile may be newer than the server's update.
          const items = current.items.map((item) =>
            listed.has(item.id) ? { ...item, isRead: true } : item
          );
          return {
            ...current,
            items,
            unreadCount: items.filter(({ isRead }) => !isRead).length,
          };
        });
        void queryClient.invalidateQueries(scope);
        return true;
      } catch (error) {
        if (!isCurrent()) return false;
        throw error;
      }
    },
  });
};

export const useMarkNotificationRead = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => userService.markNotificationRead(id),
    onMutate: () => ({
      activeUserId: useAuthStore.getState().user?.id ?? null,
    }),
    onSuccess: (updatedItem, id, context) => {
      const auth = useAuthStore.getState();
      const activeUserId = context?.activeUserId;
      if (!auth.isAuthenticated || !activeUserId || auth.user?.id !== activeUserId) {
        return;
      }

      const key = userKeys.notifications(activeUserId);
      queryClient.setQueryData<NotificationListResponse>(key, (prev) => {
        if (!prev) return prev;
        let wasUnread = false;
        const items = prev.items.map((item) => {
          if (item.id !== id) return item;
          if (!item.isRead) wasUnread = true;
          return { ...item, ...updatedItem, isRead: true };
        });
        return {
          ...prev,
          items,
          unreadCount: wasUnread
            ? Math.max(0, prev.unreadCount - 1)
            : prev.unreadCount,
        };
      });
      void queryClient.invalidateQueries({ queryKey: key });
    },
    onError: (error, _id, context) => {
      const auth = useAuthStore.getState();
      const activeUserId = context?.activeUserId;
      if (!auth.isAuthenticated || !activeUserId || auth.user?.id !== activeUserId) {
        return;
      }
      const status = (error as { response?: { status?: number } })?.response?.status;
      if (status === 403 || status === 404) {
        void queryClient.invalidateQueries({
          queryKey: userKeys.notifications(activeUserId),
        });
      }
    },
  });
};
