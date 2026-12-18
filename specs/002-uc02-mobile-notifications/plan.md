# Implementation Plan: Quản lý thông báo và đăng ký thiết bị trên Mobile App

**Branch**: `002-uc02-mobile-notifications` | **Date**: 2026-12-18 | **Spec**: [spec.md](file:///d:/DATN/CODE/mobile-app/specs/002-uc02-mobile-notifications/spec.md)

**Input**: Feature specification from `specs/002-uc02-mobile-notifications/spec.md`

## Summary

Triển khai đầy đủ `UC-02.1` (danh sách thông báo cá nhân + `includeUnreadCount=true` trên huy hiệu chuông Trang chủ + chặn khách vãng lai + cô lập theo tài khoản), `UC-02.2` (đánh dấu đã đọc 1 lần, chống gọi lặp, báo lỗi rõ ràng và đồng bộ lại khi gặp `403`/`404`), và `UC-02.4` (đăng ký device token với `provider: "fcm"` và `platform: "android" | "ios"`, xử lý mượt khi từ chối quyền hoặc chạy simulator, sửa key invalidation và bổ sung điều hướng khi chạm thông báo kể cả cold-start); giữ `UC-02.3` là N/A cho Mobile App. Không sửa bất kỳ tệp cấu hình bảo vệ nào (`app.json`, `package.json`, `tsconfig.json`, `.env*`, `.gitignore`).

## Technical Context

**Language/Version**: TypeScript ~6.0.3, React 19.2.3, React Native 0.86.3, Expo ~57.0.28
**Primary Dependencies**: `@tanstack/react-query` ^5.104.2, `zustand` ^5.0.15, `axios` ^1.20.0, `expo-notifications` ~57.0.25, `expo-device` ~57.0.2, `expo-secure-store` ~57.0.4, `@react-navigation/native` ^7.5.1
**Storage**: `expo-secure-store` (`fcmPushToken` & auth tokens qua `src/shared/services/secureStore.ts`); server state qua TanStack Query v5
**Testing**: Jest ^29.7.0 (`jest-expo` ~57.0.6) + `@testing-library/react-native` ^13.3.3 (`npm test`, `npm run test:e2e`, `LIVE_E2E=1` HTTP + MySQL)
**Target Platform**: Android / iOS Mobile App (`aud = "client"`)
**Project Type**: Mobile App (React Native / Expo feature-modular architecture)
**Performance Goals**: Tránh gọi API dư thừa khi là khách vãng lai hoặc khi nhấn lặp cùng thông báo; cập nhật UI tức thì sau xác nhận server
**Constraints**: Không sửa tệp bảo vệ (`app.json`, `package.json`, `tsconfig.json`, `.env*`, `.gitignore`); không log raw device token hoặc credential; giữ `UC-02.3` ngoài phạm vi
**Scale/Scope**: 11 tệp nguồn trong `src/` + 6 tệp unit test + 1 mocked E2E + 1 live full-stack E2E + cập nhật `docs/usecase-audit.md` và `docs/task.md`

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principle | Pre-Design | Post-Design | Notes |
|---|---|---|---|
| **I. Feature-Modular Mobile Architecture** | PASS | PASS | Mọi helper, service, hook, screen giữ đúng cấu trúc `src/modules/user/`, `src/modules/location/`, `src/shared/`. |
| **II. Client-Only Auth Scope & Secure Token Storage** | PASS | PASS | Dùng `useAuthStore` (`aud = "client"`), `secureStorage` (`expo-secure-store`), xóa `fcmPushToken` & query cache khi logout/hết hạn phiên. |
| **III. Offline-Resilient QR Ticket & Real-Time Sync** | PASS | PASS | Đăng ký FCM device token với `provider: "fcm"`, làm mới query khi nhận push, điều hướng deep-link an toàn (gồm cold-start) không mở nhầm `BookingTicket` cho thông báo không phải vé. |
| **IV. Mobile UX, Native Permissions & Type Safety** | PASS | PASS | Thoái lui êm khi từ chối quyền thông báo/simulator; TanStack Query v5 cho server state, Zustand v5 cho auth state; `npm run typecheck` (`tsc --noEmit`) `0` lỗi. |
| **V. Pragmatic Verification & Simplicity** | PASS | PASS | YAGNI, tái sử dụng `extractApiErrorMessage`, `userKeys`, `secureStorage`; kiểm chứng qua unit test, mocked E2E, live full-stack HTTP+MySQL E2E và `typecheck`. |
| **Protected Config Gate** | PASS | PASS | Không sửa `app.json`, `package.json`, `tsconfig.json`, `.env*`, `.gitignore` (Decision `C-01`). |

## Project Structure

### Documentation (this feature)

```text
specs/002-uc02-mobile-notifications/
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/
│   └── mobile-notifications.md
├── checklists/
│   ├── requirements.md
│   └── notifications-api-ux.md
└── tasks.md
```

### Source Code (repository root)

```text
src/
├── app/
│   └── navigation/RootNavigator.tsx                   # Pass onReady state (isNavigationReady) to usePushNotifications
├── shared/
│   ├── types/auth.ts                                  # NotificationItem (+type), NotificationListResponse, RegisterDeviceTokenRequest/Response
│   ├── utils/notificationNavigation.ts                # Pure resolveNotificationNavigationTarget (PAYMENT_SUCCEEDED -> BookingTicket, booking status -> MyBookings, etc.)
│   ├── utils/notificationNavigation.test.ts           # Unit tests for push notification tap routing
│   ├── services/pushNotificationService.ts            # provider: "fcm", trim + <=512 check, safe permission/platform handling
│   ├── services/pushNotificationService.test.ts       # Unit tests for permissions, simulator, token validation, provider: "fcm"
│   ├── hooks/usePushNotifications.ts                  # userKeys.notificationsRoot() + bookingKeys.myBookingsRoot() invalidation (auth-guarded), deferred cold-start (!isLoading && isNavigationReady), safe routing
│   └── hooks/usePushNotifications.test.tsx            # Unit tests for setup, foreground invalidation, tap & cold-start routing
├── modules/
│   ├── booking/
│   │   └── hooks/useBookingQueries.ts                 # Add bookingKeys.myBookingsRoot() = ["bookings", "me"] for prefix invalidation
│   ├── user/
│   │   ├── utils/notificationUtils.ts                 # Event label map ("Chung" fallback), badge formatter, response normalizer
│   │   ├── utils/notificationUtils.test.ts            # Unit tests for helpers
│   │   ├── services/userService.ts                    # GET /notifications/me?includeUnreadCount=true
│   │   ├── hooks/useUserQueries.ts                    # User-scoped notification key, auth gate, unreadCount decrement, 403/404 resync
│   │   ├── screens/NotificationsScreen.tsx            # Type badge, guest guard, loading/empty/error+retry, duplicate tap guard, error feedback
│   │   └── screens/NotificationsScreen.test.tsx       # Unit tests for list, mark-read, duplicate tap, 403/404 resync, states
│   └── location/
│       └── screens/
│           ├── HomeScreen.tsx                         # Live unreadCount bell badge (>0, 99+ cap) & guest Auth SignIn redirect
│           └── HomeScreen.notifications.test.tsx      # Unit tests for Home bell badge & guest tap guard
e2e/
├── uc02-notifications.e2e.test.tsx                    # Mocked end-to-end flows for UC-02.1, UC-02.2, UC-02.4
└── uc02-live-fullstack.e2e.test.tsx                   # Live HTTP + MySQL E2E against be-datn UC-02 (gated by LIVE_E2E=1)
```

**Structure Decision**: Giữ nguyên kiến trúc module hiện có (`src/app`, `src/modules/user`, `src/modules/location`, `src/modules/booking`, `src/shared`). Không tạo slice/store mới cho thông báo; thêm hai tệp helper thuần nhỏ: `src/modules/user/utils/notificationUtils.ts` (ánh xạ nhãn, định dạng huy hiệu, chuẩn hóa payload) và `src/shared/utils/notificationNavigation.ts` (phân giải đích điều hướng thông báo đẩy, tránh phụ thuộc ngược `shared -> modules/user`).

## Complexity Tracking

Không có vi phạm Constitution nào cần ngoại lệ.
