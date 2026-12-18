# Mobile Notifications API Contract (`UC-02`)

Aligned with `be-datn`: [notifications-api.md](file:///C:/Users/ADMIN/.codex/worktrees/uc02-be/be-datn/specs/002-uc02-notification-management/contracts/notifications-api.md).

## 1. `GET /notifications/me?includeUnreadCount=true`

- **Auth**: Bearer access token (`aud = "client"`). Not called when `!isAuthenticated`.
- **Query Params**: `includeUnreadCount: true`
- **200 Response**:
  ```json
  {
    "items": [
      {
        "id": 12,
        "userId": 5,
        "type": "PAYMENT_SUCCEEDED",
        "title": "Thanh toán thành công",
        "message": "Đơn BK-101 đã được xác nhận.",
        "isRead": false,
        "createdAt": "2026-12-18T03:10:00.000Z",
        "updatedAt": "2026-12-18T03:10:00.000Z"
      }
    ],
    "unreadCount": 1
  }
  ```
- **Error Responses**: `401` triggers central refresh/session expiry in `axiosClient.ts`; network/5xx triggers React Query error state with manual Retry CTA on `NotificationsScreen`.

## 2. `PATCH /notifications/:id/read`

- **Auth**: Bearer access token (`aud = "client"`).
- **Body**: None.
- **200 Response**: Updated `NotificationItem` (`isRead: true`). Calling on an already-read item is idempotent on backend, and client prevents duplicate calls when `item.isRead === true` or request is in flight.
- **Error Responses**:
  - `403`: Notification belongs to another account -> show error feedback, preserve unread UI state, invalidate/refetch notifications list.
  - `404`: Notification missing/deleted -> show error feedback, preserve unread UI state, invalidate/refetch notifications list.
  - `400` / network / `5xx`: show error feedback via `extractApiErrorMessage`, preserve unread UI state.

## 3. `POST /notifications/device-token`

- **Auth**: Bearer access token (`aud = "client"`). Not called when guest, simulator (`!Device.isDevice`), permission denied, unsupported platform (not `"android"` or `"ios"`), or invalid token (empty after trim or `> 512` chars).
- **Request Body**:
  ```json
  {
    "token": "<trimmed-fcm-token>",
    "platform": "android",
    "provider": "fcm"
  }
  ```
- **201 Response** (`provider: "fcm"` omits `token` echo):
  ```json
  {
    "id": 7,
    "userId": 5,
    "platform": "android",
    "provider": "fcm",
    "createdAt": "2026-12-18T03:10:00.000Z",
    "updatedAt": "2026-12-18T03:10:00.000Z"
  }
  ```
- **Error Responses**: `400` / `401` / `403` / network failures are caught safely without crashing the app or logging raw tokens.

## 4. Incoming FCM Push `data` Payload (`UC-02.4`)

- **Payload fields** (attached to `notification.request.content.data`):
  ```json
  {
    "notificationId": "12",
    "type": "PAYMENT_SUCCEEDED",
    "bookingCode": "BK-101"
  }
  ```
- **Client handling**:
  - Foreground receipt (`isAuthenticated === true`): invalidates `userKeys.notificationsRoot()` and `bookingKeys.myBookingsRoot()` (`["bookings", "me"]`).
  - Tap (`foreground` / `background` / `cold-start`): resolves destination via `resolveNotificationNavigationTarget(data)` (never routes unpaid `BOOKING_CREATED` or non-ticket notifications to `BookingTicket`; routes unauthenticated taps to `Auth -> SignIn`). Does not auto-call `PATCH /notifications/:id/read`.
