# Data Model: Mobile App UC-02 Notifications

**Feature**: `002-uc02-mobile-notifications`
**Date**: 2026-12-18

## Entities & TypeScript Contracts (`src/shared/types/auth.ts`)

### 1. `NotificationType`

Known backend event types from `be-datn/specs/002-uc02-notification-management/contracts/notification-events.md` and their mobile display labels:

- `"BOOKING_CREATED"` -> `"Đặt phòng mới"`
- `"PAYMENT_SUCCEEDED"` -> `"Thanh toán thành công"`
- `"HOLD_EXPIRED"` -> `"Hết hạn giữ chỗ"`
- `"BOOKING_CANCELLED"` -> `"Hủy đặt phòng"`
- `"REFUND_REQUESTED"` -> `"Yêu cầu hoàn tiền"`
- `"REVIEW_REPLIED"` -> `"Phản hồi đánh giá"`
- `"OWNER_APPLICATION_SUBMITTED"` -> `"Hồ sơ chủ cơ sở"`
- `"OWNER_APPLICATION_DECIDED"` -> `"Kết quả chủ cơ sở"`

Client code accepts `type?: string` (or `NotificationType | (string & {})`) and falls back to Vietnamese label `"Chung"` when unknown or absent.

### 2. `NotificationItem`

| Field | Type | Constraints / Notes |
|---|---|---|
| `id` | `number` | Unique server notification ID |
| `userId` | `number` | Owner account ID matching active authenticated `user.id` |
| `type` | `string` (optional) | Event type from backend; unknown/missing -> `"Chung"` label |
| `title` | `string` | Notification headline |
| `message` | `string` | Notification body |
| `isRead` | `boolean` | Read flag (`false` -> unread dot & highlight; `true` -> read) |
| `createdAt` | `string` | ISO timestamp (server sorts `createdAt DESC, id DESC`) |
| `updatedAt` | `string` | ISO timestamp |

### 3. `NotificationListResponse`

| Field | Type | Constraints / Notes |
|---|---|---|
| `items` | `NotificationItem[]` | Ordered newest-first from `GET /notifications/me?includeUnreadCount=true` |
| `unreadCount` | `number` | Non-negative integer server unread count |

### 4. `DeviceTokenPlatform` & `RegisterDeviceTokenRequest`

| Field | Type | Constraints / Notes |
|---|---|---|
| `token` | `string` | Trimmed non-empty string, `1..512` chars |
| `platform` | `"android" \| "ios"` | Only native mobile platforms send `provider: "fcm"` |
| `provider` | `"fcm"` | Explicit FCM provider required by UC-02.4 contract |

### 5. `RegisterDeviceTokenResponse` (FCM Safe Response)

| Field | Type | Constraints / Notes |
|---|---|---|
| `id` | `number` | Device token record ID |
| `userId` | `number` | Authenticated owner of registration |
| `platform` | `"android" \| "ios" \| "web"` | Registered platform |
| `provider` | `"fcm" \| "legacy"` | Registered provider (`"fcm"`) |
| `createdAt` | `string` | ISO timestamp |
| `updatedAt` | `string` | ISO timestamp |

*(Note: Backend omits raw `token` echo when `provider === "fcm"`.)*

### 6. Client Push Notification Navigation Target (`resolveNotificationNavigationTarget`)

Pure union describing resolved destination when user taps an OS push notification (in-app `NotificationsScreen` taps only mark read; OS push taps navigate & refresh without auto-marking read):

- `{ screen: "BookingTicket"; params: { bookingCode: string } }` — strictly when `type === "PAYMENT_SUCCEEDED"` and `data.bookingCode` is a trimmed non-empty string.
- `{ screen: "MyBookings" }` — when `type` is `"BOOKING_CREATED"`, `"BOOKING_CANCELLED"`, `"HOLD_EXPIRED"`, or `"REFUND_REQUESTED"`.
- `{ screen: "OwnerRequest" }` — when `type` is `"OWNER_APPLICATION_DECIDED"`.
- `{ screen: "LocationDetail"; params: { locationId: number } }` — for any other type that carries a positive `locationId` (`"QUESTION_ANSWERED"`, `"REVIEW_REPLIED"`); pushed as a new screen. *(Added `2026-12-24`)*
- `{ screen: "Notifications" }` — default fallback for all other authenticated notifications (`"OWNER_APPLICATION_SUBMITTED"`, unknown/unspecified types, or a missing `bookingCode` or `locationId`).
- When `!isAuthenticated`, push taps route to `Auth` (`{ screen: "SignIn" }`) rather than protected screens.

## State Transitions

1. **Unread Notification -> Read**:
   - Trigger: User taps unread item (`isRead === false` and not in-flight in `pendingIdsRef`).
   - In-flight: `id` added to `pendingIdsRef` + `pendingIds` state; repeated taps ignored.
   - Success (`200`): `item.isRead = true`, `unreadCount = Math.max(0, unreadCount - 1)` (only if previously unread), and invalidate `userKeys.notifications(userId)`.
   - Failure (`403` / `404`): keep `isRead = false`, show inline dismissible error banner, invalidate/refetch user-scoped notification query to resync.
   - Failure (`400` / network): keep `isRead = false`, show inline dismissible error banner.
2. **Auth Session Change**:
   - Guest (`!isAuthenticated`): `useNotifications` disabled (`{ items: [], unreadCount: 0 }`), Home bell hides badge, tapping bell navigates to `navigation.navigate("Auth", { screen: "SignIn" })`, no `POST /notifications/device-token`.
   - Login (`isAuthenticated && user.id`): `useNotifications` fetches `includeUnreadCount=true`; `usePushNotifications` requests permission and, if granted on physical iOS/Android device, registers `provider: "fcm"` token.
   - Logout / Expired Session: `secureStorage.clearAllSessionData()` removes `fcmPushToken` & tokens; `logoutCleanupHandler()` clears React Query cache (`0` leaked items/unreadCount).
