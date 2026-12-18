# Research: Mobile App UC-02 Notifications & FCM Device Token

**Feature**: `002-uc02-mobile-notifications`
**Date**: 2026-12-18

## 1. Notification List & Unread Count Contract (`UC-02.1`)

- **Decision**: Call `GET /notifications/me` with `params: { includeUnreadCount: true }` in `userService.getMyNotifications()` and parse `{ items, unreadCount }` (normalizing safely via `normalizeNotificationListResponse` if an unexpected array shape arrives).
- **Rationale**: Backend contract (`be-datn/specs/002-uc02-notification-management/contracts/notifications-api.md`) returns `{ items: NotificationItem[], unreadCount: number }` when `includeUnreadCount=true`, computed server-side from the authenticated account's records ordered by `createdAt DESC, id DESC`. Using `unreadCount` directly eliminates client-side drift and replaces the hardcoded red dot in `HomeScreen.tsx`.
- **Alternatives considered**:
  - Keeping legacy array response and counting `!item.isRead` on the client: rejected because backend explicitly supports `includeUnreadCount=true` as the canonical count source and `UC-02.1` requires syncing `includeUnreadCount=true`.

## 2. User-Scoped Query Cache & Logout Isolation (`UC-02.1`, `UC-02.2`)

- **Decision**: Scope TanStack Query notification key to `userKeys.notifications(userId?: number | null)` (`["user", "notifications", userId ?? "guest"]`), keep `userKeys.notificationsRoot()` (`["user", "notifications"]`), and gate `useNotifications()` with `enabled: enabled && isAuthenticated && Boolean(user?.id)`. Rely on `useAuthStore.logout()` + `setLogoutCleanupHandler(() => queryClient.clear())` and `secureStorage.clearAllSessionData()` to purge cache on logout/session expiry.
- **Rationale**: Prevents cross-account stale cache flash when switching users and avoids firing unauthenticated `GET /notifications/me` calls when browsing as a guest. Matches Constitution II & IV (TanStack Query v5 for server state, Zustand v5 for auth/session state).
- **Alternatives considered**:
  - Storing notifications in a separate Zustand store: rejected as redundant and violating Constitution IV's server-state vs client-state separation.

## 3. Mark-Read Idempotency, Error Feedback & `403`/`404` Resync (`UC-02.2`)

- **Decision**: Guard taps in `NotificationsScreen.tsx` by checking `!item.isRead` and a `useRef<Set<number>>` (plus state `pendingIds`) for synchronous same-tick double-tap protection before invoking `markRead.mutateAsync(item.id)` inside `try/catch/finally`. In `useMarkNotificationRead()`, update cached `{ items, unreadCount }` only **onSuccess** (never before server confirmation) with `unreadCount = Math.max(0, unreadCount - 1)` when the item was unread, and invalidate `userKeys.notifications(userId)`. On error, surface `extractApiErrorMessage(error, "Không thể đánh dấu đã đọc thông báo.")` in a dismissible inline error banner (also shown if pull-to-refresh fails while cached items exist; user-initiated refresh/retry clears stale banners, whereas `403`/`404` background resync preserves the mark-read error banner until dismissed or retried), and when HTTP status is `403` or `404`, invalidate `userKeys.notifications(userId)` to resync server state. In-app taps stay on `NotificationsScreen` (backend `NotificationItem` carries no `bookingCode`, and staying in-screen ensures idempotency and inline error banners remain visible).
- **Rationale**: Satisfies both `UC-02.2` requirements (no duplicate calls, no false read state, clear inline error feedback, resync on `403`/`404`) and reuses existing `extractApiErrorMessage` utility in `src/shared/utils/apiError.ts`.
- **Alternatives considered**:
  - Optimistic mutation before server response with rollback: rejected because AC-2 explicitly requires not falsely marking as read when `403`/`404`/network failure occurs.

## 4. FCM Device Token Registration & Permission Handling (`UC-02.4`)

- **Decision**: Update `syncDeviceTokenWithBackend(token)` in `src/shared/services/pushNotificationService.ts` to validate `Platform.OS` (`"android"` | `"ios"`), trim and check `token.length > 0 && token.length <= 512`, and POST `{ token, platform: Platform.OS, provider: "fcm" }` to `/notifications/device-token`. Return `boolean` instead of throwing, and never log the raw token. In `registerForPushNotificationsAsync()`, return `null` cleanly when `!Device.isDevice` or permission status `!== "granted"` or native token fetch fails (missing Firebase config in `app.json`).
- **Rationale**: Aligns directly with `be-datn` `POST /notifications/device-token` (`provider: "fcm"` valid only on `android`/`ios` with `client` scope, token trimmed `<= 512` chars) and respects `constitution.md` + protected file rules (`app.json` not modified).
- **Alternatives considered**:
  - Modifying `app.json` to add placeholder `googleServicesFile`: rejected because `app.json` is a protected config file and no Firebase config file exists in the repository (Decision `C-01`).

## 5. Notification Receipt & Tap Routing Including Cold-Start (`UC-02.4`)

- **Decision**: In `usePushNotifications.ts`:
  - Fix received-listener invalidation key from `["notifications"]` to `userKeys.notificationsRoot()` and `bookingKeys.myBookingsRoot()` (`["bookings", "me"]`, fixing `bookingKeys.myBookings()` which returned `["bookings", "me", undefined]` and missed parameterized queries), and guard with `if (!isAuthenticated) return;` so unauthenticated devices never trigger refetches.
  - Add pure helper `resolveNotificationNavigationTarget(data)` in `src/shared/utils/notificationNavigation.ts` (avoiding new `shared -> modules/user` layer coupling) that routes only `PAYMENT_SUCCEEDED` with non-empty `bookingCode` to `BookingTicket`, routes `BOOKING_CREATED` / `BOOKING_CANCELLED` / `HOLD_EXPIRED` / `REFUND_REQUESTED` to `MyBookings`, routes `OWNER_APPLICATION_DECIDED` to `OwnerRequest`, and defaults to `Notifications`, never opening `BookingTicket` for unpaid or non-ticket notifications.
  - Pass `isNavigationReady` state from `<NavigationContainer onReady={() => setIsNavigationReady(true)}>` in `RootNavigator.tsx` into `usePushNotifications(navigationRef, isNavigationReady)` and defer consuming/marking `Notifications.getLastNotificationResponseAsync()` until `!isLoading && isNavigationReady && navigationRef.isReady()`. When `!isAuthenticated`, push taps navigate to `navigationRef.navigate("Auth", { screen: "SignIn" })` instead of protected screens. Push tap navigates + refreshes without auto-marking read.
- **Rationale**: Resolves `MOB-12` (cold-start + blind `BookingTicket` routing) and fixes the mismatched query key `["notifications"]` vs `userKeys.notifications()`.
- **Alternatives considered**:
  - Navigating guests directly to protected screens from push taps: rejected because unauthenticated users must not bypass auth boundaries.
