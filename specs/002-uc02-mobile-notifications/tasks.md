---

description: "Task list for Mobile App UC-02 Notifications & FCM Device Token"
---

# Tasks: Quản lý thông báo và đăng ký thiết bị trên Mobile App

**Input**: Design documents from `specs/002-uc02-mobile-notifications/`
**Prerequisites**: [plan.md](file:///d:/DATN/CODE/mobile-app/specs/002-uc02-mobile-notifications/plan.md), [spec.md](file:///d:/DATN/CODE/mobile-app/specs/002-uc02-mobile-notifications/spec.md), [research.md](file:///d:/DATN/CODE/mobile-app/specs/002-uc02-mobile-notifications/research.md), [data-model.md](file:///d:/DATN/CODE/mobile-app/specs/002-uc02-mobile-notifications/data-model.md), [mobile-notifications.md](file:///d:/DATN/CODE/mobile-app/specs/002-uc02-mobile-notifications/contracts/mobile-notifications.md)

**Tests**: Included per project TDD & UC-02 `[PASS]` gates (`npm test`, `npm run test:e2e`, `LIVE_E2E=1` HTTP + MySQL E2E, `npm run typecheck`). Test files MUST be retained and committed.

**Organization**: Tasks are grouped by user story (`US1` = `UC-02.1`, `US2` = `UC-02.2`, `US3` = `UC-02.4`; `UC-02.3` is N/A) so each story can be implemented and verified independently.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (`[US1]`, `[US2]`, `[US3]`)
- Exact file paths included in every task description

---

## Phase 1: Setup (Shared Types & Pure Notification Helpers)

**Purpose**: Establish shared TypeScript contracts and pure utility functions without touching protected config files (`package.json`, `app.json`, `tsconfig.json`, `.env*`, `.gitignore`).

- [X] T001 Add `NotificationType`, optional `NotificationItem.type`, `NotificationListResponse` (`NotificationListResponse.items`, `NotificationListResponse.unreadCount`), `DeviceTokenPlatform`, `RegisterDeviceTokenRequest` (`RegisterDeviceTokenRequest.token`, `RegisterDeviceTokenRequest.platform`, `RegisterDeviceTokenRequest.provider`), and `RegisterDeviceTokenResponse` (`RegisterDeviceTokenResponse.platform`, `RegisterDeviceTokenResponse.provider`) citing `data-model.md` in `src/shared/types/auth.ts`
- [X] T002 Create pure notification UI helpers (`getNotificationTypeLabel` with the 8 Vietnamese labels + `"Chung"` fallback per `NotificationItem.type` in `data-model.md`, `formatUnreadBadgeCount`, and `normalizeNotificationListResponse`) in `src/modules/user/utils/notificationUtils.ts`
- [X] T003 Write failing unit tests for `notificationUtils` (8 event labels, `"Chung"` fallback, `0`/`99`/`100` -> `99+` badge formatting, response normalization) in `src/modules/user/utils/notificationUtils.test.ts`

---

## Phase 2: Foundational (Service & User-Scoped Query Foundation)

**Purpose**: Align notification API calls and user-scoped TanStack Query cache foundation before story UI and push integration.

**⚠️ CRITICAL**: No User Story UI/hook implementation can begin until this phase is complete.

- [X] T004 Update `userService.getMyNotifications` to call `GET /notifications/me` with `{ params: { includeUnreadCount: true } }` and return normalized `NotificationListResponse` (`NotificationListResponse.items`, `NotificationListResponse.unreadCount` per `data-model.md`) in `src/modules/user/services/userService.ts`
- [X] T005 Update `userKeys.notificationsRoot()` and `userKeys.notifications(userId?: number | null)` plus `useNotifications` (reading `isAuthenticated` & `user?.id` per `NotificationItem.userId` in `data-model.md` from `useAuthStore`, gating `enabled: enabled && isAuthenticated && Boolean(user?.id)`) in `src/modules/user/hooks/useUserQueries.ts`

**Checkpoint**: Foundation ready — `US1`, `US2`, and `US3` implementation can now proceed cleanly.

---

## Phase 3: User Story 1 - Xem danh sách thông báo cá nhân và bộ đếm chưa đọc (`UC-02.1`, Priority: P1) 🎯 MVP

**Goal**: Authenticated client users see accurate server `unreadCount` on the Home bell (`> 0`, `99+` cap), guests are blocked from fetching and routed to Sign-In, `NotificationsScreen` renders newest-first items with type labels, loading/empty/error+retry/pull-to-refresh states, and logout/account switch clears all previous data.

**Independent Test**: Run `NotificationsScreen.test.tsx` and `HomeScreen.notifications.test.tsx` verifying guest redirect, unread badge counts (`0`, `3`, `120` -> `99+`), event category labels + `"Chung"` fallback, empty state, error+retry state, and zero leak after logout/account switch.

### Tests for User Story 1

- [X] T006 [P] [US1] Write failing unit tests for Home bell badge (`0` hidden, `3`, `99+` cap, guest hidden & no fetch, guest tap navigates to `Auth` `{ screen: "SignIn" }`, authenticated tap navigates to `Notifications`) in `src/modules/location/screens/HomeScreen.notifications.test.tsx`
- [X] T007 [P] [US1] Write failing unit tests for `NotificationsScreen` list rendering (newest-first items, type labels & `"Chung"` fallback, loading, empty `"Chưa có thông báo nào"`, error + retry CTA, pull-to-refresh error banner keeping cached items, guest prompt to `Auth` `{ screen: "SignIn" }`, and live session-expiry transition while mounted) in `src/modules/user/screens/NotificationsScreen.test.tsx`

### Implementation for User Story 1

- [X] T008 [US1] Update `HomeScreen` to read `useNotifications()` unread count via `formatUnreadBadgeCount`, render live badge only when `isAuthenticated && unreadCount > 0`, and guard bell tap to call `navigation.navigate("Auth", { screen: "SignIn" })` when guest or `navigation.navigate("Notifications")` when signed in in `src/modules/location/screens/HomeScreen.tsx`
- [X] T009 [US1] Update `NotificationsScreen` to enforce guest guard (prompt & button calling `navigation.navigate("Auth", { screen: "SignIn" })` when `!isAuthenticated`, including live session-expiry transition), render event category label (`getNotificationTypeLabel`), read/unread styling per `NotificationItem.isRead` (`data-model.md`), loading, empty state, error state with retry button, pull-to-refresh (clearing stale banners on user-initiated refresh), and dismissible inline error banner when refresh fails with cached items in `src/modules/user/screens/NotificationsScreen.tsx`

**Checkpoint**: User Story 1 (`UC-02.1`) works independently and passes `HomeScreen.notifications.test.tsx` + `NotificationsScreen.test.tsx`.

---

## Phase 4: User Story 2 - Đánh dấu thông báo đã đọc (`UC-02.2`, Priority: P2)

**Goal**: Tapping an unread notification marks it read (`PATCH /notifications/:id/read`), updates `isRead` & decrements `unreadCount` by 1 only on server confirmation, prevents duplicate/concurrent requests on repeated taps, surfaces error feedback via `extractApiErrorMessage`, and resyncs from server on `403` / `404`.

**Independent Test**: Run `NotificationsScreen.test.tsx` mark-read scenarios proving single request on rapid/repeated taps, `unreadCount` decrement by `1`, error banner/message without false read state, and automatic list resync on `403` and `404`.

### Tests for User Story 2

- [X] T010 [US2] Extend `NotificationsScreen.test.tsx` with failing tests for `UC-02.2`: tapping unread marks read and decrements badge, repeated taps on read or in-flight item send `0` extra `PATCH` calls, network/`400` failure keeps unread & shows dismissible error banner, and `403`/`404` failure preserves error banner + triggers list resync in `src/modules/user/screens/NotificationsScreen.test.tsx`

### Implementation for User Story 2

- [X] T011 [US2] Update `useMarkNotificationRead` to capture `activeUserId`, verify `useAuthStore.getState().isAuthenticated && useAuthStore.getState().user?.id === activeUserId` before mutating cache (preventing late cache re-seeding after logout/switch), update user-scoped cache only in `onSuccess` (setting `NotificationItem.isRead: true` and clamping `NotificationListResponse.unreadCount` via `Math.max(0, unreadCount - 1)` only if item was previously unread per `data-model.md`) plus invalidating `userKeys.notifications(activeUserId)`, and invalidate `userKeys.notifications(activeUserId)` on `403`/`404` error responses in `src/modules/user/hooks/useUserQueries.ts`
- [X] T012 [US2] Update `NotificationsScreen` `handlePressItem` (in-app taps mark read only without leaving screen) to skip items where `NotificationItem.isRead` (`data-model.md`) is `true` or `pendingIdsRef.current.has(item.id)`, wrap `markRead.mutateAsync` in `try/catch/finally` updating `pendingIdsRef` + `pendingIds` state, clear prior error banner on new user-initiated attempt, and display a dismissible inline error banner using `extractApiErrorMessage` when marking read fails (preserving banner across `403`/`404` background resync until dismissed/retried) in `src/modules/user/screens/NotificationsScreen.tsx`

**Checkpoint**: User Stories 1 and 2 (`UC-02.1`, `UC-02.2`) both pass independently.

---

## Phase 5: User Story 3 - Đăng ký FCM device token & xử lý quyền thông báo (`UC-02.4`, Priority: P3)

**Goal**: Authenticated sessions on supported physical devices request notification permission, validate/trim token (`1..512` chars), and register `POST /notifications/device-token` with `platform: "android" | "ios"` and `provider: "fcm"`. Permission denied / simulator / invalid token degrades gracefully with zero API calls and zero raw token logs. Foreground push refreshes `userKeys.notificationsRoot()` and bookings; push taps (foreground, background, cold-start via `getLastNotificationResponseAsync`) route safely for authenticated sessions without opening `BookingTicket` for non-ticket events.

**Independent Test**: Run `pushNotificationService.test.ts` and `usePushNotifications.test.tsx` verifying permission grant vs deny, simulator skip, token trim/`>512` rejection, `provider: "fcm"` payload, no registration when guest, `userKeys.notificationsRoot()` invalidation, safe tap routing, single cold-start navigation, and no raw token logging.

### Tests for User Story 3

- [X] T013 [P] [US3] Write failing unit tests for `resolveNotificationNavigationTarget` (`PAYMENT_SUCCEEDED` + `bookingCode` -> `BookingTicket`, `BOOKING_CREATED`/`BOOKING_CANCELLED`/`HOLD_EXPIRED`/`REFUND_REQUESTED` -> `MyBookings`, `OWNER_APPLICATION_DECIDED` -> `OwnerRequest`, unknown/missing -> `Notifications`) in `src/shared/utils/notificationNavigation.test.ts` and `pushNotificationService` (simulator skip, permission denied -> `null` & no backend call, granted -> trimmed token stored in `secureStorage` & `POST /notifications/device-token` with `provider: "fcm"`, reject empty/`>512` token & unsupported platform, zero raw token logs) in `src/shared/services/pushNotificationService.test.ts`
- [X] T014 [P] [US3] Write failing unit tests for `usePushNotifications` (guest skips setup & skips foreground invalidation, authenticated registers & syncs FCM token, account switch after logout re-registers FCM token for new user, foreground notification invalidates `userKeys.notificationsRoot()` & `bookingKeys.myBookingsRoot()`, tap routes `PAYMENT_SUCCEEDED` -> `BookingTicket` and `BOOKING_CREATED`/`BOOKING_CANCELLED` -> `MyBookings`, cold-start `getLastNotificationResponseAsync` waits for `!isLoading && isNavigationReady` and routes once without duplicate) in `src/shared/hooks/usePushNotifications.test.tsx`

### Implementation for User Story 3

- [X] T015 [US3] Create `resolveNotificationNavigationTarget` per `data-model.md` §6 in `src/shared/utils/notificationNavigation.ts`, add `bookingKeys.myBookingsRoot` (`["bookings", "me"]`) in `src/modules/booking/hooks/useBookingQueries.ts`, and update `registerForPushNotificationsAsync` (enforce `typeof tokenResponse.data === "string"`, trim token, enforce `1..512` chars per `RegisterDeviceTokenRequest.token` in `data-model.md`, safe permission-denied & Firebase-error fallback, no raw token logging) and `syncDeviceTokenWithBackend` (validate `RegisterDeviceTokenRequest.platform` is `"android"`/`"ios"`, send `RegisterDeviceTokenRequest.provider: "fcm"`, return `boolean`) in `src/shared/services/pushNotificationService.ts`
- [X] T016 [US3] Update `RootNavigator` to track `isNavigationReady` via `<NavigationContainer onReady={...}>` and pass it into `usePushNotifications(navigationRef, isNavigationReady)` in `src/app/navigation/RootNavigator.tsx`, and update `usePushNotifications` to sync on `!isLoading && isAuthenticated && user?.id`, read live `useAuthStore.getState().isAuthenticated` inside listener callbacks (guarding foreground `addNotificationReceivedListener` before invalidating `userKeys.notificationsRoot()` and `bookingKeys.myBookingsRoot()`), defer consuming/marking `Notifications.getLastNotificationResponseAsync()` until `!isLoading && isNavigationReady && navigationRef.isReady()` (once per notification identifier for cold-start), and route authenticated taps via `resolveNotificationNavigationTarget` (or `Auth` `{ screen: "SignIn" }` when unauthenticated, without auto-marking read) in `src/shared/hooks/usePushNotifications.ts`

**Checkpoint**: All three user stories (`UC-02.1`, `UC-02.2`, `UC-02.4`) are implemented and unit-tested.

---

## Phase 6: End-to-End Verification, Live Full-Stack Check & Documentation Sync

**Purpose**: Verify full cross-story behavior in mocked E2E and live HTTP + MySQL E2E against `be-datn` UC-02, ensure zero typecheck errors, run Independent Spec Review, and update repository audit/task tracking docs.

- [X] T017 Create mocked end-to-end test suite covering `UC-02.1`, `UC-02.2`, and `UC-02.4` (Home bell badge, guest guard, list order/labels, mark-read idempotency, `403`/`404` resync, FCM `provider: "fcm"` registration & permission-denied skip, cold-start/foreground tap routing, logout isolation) in `e2e/uc02-notifications.e2e.test.tsx`
- [X] T018 Create live full-stack HTTP + MySQL E2E suite (`LIVE_E2E=1`) resolving backend dir via `process.env.BE_DATN_DIR ?? path.resolve(__dirname, "../../be-datn")` + temporary schema on MySQL `127.0.0.1:3306` with `e2e-*` accounts, verifying two-account isolation, `GET /notifications/me?includeUnreadCount=true`, `PATCH /notifications/:id/read` (`200`, repeat idempotency, `403` cross-user & `404` resync), `POST /notifications/device-token` (`provider: "fcm"`, response without token echo), permission-denied skip, logout cleanup, and full DB/schema teardown in `e2e/uc02-live-fullstack.e2e.test.tsx`
- [X] T019 Run full verification suite: `npm run typecheck`, `npm test`, `npm run test:e2e`, and live `LIVE_E2E=1` run of `e2e/uc02-live-fullstack.e2e.test.tsx` (confirming clean schema/account teardown and zero secret leaks), followed by Independent Spec Review (`/speckit-review` via fresh subagent) in `d:\DATN\CODE\mobile-app`
- [X] T020 Update UC-02 entries (`UC-02.1`, `UC-02.2`, `UC-02.4` -> `[PASS]`, `UC-02.3` `[N/A]`, updated summary counts & verification evidence) in `docs/usecase-audit.md` and mark UC-02 complete while shifting `NEXT -> UC-03` in `docs/task.md`

---

## Dependencies & Execution Order

### Phase Dependencies

- **Phase 1 (Setup)**: No dependencies — `T001` creates shared types first, followed by `T002` and `T003` (`T002` imports types from `T001`, `T003` tests `T002`).
- **Phase 2 (Foundational)**: Depends on Phase 1 (`T001`, `T002`) — BLOCKS Phases 3–5.
- **Phase 3 (US1 - `UC-02.1`)**: Depends on Phase 2 (`T004`, `T005`).
- **Phase 4 (US2 - `UC-02.2`)**: Depends on Phase 2 (`T005`) and builds on Phase 3 (`NotificationsScreen.tsx`).
- **Phase 5 (US3 - `UC-02.4`)**: Depends on Phase 1 (`T001`, `T002`) and Phase 2 (`T005` for `userKeys.notificationsRoot()`). Can run in parallel with Phases 3–4 once Phase 2 completes.
- **Phase 6 (E2E & Docs)**: Depends on Phases 3, 4, and 5 completion.

### Parallel Opportunities

- `T003` runs right after `T002` (both after `T001`).
- `T006` and `T007` (failing unit tests for US1) can be written in parallel.
- `T013` and `T014` (failing unit tests for US3) can be written in parallel.
- Phase 5 (`T013`–`T016`) touches `src/shared/services/pushNotificationService*` and `src/shared/hooks/usePushNotifications*`, independent of `HomeScreen.tsx` / `NotificationsScreen.tsx` in Phases 3–4.

---

## Parallel Example: User Story 1 & User Story 3

```text
# Parallel unit test creation in Phase 3 (US1):
T006: src/modules/location/screens/HomeScreen.notifications.test.tsx
T007: src/modules/user/screens/NotificationsScreen.test.tsx

# Parallel unit test creation in Phase 5 (US3):
T013: src/shared/services/pushNotificationService.test.ts
T014: src/shared/hooks/usePushNotifications.test.tsx
```

---

## Implementation Strategy

### MVP First (User Story 1 Only)

1. Complete Phase 1 (`T001`–`T003`) and Phase 2 (`T004`–`T005`).
2. Complete Phase 3 (`T006`–`T009`) for `UC-02.1` (Home badge + `NotificationsScreen` + guest guard).
3. Validate `HomeScreen.notifications.test.tsx` and `NotificationsScreen.test.tsx` independently.

### Incremental Delivery

1. Deliver `US1` (`UC-02.1` list, unreadCount, guest guard, session isolation).
2. Add `US2` (`UC-02.2` mark-read idempotency, error feedback, `403`/`404` resync).
3. Add `US3` (`UC-02.4` FCM `provider: "fcm"`, denied-permission fallback, cold-start/tap routing).
4. Execute Phase 6 mocked E2E, live HTTP+MySQL E2E, typecheck, Independent Spec Review, and doc updates.
