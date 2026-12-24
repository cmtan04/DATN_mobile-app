# Use-Case-by-Use-Case Audit — Mobile App (`mobile-app`)

- **Repository**: `CODE/mobile-app`
- **Audit Date**: `2026-12-21` (UC-06 Completed — 100% Mobile UCs PASS; branch `006-uc06-mobile-reviews`)
- **Reference Specs**:
  - `Báo cáo/Tuần 4/Tuan_04_Phan_tich_yeu_cau_SRS.md` (§4, `UC-01.1`–`UC-10.4`)
  - `Báo cáo/Tuần 5/Tuan_05_Thiet_ke_he_thong.md` (§2.1, §3.3, §3.4, §5.2, §6.2)
- **Latest Update**: `2026-12-23`, branch `008-availability-calendar` (see `UC-03.3`); live E2E `15/15` on `2026-12-24`
- **Gap Index**: `CODE/mobile-app/docs/gap-analysis.md`

## Summary Counts

| Status | Count | Use Cases |
| :--- | :---: | :--- |
| **`PASS`** | **24** | `UC-01.1`–`UC-01.7`, `UC-02.1`, `UC-02.2`, `UC-02.4`, `UC-03.1`–`UC-03.5`, `UC-04.1`–`UC-04.5`, `UC-05.1`, `UC-06.1`–`UC-06.3` |
| **`PARTIAL`** | **0** | — |
| **`MISMATCH`** | **0** | — |
| **`MISSING`** | **0** | — |
| **`N/A`** | **22** | `UC-02.3`, `UC-05.2`, `UC-05.3`, `UC-06.4`, `UC-07.1`–`UC-07.7`, `UC-08.1`–`UC-08.3`, `UC-09.1`–`UC-09.4`, `UC-10.1`–`UC-10.4` |
| **Total** | **46** | `UC-01.1` – `UC-10.4` (24 Mobile-applicable) |

---

## UC-01: Quản lý tài khoản cá nhân

### `UC-01.1`: Đăng nhập
- **Status**: `[PASS]`
- **Main Flow**: `SignInScreen` + `useLoginMutation` + `authService.login` inject `audience: "client"`, fetch `GET /users/me` when `/auth/sign-in` omits `user` (with `try/catch` `clearAllSessionData()` cleanup on error), reject `Admin` (`userRole === 0`) at both login and `authStore.initializeAuth()`, bypass 401 refresh on both `"/auth/"` & `"/otp/"` in `axiosClient`, and extract API errors via `extractApiErrorMessage`.
- **Alt/Exception Flows**: `2a`, `3a` (Admin guard + unverified-email shortcut to `OtpVerify { purpose: "REG", autoSend: true }` matching `"Email is not verified"`), `5a`: **PASS**.
- **Verification**: `SignInScreen.test.tsx`, `axiosClient.test.ts`, `e2e/uc01-account.e2e.test.tsx` (mocked E2E `6/6` pass), and `e2e/uc01-live-fullstack.e2e.test.tsx` (`LIVE_E2E=1` HTTP+MySQL `UC-01.1`–`UC-01.7` live full-stack pass against `be-datn:8089` + `datn:3306`).
- **Update (`2026-12-24`, spec `010-account-unlock-request`)**: a locked account sees the reason and can ask for unlocking. Verified by `e2e/uc01-account-unlock.e2e.test.tsx` and live `e2e/uc07-customer-api-live.e2e.test.tsx`.

### `UC-01.2`: Đăng xuất
- **Status**: `[PASS]`
- **Main Flow**: `ProfileScreen` confirms logout -> `useAuthStore.logout()` calls `POST /auth/logout` with `{ refreshToken? }`, then executes `secureStorage.clearAllSessionData()` (`accessToken`, `refreshToken`, `fcmPushToken`, `ticket_cache_index`, `ticket_cache_*`) and `logoutCleanupHandler()` (`queryClient.clear()`) unconditionally inside `try/finally`.
- **Push token** (branch `fix/logout-device-token`): `logout()` also sends the saved FCM token as `deviceToken`, so the server stops sending this account's notifications to the phone.
- **Alt/Exception Flows**: `3a`, `4a` (offline/401 resilience & `sessionExpiredHandler`): **PASS**.
- **Verification**: `authStore.test.ts`, `secureStore.test.ts`, `e2e/uc01-account.e2e.test.tsx`.

### `UC-01.3`: Đổi mật khẩu
- **Status**: `[PASS]`
- **Main Flow**: `ChangePasswordScreen` enforces `PASSWORD_REGEX` (`6..255` chars, letter + digit) and `confirmPassword` match, submits `{ currentPassword, newPassword, confirmPassword }` to `POST /users/me/change-password`, clears password inputs on success, and extracts errors cleanly.
- **Alt/Exception Flows**: `3a`, `4a`: **PASS**.
- **Verification**: `ChangePasswordScreen.test.tsx`, `e2e/uc01-account.e2e.test.tsx`.

### `UC-01.4`: Cập nhật hồ sơ cá nhân
- **Status**: `[PASS]`
- **Main Flow**: `ProfileScreen` removes `"Quản trị viên"` label; `EditProfileScreen` enforces read-only `email`, no `bio`, `PHONE_REGEX` (`/^(\+84|0)[0-9]{8,10}$/`), valid `http(s)://` `avatarUrl`, unchanged no-op skip, and shared `mediaUpload.ts` pre-check (`JPEG/PNG/WEBP`, `<= 5 MB` before `POST /upload/signature`) + denied gallery permission handling.
- **Alt/Exception Flows**: `3a`, `3b`: **PASS**.
- **Verification**: `EditProfileScreen.test.tsx`, `mediaUpload.test.ts`, `e2e/uc01-account.e2e.test.tsx`.

### `UC-01.5`: Quên mật khẩu
- **Status**: `[PASS]`
- **Main Flow**: `ForgotPasswordScreen` -> `OtpVerifyScreen` (explicit `purpose: "RESET"`, removed `"token-placeholder"` fallback, blocks navigation if `resetToken` missing) -> `ResetPasswordScreen` (`PASSWORD_REGEX` -> `POST /auth/reset-password` -> `SignIn` with prefilled `email`).
- **Alt/Exception Flows**: `2a`, `3a`: **PASS**.
- **Verification**: `ForgotPasswordFlow.test.tsx`, `e2e/uc01-account.e2e.test.tsx`.

### `UC-01.6`: Đăng ký tài khoản
- **Status**: `[PASS]`
- **Main Flow**: `SignUpScreen` validates `PHONE_REGEX` + `PASSWORD_REGEX`, calls `POST /auth/sign-up` WITHOUT calling `setAuth`/persisting tokens, routes to `OtpVerify { email, purpose: "REG" }`, calls `POST /auth/verify-email` + `60s` `REG` resend, then returns to `SignIn` with prefilled `email`.
- **Alt/Exception Flows**: `2a`, `4a`: **PASS**.
- **Verification**: `SignUpScreen.test.tsx`, `e2e/uc01-account.e2e.test.tsx`.

### `UC-01.7`: Đăng ký làm Chủ cơ sở (Dual-Path)
- **Status**: `[PASS]`
- **Main Flow**:
  - Path A (`OwnerRequestScreen`): Hides upgrade CTA from `Owner` on `ProfileScreen`; renders status cards (`NONE`/`PENDING`/`APPROVED`/`REJECTED`), collects `businessName`, `businessAddress`, optional image picker upload (`<= 5 MB`) OR URL `identityDocUrl`, optional `description`, verifies `OWN` OTP -> `POST /users/me/owner-request` -> syncs `authStore` & `userKeys.me()`.
  - Path B (`OwnerRegisterScreen`): Public guest screen linked from `SignIn`, `SignUp`, and guest `ProfileScreen`; collects account + business fields, URL-only optional `identityDocUrl` (no `/upload/signature`), `OWN` OTP invalidated on email edit -> `POST /auth/owner-register` -> renders `#applicationId` Pending card + Sign-In button.
- **Alt/Exception Flows**: `1a`, `3a`: **PASS**.
- **Verification**: `OwnerRequestScreen.test.tsx`, `OwnerRegisterScreen.test.tsx`, `e2e/uc01-account.e2e.test.tsx`.

---

## UC-02: Quản lý thông báo

### `UC-02.1`: Xem danh sách thông báo cá nhân
- **Status**: `[PASS]`
- **Older items** (branch `fix/list-limits`): "Xem thông báo cũ hơn" loads the notifications after the newest 100, one page at a time.
- **Main Flow**: `userService.getMyNotifications()` calls `GET /notifications/me` with `includeUnreadCount=true` (normalized via `normalizeNotificationListResponse`); `useNotifications` scopes `userKeys.notifications(userId)` and gates on `isAuthenticated && Boolean(userId)`; `HomeScreen` renders server `unreadCount` badge (`> 0`, `99+` cap) and guards guest taps to `Auth -> SignIn`; `NotificationsScreen` renders newest-first items with 8 event labels + `"Chung"` fallback (`getNotificationTypeLabel`), loading, empty (`"Chưa có thông báo nào"`), error + retry, pull-to-refresh, and guest/session-expiry guard; `logoutCleanupHandler` (`queryClient.clear()`) prevents cross-account leakage.
- **Alt/Exception Flows**: `1a` (guest blocked), `2a` (empty), `3a` (fetch/refresh error + retry): **PASS**.
- **Verification**: `notificationUtils.test.ts`, `HomeScreen.notifications.test.tsx`, `NotificationsScreen.test.tsx`, `e2e/uc02-notifications.e2e.test.tsx`, and `e2e/uc02-live-fullstack.e2e.test.tsx` (`LIVE_E2E=1` HTTP+MySQL against `be-datn` UC-02).

### `UC-02.2`: Đánh dấu thông báo đã đọc
- **Status**: `[PASS]`
- **Main Flow**: `NotificationsScreen.handlePressItem` guards against already-read (`item.isRead`) and in-flight taps (`pendingIdsRef` + `pendingIds`), preventing duplicate `PATCH /notifications/:id/read` calls; `useMarkNotificationRead` captures `activeUserId`, guards against logout/account switch, updates `isRead: true` & clamps `unreadCount` (`Math.max(0, unreadCount - 1)`) only in `onSuccess`, and invalidates `userKeys.notifications(activeUserId)`.
- **Alt/Exception Flows**: `2a` (`403`/`404` & `400`/network): **PASS** — keeps unread state, displays dismissible inline error banner via `extractApiErrorMessage`, and triggers `userKeys.notifications(activeUserId)` resync on `403`/`404`.
- **Verification**: `NotificationsScreen.test.tsx`, `e2e/uc02-notifications.e2e.test.tsx`, and `e2e/uc02-live-fullstack.e2e.test.tsx`.
- **Mark all** (`2026-12-24`, spec 009): "Đánh dấu tất cả là đã đọc" above the list marks everything on the web and app side in one request, older pages too. It shows while the server counts unread ones; on an error the banner says so and nothing changes.

### `UC-02.3`: Nhận thông báo thời gian thực (SSE Web Stream)
- **Status**: `[PASS]` (added to mobile on `2026-12-23`; needs no Firebase, so it also works in Expo Go)
- **Main Flow**: `useNotificationStream` (mounted in `RootNavigator`) listens to `GET /notifications/stream/:userId` with `react-native-sse` while a customer is signed in and the app is open; every new notification refreshes notifications, bookings and place questions.
- **Alt/Exception Flows**: lost network or server restart (retry after 5 s, up to 60 s), expired session (renewed before reconnecting), app in the background (closed, reopened with the app), logout (closed): **PASS**.
- **Verification**: `useNotificationStream.test.tsx`, `e2e/uc07-customer-api-live.e2e.test.tsx`.

### `UC-02.4`: Đăng ký thiết bị nhận thông báo (FCM Device Token)
- **Status**: `[PASS]`
- **Main Flow**: `registerForPushNotificationsAsync` accepts a physical device or an Android emulator, sets the Android channel, notification permission, `typeof token === "string"`, trimmed `1..512` length, and persists locally in `secureStorage`; `syncDeviceTokenWithBackend` validates `android`/`ios` and posts `{ token, platform, provider: "fcm" }` to `POST /notifications/device-token` without logging raw tokens; `RootNavigator` passes `onReady` (`isNavigationReady`) to `usePushNotifications`, which guards foreground invalidation (`userKeys.notificationsRoot()`, `bookingKeys.myBookingsRoot()`) on live `isAuthenticated`, processes cold-start `getLastNotificationResponseAsync()` once when `!isLoading && isNavigationReady && navigationRef.isReady()`, and routes via `resolveNotificationNavigationTarget` (only `PAYMENT_SUCCEEDED` + `bookingCode` -> `BookingTicket`; `BOOKING_CREATED`/`BOOKING_CANCELLED`/`HOLD_EXPIRED`/`REFUND_REQUESTED` -> `MyBookings`; `OWNER_APPLICATION_DECIDED` -> `OwnerRequest`; unauthenticated -> `Auth -> SignIn`); logout clears `fcmPushToken` via `secureStorage.clearAllSessionData()` (`app.json` configured for Firebase push in `feat/android-push-build`).
- **Alt/Exception Flows**: `1a` (denied permission / simulator / missing Firebase config): **PASS** (graceful `null` return with `0` backend registration calls).
- **Verification**: `notificationNavigation.test.ts`, `pushNotificationService.test.ts`, `usePushNotifications.test.tsx`, `e2e/uc02-notifications.e2e.test.tsx`, and `e2e/uc02-live-fullstack.e2e.test.tsx`.

---

## UC-03: Tìm kiếm và lưu địa điểm yêu thích

### `UC-03.1`: Tìm kiếm và lọc địa điểm (Từ khóa, bản đồ, giá, loại hình)
- **Status**: `[PASS]`
- **Map** (branch `fix/list-limits`): loads up to 500 places in the radius instead of 50.
- **Main Flow**: Shared `src/shared/api/locationCatalog.ts` (`getServices` filtering `isActive !== false`, `toLocationQueryParams` serializing `serviceIds` comma-separated `ALL`-match) and `src/shared/components/LocationFilterModal.tsx` (syncs via `useEffect` on `[visible, initialFilters]`, removes dead `selectedRating` filter, supports `locationTypeId`, price range, `minArea`/`maxArea`, `guestCount` stepper, multi-select `serviceIds`, `sortBy`/`sortOrder`); `LocationListScreen` & `MapScreen` + `useLocationMap` share full filters without `modules/location` coupling (`0` cross-module imports in `src/modules/map/`), and `MapScreen` renders non-blocking GPS permission-denied banner with `"Mở Cài đặt"` (`Linking.openSettings()`).
- **Alt/Exception Flows**: `2a` (empty results reset + API error `"Thử lại"`): **PASS**.
- **Verification**: `LocationFilterModal.test.tsx`, `LocationListScreen.test.tsx`, `useLocationMap.test.ts`, `MapScreen.test.tsx`, `e2e/uc03-location-discovery.e2e.test.tsx`, and `e2e/uc03-live-fullstack.e2e.test.tsx` (`LIVE_E2E=1` HTTP+MySQL against `be-datn`).

### `UC-03.2`: Xem chi tiết địa điểm
- **Status**: `[PASS]`
- **Main Flow**: `ImageSwiper` normalizes media URLs via `resolveMediaUrl`, detects `type.trim().toUpperCase() === "VIDEO"`, renders `"Video"` + play badge, and plays inline inside `Modal` via `react-native-webview` HTML5 `<video controls playsinline autoplay>` (`Q-01=A`); `LocationDetailScreen` removes all hardcoded fake defaults (`"5.0"`, `24`, `"Nguyễn Văn Chủ"`, `"Superhost"`), displays `"Chưa có đánh giá"` when `averageRating <= 0`, real `owner` (`fullName`, `phoneNumber`, `avatarUrl`), `quantity` rooms, `hourlyPrice`/`nightlyPrice`/`minHours`/`bufferMinutes`, Share confirmation, and owner anti-self-booking guard (`owner.id === user.id`).
- **Alt/Exception Flows**: `2a` (`404` / `isActive === false || isLocked === true` -> `"Địa điểm hiện không khả dụng"` + `"Quay lại"`, skipping `404` query retry): **PASS**.
- **Verification**: `ImageSwiper.test.tsx`, `LocationDetailScreen.test.tsx`, `e2e/uc03-location-discovery.e2e.test.tsx`, and `e2e/uc03-live-fullstack.e2e.test.tsx`.

### `UC-03.3`: Kiểm tra lịch phòng trống (Theo giờ / Theo đêm)
- **Status**: `[PASS]`
- **Main Flow**: `AvailabilityCheckerCard` mounted in `LocationDetailScreen` shows the free rooms of the next 14 days (or of a month in `DateRangeModal`) and of each hour from 07:00 to 23:00 (`HOURLY` disabled without `hourlyPrice`, respecting `minHours`). Picking a period quotes it with `GET /booking/available-rooms`: `availableRooms`, `estimatedTotal` and 15% `depositAmount`, with `roomCount` kept within `availableRooms`, and forwarding selected availability prefill params to `LocationBooking`.
- **Alt/Exception Flows**: `2a` (`availableRooms === 0` or `isOwner` disables `"Đặt phòng"`): **PASS**; `3a` (`extractApiErrorMessage` Vietnamese validation errors): **PASS**.
- **Verification**: `AvailabilityCheckerCard.test.tsx`, `DateRangeModal.test.tsx`, `availabilitySelection.test.ts`, `e2e/uc03-location-discovery.e2e.test.tsx`, and `e2e/uc03-live-fullstack.e2e.test.tsx`.

### `UC-03.4`: Lưu / bỏ lưu địa điểm yêu thích
- **Status**: `[PASS]`
- **Main Flow**: Shared `src/shared/hooks/useFavoriteAction.ts` wired into `HomeScreen`, `LocationListScreen`, `LocationDetailScreen`, `MapScreen`, and `WishlistScreen`; optimistic cache update + rollback across location lists, infinite queries, details, and map nearby cache with `extractApiErrorMessage`; `setLogoutCleanupHandler(() => queryClient.clear())` clears cached flags on logout.
- **Alt/Exception Flows**: `1a` (guest tap per `Q-02=A` shows brief reminder and navigates directly to `Auth -> SignIn` with `0` API calls): **PASS**; `2a` (API/404 failure reverts optimistic state and surfaces error): **PASS**.
- **Verification**: `LocationCard.test.tsx`, `e2e/uc03-location-discovery.e2e.test.tsx`, and `e2e/uc03-live-fullstack.e2e.test.tsx`.

### `UC-03.5`: Xem danh sách địa điểm yêu thích
- **Status**: `[PASS]`
- **Main Flow**: `WishlistScreen` gates `useInfiniteLocationsQuery({ isFavourite: true, limit: 10 }, { enabled: isAuthenticated })`, renders `"Hiện không khả dụng"` badge on `LocationCard` when `isActive === false || isLocked === true` while keeping unfavourite heart enabled, and warns via `Alert.alert` on unavailable card tap instead of navigating to booking.
- **Alt/Exception Flows**: `2a` (empty + `"Khám phá ngay"` CTA, plus error state + `"Thử lại"`): **PASS**.
- **Verification**: `WishlistScreen.test.tsx`, `e2e/uc03-location-discovery.e2e.test.tsx`, and `e2e/uc03-live-fullstack.e2e.test.tsx`.

---

## UC-04: Đặt phòng

### `UC-04.1`: Tạo đơn đặt phòng
- **Status**: `[PASS]`
- **Verification (`2026-12-21`)**: Updated `LocationBookingScreen` (`HOURLY`/`NIGHTLY` + `useAvailableRooms` enabled fix, anti-self-booking guard, `note`, 15% deposit + 10m hold notice, `paymentId`/`holdExpiresAt` handoff) and `SupportScreen` copy. Verified via `typecheck`, Jest unit, offline E2E, and live `e2e/uc04-live-fullstack.e2e.test.tsx`.

### `UC-04.2`: Thanh toán cọc trực tuyến (Quét VietQR PayOS)
- **Status**: `[PASS]`
- **Verification (`2026-12-21`)**: `usePaymentStream` sends `audience=client`, filters by `paymentId`, handles `PAID`/`CONFIRMED` + `FAILED`/`CANCELLED`/`EXPIRED`. `PaymentQRCodeScreen` uses server `holdExpiresAt` (10m default), 5s polling, `settle` outside state updater, 15% deposit breakdown, and 502 reload-verify. Verified in `PaymentQRCodeScreen.test.tsx` and offline E2E.

### `UC-04.3`: Hủy đặt phòng
- **Status**: `[PASS]`
- **Verification (`2026-12-21`)**: Cancel enabled on `CREATED (0)`, `PENDING_PAYMENT (1)`, and `CONFIRMED (2)`; 502 reload-verification before closing modal/navigating; reset cancel form fields on close. Verified in `MyBookingsScreen.test.tsx`, offline E2E, and live full-stack E2E.

### `UC-04.4`: Tạo yêu cầu hoàn tiền (Theo chính sách hủy)
- **Status**: `[PASS]`
- **Verification (`2026-12-21`)**: `computeRefundPreview` (`>=72h` `100%`, `24–72h` `50%`, `<24h` `0%`, `NIGHTLY` `14:00 GMT+7 = 07:00 UTC`), bank fields hidden & omitted when unpaid or `0%`, validated required when `>0%`. Verified in `bookingUtils.test.ts` and `MyBookingsScreen.test.tsx`.

### `UC-04.5`: Xem lịch sử đặt phòng
- **Status**: `[PASS]`
- **Verification (`2026-12-21`)**: Added `CREATED` tab, accumulating `"Tải thêm"` pagination, `"Xem chi tiết"` on all statuses with `PAYMENT_STATUS_LABELS`/`depositAmount`/`refundStatus`/`refundAmount`, `"Tiếp tục thanh toán"` with real error surfacing, and `"Khám phá ngay"` empty CTA. Verified in unit, offline E2E, and live full-stack E2E.

---

## UC-05: Xác thực nhận và trả phòng (Check-in / Check-out)

### `UC-05.1`: Xem / xuất trình vé điện tử QR
- **Status**: `[PASS]`
- **Main Flow**: Removed unsigned `buildTicketQrPayload`; `BookingTicketScreen` always fetches signed `STH1.*` ticket via `GET /booking/:bookingCode/ticket`, caches valid `[CONFIRMED, CHECKED_IN]` tickets in `expo-secure-store` (`ticket_cache_v2_*`) for offline fallback, blocks QR rendering on `400`/`403`/`404` without stale cache fallback, and displays real guest/location/times/status (`BookingStatus.CHECKED_IN = 5`). `MyBookingsScreen` adds `"Đã nhận phòng"` tab/badge, shows `"Vé QR"` for `CONFIRMED`/`CHECKED_IN`, and hides `"Hủy đơn"` for `CHECKED_IN`.
- **Offline** (branch `fix/offline-session`): opening the app without a network keeps the session and the saved tickets; `MyBookingsScreen` lists them when the bookings cannot load. Only a `401`/`403` from the server signs the user out.
- **Verification (`2026-12-21`)**: `npm run typecheck` (`0`), `npm test` (`33/33` suites, `110/110` tests), offline E2E (`5/5` suites, `13/13` tests), live full-stack `e2e/uc05-live-fullstack.e2e.test.tsx` (`1/1`, `185 ms`), Independent Spec Reviewer `APPROVED` (`0` blockers).
- **Gap Ref**: Resolved (`MOB-07`, `MOB-16`).

### `UC-05.2` & `UC-05.3`: Quét QR Check-in / Xác nhận Check-out
- **Status**: `[N/A]` (Scoped to Web CMS `aud = "cms"` per Tuần 5 §2.1, §3.3, §5.2, §6.2)

---

## UC-06: Đánh giá và phản hồi

### `UC-06.1`: Viết đánh giá & chấm điểm sao
- **Status**: `[PASS]`
- **Main Flow**: Added `"Đánh giá"` button + Review Modal on `COMPLETED` bookings in `MyBookingsScreen` (1–5 stars + required comment calling `POST /location-reviews`).
- **Verification (`2026-12-21`)**: `npm run typecheck` (`0`), `npm test` (`34/34` / `111/111`), offline E2E (`6/6` / `14/14`), live E2E `e2e/uc06-live-fullstack.e2e.test.tsx` (`1/1`, `131 ms`).
- **Gap Ref**: Resolved (`MOB-09`).

### `UC-06.2`: Xem danh sách đánh giá
- **Status**: `[PASS]`
- **Main Flow**: `LocationReviewsSection` mounted on `LocationDetailScreen` fetches `GET /location-reviews/location/:id` with star filter (`1`–`5`), displays `averageRating`, `ratingBreakdown`, `ownerReply` & `repliedAt`.
- **Gap Ref**: Resolved (`MOB-08`).

### `UC-06.3`: Báo cáo đánh giá vi phạm
- **Status**: `[PASS]`
- **Main Flow**: Auth-guarded `"Báo cáo đánh giá"` button & reason Modal calling `POST /location-reviews/:id/report`, surfacing `409` duplicate error cleanly.
- **Gap Ref**: Resolved (`MOB-10`).

### `UC-06.4`: Phản hồi đánh giá
- **Status**: `[N/A]` (Web CMS Owner only)

---

## UC-07 .. UC-10 (Web CMS Only)

- `UC-07.1`–`UC-07.7`, `UC-08.1`–`UC-08.3`, `UC-09.1`–`UC-09.4`, `UC-10.1`–`UC-10.4`: `[N/A]`

---

## Customer API Sync (backend specs 011–015, `2026-12-23`)

| Use Case | What changed | Code |
| :--- | :--- | :--- |
| `UC-02.4` | Labels and destinations for every alert a guest can get; opening bookings from an alert reloads them | `notificationNavigation.ts`, `notificationUtils.ts` |
| `UC-03.1`, `UC-03.2` | Disabled place types hidden; public questions; no host phone on the place page | `locationCatalog.ts`, `LocationQuestionsSection.tsx` |
| `UC-04.3`, `UC-04.4` | Bank picked from the server list; refund status, reasons and account update | `RefundAccountFields.tsx`, `RefundAccountModal.tsx`, `BookingOutcomeNotice.tsx` |
| `UC-04.5` | No-show status, filter and "Tôi đã đến"; hours of hourly bookings | `ArrivalClaimModal.tsx`, `MyBookingsScreen.tsx` |
| `UC-05.1` | Host contact from 72 hours before check-in; an offline ticket hides the number after check-out | `TicketHostContact.tsx`, `ticketUtils.ts` |
| `UC-01.2` | Logout clears every saved ticket, including ones saved by older versions | `secureStore.ts` |

- **Tests**: `e2e/uc07-customer-api.e2e.test.tsx` (mocked), `e2e/uc07-customer-api-live.e2e.test.tsx` (live, throwaway MySQL schema).
