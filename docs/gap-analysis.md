# Gap Analysis — Mobile App (`mobile-app`)

- **Repository**: `CODE/mobile-app`
- **Analysis Date**: `2026-12-16`
- **Reference Specs**:
  - `Báo cáo/Tuần 4/Tuan_04_Phan_tich_yeu_cau_SRS.md` (SRS)
  - `Báo cáo/Tuần 5/Tuan_05_Thiet_ke_he_thong.md` (System Design)
- **Constitution**: `.specify/memory/constitution.md` (`v1.0.0`)
- **Static Check**: `npm run typecheck` (`tsc --noEmit`) exits `0`

## Summary

| Priority | `[MISSING]` | `[PARTIAL]` | `[MISMATCH]` | Total |
| :--- | :---: | :---: | :---: | :---: |
| **P0** | 6 | 1 | 2 | **9** |
| **P1** | 2 | 5 | 1 | **8** |
| **P2** | 1 | 4 | 2 | **7** |
| **Total** | **9** | **10** | **5** | **24** |

## Verified Implemented Baseline

- **Navigation & Stack (`src/app/navigation/`)**: `MainTabNavigator` implements the 4 Customer tabs (*Khám phá* `HomeTab`, *Bản đồ* `MapTab`, *Yêu thích* `WishlistTab`, *Cá nhân* `ProfileTab`) backed by `RootNavigator` and `AuthNavigator` native stacks.
- **Auth & Token Lifecycle (`src/modules/auth/`, `src/shared/`)**: Sign-in (`POST /auth/sign-in`), Forgot Password -> OTP Verify -> Reset Password (`POST /otp/send`, `POST /otp/verify`, `POST /auth/reset-password`), dual-token persistence in `expo-secure-store` (`secureStorage`), 401 refresh queue (`POST /auth/refresh-token` in `axiosClient.ts`), logout (`POST /auth/logout` + `clearTokens` in `useAuthStore`).
- **User Profile & Notifications (`src/modules/user/`, `src/shared/hooks/usePushNotifications.ts`)**: `ProfileScreen`, `EditProfileScreen` (with Cloudinary avatar upload via `POST /upload/signature` + `expo-image-picker`), `ChangePasswordScreen` (`POST /users/me/change-password`), `NotificationsScreen` (`GET /notifications/me`, `PATCH /notifications/:id/read`), `pushNotificationService` (`expo-notifications` foreground handler, Android channel, `getDevicePushTokenAsync`, `POST /notifications/device-token`).
- **Discovery, Map & Favourites (`src/modules/location/`, `src/modules/map/`)**: `HomeScreen` (categories, destinations, recommended grid), `LocationListScreen` (keyword search, infinite scroll, `LocationFilterModal` for `locationTypeId` / `minPrice` / `maxPrice` / `sortBy`), `LocationDetailScreen` (gallery, amenities, map preview, related locations), `WishlistScreen`, `MapScreen` (`LeafletMapView` via `react-native-webview`, `expo-location` GPS lookup, radius selector `2/5/10/20/50` km, LocationIQ/Goong/local autocomplete & reverse geocode, `MapPreviewCard`).
- **Booking & VietQR Payment (`src/modules/booking/`, `src/modules/payment/`)**: Nightly availability check (`GET /booking/available-rooms`), booking creation (`POST /booking`) + checkout (`POST /transactions/checkout`), `PaymentQRCodeScreen` (`react-native-qrcode-svg`, copy bank info via `expo-clipboard`, countdown timer, SSE listener via `react-native-sse` on `/transactions/stream`), `PaymentResultScreen`, `MyBookingsScreen` (search, status filter, continue payment, basic cancel modal).
- **Offline Ticket Storage (`src/modules/booking/utils/ticketUtils.ts`)**: `ticketCache` persists up to 20 bookings in `expo-secure-store` for offline display in `BookingTicketScreen`.

*(Architectural alignment note: Tuần 5 §2.1, §3.3, §5.2, §6.2 and `constitution.md` scope Mobile App to `aud = "client"` Customer workflows and assign Owner QR Check-in/Check-out to Web CMS `aud = "cms"`, so absence of Owner Check-in Scanner in `mobile-app` aligns with Tuần 5 design.)*

---

## P0 (Blocker / Security / Core Flow)

### 1. MOB-01: Missing Email OTP Verification in Sign-Up Flow
- **Status**: `[MISSING]`
- **Spec Ref**: `UC-01.6`, `FR-1.1` (`POST /auth/sign-up`, `POST /otp/send`, `POST /otp/verify`)
- **Code Evidence**:
  - `src/modules/auth/screens/SignUpScreen.tsx:76-103` calls `useRegisterMutation` and runs `navigation.goBack()` instead of sending/verifying a 6-digit email OTP.
  - `useRegisterMutation` (`src/modules/auth/hooks/useAuthMutations.ts:27-38`) immediately calls `setAuth(...)` if `accessToken` is returned.
  - `OtpVerifyScreen.tsx:75-81` is hardcoded for password reset only (`ResetPassword`), and `AuthStackParamList` (`src/app/navigation/types.ts:12`) lacks a flow mode (`register` vs `reset`).
- **Required Action**: Support `register` OTP flow mode after sign-up before activating the user session.

### 2. MOB-02: Missing `aud = "client"` Scope Enforcement & Admin Account Blocking
- **Status**: `[MISSING]`
- **Spec Ref**: Tuần 5 §3.4 & §5.2 (`POST /auth/sign-in`), `EXP-05`, Constitution II
- **Code Evidence**:
  - `authService.login` (`src/modules/auth/services/authService.ts:13-16`) and `LoginRequest` (`src/shared/types/auth.ts:20-24`) omit `aud = "client"` scope.
  - `useLoginMutation` (`useAuthMutations.ts:14-25`) and `useAuthStore` (`authStore.ts:27-64`) never reject `user.userRole === 0` (`Admin`), and `ProfileScreen.tsx:21` explicitly renders `"Quản trị viên"` for `role === 0`.
- **Required Action**: Send client scope on sign-in and reject/purge Admin sessions (`userRole === 0`) on login and bootstrap.

### 3. MOB-03: Location Detail Missing Availability Checker & Hourly/Package Pricing Display
- **Status**: `[MISSING]`
- **Spec Ref**: `UC-03.2`, `UC-03.3`, `FR-3.2` (`GET /booking/available-rooms`)
- **Code Evidence**: `LocationDetailScreen.tsx` has no availability checker widget (dates/hours/rental-mode selector calling `GET /booking/available-rooms` with estimated cost); `LocationDetail` (`src/shared/types/location.ts:64-80`, `src/modules/location/types.ts:73-80`) lacks hourly/nightly/package pricing tiers, and `LocationDetailScreen.tsx:302, 307` hardcodes `"Giá mỗi đêm"` and `" / đêm"`.
- **Required Action**: Display hourly/nightly/package pricing tiers and add an interactive `HOURLY`/`NIGHTLY` availability checker on `LocationDetailScreen`.

### 4. MOB-04: Booking Creation Only Supports `NIGHTLY` — Missing `HOURLY` & `PKG` Modes, Time Slots, and `note` Persistence
- **Status**: `[MISSING]`
- **Spec Ref**: `UC-04.1`, `FR-4.1`, Tuần 5 §3.2a & §4.2 (`tb_booking`: `bookingType`, `pricingId`, `startTime`, `endTime`, `note`)
- **Code Evidence**:
  - `GetAvailableRoomsRequest` (`src/shared/types/booking.ts:23-27`) and `CreateBookingRequest` (`lines 33-40`) lack `bookingType` (`HOURLY`/`NIGHTLY`/`PKG`), `pricingId`, `startTime`, `endTime`, and `note`.
  - `LocationBookingScreen.tsx:40-70, 96-108` only renders `DateRangeModal` for overnight stays and does not forward `note` into `createBookingMutation.mutateAsync`.
- **Required Action**: Add `HOURLY` (date + time slots) and `PKG` (`pricingId`) selection modes, update availability/create DTOs, and persist `note` on `POST /booking`.

### 5. MOB-05: Hold-Slot Countdown Mismatch (15 Minutes Instead of 10 Minutes)
- **Status**: `[MISMATCH]`
- **Spec Ref**: `UC-04.1`, `UC-04.2`, `FR-4.1`, `FR-4.3`, `NFR-04`, Tuần 5 §2.1 & §3.2 (`TTL = 600 giây`), Constitution III
- **Code Evidence**:
  - `PaymentQRCodeScreen.tsx:24, 67` hardcodes `PAYMENT_TIMEOUT_SECONDS = 15 * 60` and `"Phiên thanh toán đã hết hạn (15 phút)."`.
  - `computeRemainingSeconds` (`src/modules/booking/utils/ticketUtils.ts:35`) defaults `fallbackSeconds = 15 * 60`.
  - `SupportScreen.tsx:20` (`FAQ_ITEMS`) claims 15 minutes hold time.
- **Required Action**: Standardize hold countdown fallback to 10 minutes (`600s`) driven by `holdExpiresAt` / `expiredAt`, and update FAQ copy.

### 6. MOB-06: Cancel Booking Missing Unpaid Cancellation, Refund Policy Preview & Required Bank Validation
- **Status**: `[PARTIAL]`
- **Spec Ref**: `UC-04.3`, `UC-04.4`, `UC-04.5`, `FR-4.4`, Tuần 5 §4.2 (`tb_refund_request`: `100`/`50`/`0`)
- **Code Evidence**:
  - `MyBookingsScreen.tsx:242-296` only shows `"Hủy phòng"` for `CONFIRMED` (none for `CREATED`/`PENDING_PAYMENT`) and omits `"Xem chi tiết"` for non-confirmed bookings.
  - Cancel modal (`lines 368-421`) lacks refund policy preview (`100%`/`50%`/`0%`) while `SupportScreen.tsx:24` states mismatched `"3–7 ngày hoàn 80%"`; `handleConfirmCancel` (`lines 115-125`) sends `undefined` bank fields without validation for refundable cancellations.
  - `BookingStatus` (`src/shared/types/booking.ts:5-11`) and `STATUS_TABS` omit `CHECKED_IN`, `EXPIRED`/`CREATED` coverage, and refund status display.
- **Required Action**: Allow cancelling unpaid bookings, show exact refund tier (`100%`/`50%`/`0%`), validate bank fields when refundable, add `CHECKED_IN`/refund statuses, and fix FAQ policy text.

### 7. MOB-07: Digital QR Ticket Renders Unsigned Local JSON Instead of Backend-Signed `qrTicketToken`
- **Status**: `[MISMATCH]`
- **Spec Ref**: `UC-05.1`, `FR-5.1`, Tuần 5 §3.3, §4.2 (`tb_booking.qrTicketToken`), §5.2 (`GET /booking/:bookingCode/ticket`), Constitution III
- **Code Evidence**:
  - `bookingService.ts` has no method calling `GET /booking/:bookingCode/ticket`.
  - `BookingTicketScreen.tsx:37-49, 120` skips fetch if `initialBooking` is passed and renders an **unsigned client-built JSON string** via `buildTicketQrPayload` (`src/modules/booking/utils/ticketUtils.ts:19-30`).
  - `BookingTicketScreen.tsx:189, 193` hardcodes `"14:00 • ..."` and `"12:00 • ..."` regardless of `HOURLY` vs `NIGHTLY`.
- **Required Action**: Fetch and cache the backend-signed `qrTicketToken` from `GET /booking/:bookingCode/ticket` and render exact check-in/out times by booking type.

### 8. MOB-08: Missing Location Reviews List & Owner Reply Display
- **Status**: `[MISSING]`
- **Spec Ref**: `UC-06.2`, `FR-6.1`, `FR-6.2`, Tuần 5 §5.2 (`GET /location-reviews/location/:locationId`)
- **Code Evidence**: `LocationReview` (`src/modules/location/types.ts:48-55`) omits `ownerReply`/`repliedAt`, `locationService.ts` lacks `GET /location-reviews/location/:locationId`, and `LocationDetailScreen.tsx` renders no reviews list, star distribution, star filter, or owner replies.
- **Required Action**: Fetch and display paginated location reviews, star breakdown, star filter, and owner replies on `LocationDetailScreen`.

### 9. MOB-09: Missing 1–5 Star Review Submission for `COMPLETED` Bookings
- **Status**: `[MISSING]`
- **Spec Ref**: `UC-06.1`, `FR-6.1`, Tuần 5 §5.2 (`POST /location-reviews`)
- **Code Evidence**: `MyBookingsScreen.tsx:285-296` only shows `"Đặt lại"` for `COMPLETED` bookings; no `"Viết đánh giá"` button, 1–5 star form, or `POST /location-reviews` call exists in `src/`.
- **Required Action**: Add 1–5 star review submission modal/screen for `COMPLETED` bookings calling `POST /location-reviews`.

---

## P1 (Required UC / Screen / Flow)

### 10. MOB-10: Missing Report Violating Review Feature
- **Status**: `[MISSING]`
- **Spec Ref**: `UC-06.3`, `FR-6.3`, Tuần 5 §5.2 (`POST /location-reviews/:id/report`)
- **Code Evidence**: No service method, mutation, or report-reason UI exists anywhere in `src/modules/location/` or `src/modules/user/`.
- **Required Action**: Add review violation report action + reason sheet calling `POST /location-reviews/:id/report` (redirecting guests to Sign-In).

### 11. MOB-11: Owner Request Screen Missing Required Business Form & Auth Store Sync
- **Status**: `[PARTIAL]`
- **Spec Ref**: `UC-01.7`, `FR-1.4`, Tuần 5 §4.2 (`tb_owner_application`), §6.2
- **Code Evidence**:
  - `userService.submitOwnerRequest` (`src/modules/user/services/userService.ts:40-47`) posts with **no request body**, and `OwnerRequestScreen.tsx` has only a submit button with no business fields (`businessName`, `businessAddress`, `identityDocUrl` upload, `description`).
  - `useOwnerRequest` (`useUserQueries.ts:40-48`) does not update `authStore.user`, and `ProfileScreen.tsx:147-151` displays `"Đăng ký trở thành Chủ nhà"` even when `user.userRole === 1`.
- **Required Action**: Add business registration fields + document upload to `OwnerRequestScreen`, sync `authStore.user` on submission, and hide/adapt entry for existing Owners.

### 12. MOB-12: Push Notification Cold-Start Deep-Link & In-App Notification Routing Incomplete
- **Status**: `[PARTIAL]`
- **Spec Ref**: `UC-02.4`, Tuần 5 §6.2, Constitution III
- **Code Evidence**:
  - `usePushNotifications.ts:45-60` does not check `Notifications.getLastNotificationResponseAsync()` for cold-start launches and routes any `bookingCode` exclusively to `BookingTicket` (inappropriate for cancelled/expired/pending-payment/review notifications).
  - `NotificationsScreen.tsx:24-28` (`handlePressItem`) marks read without navigating to the target screen.
- **Required Action**: Handle cold-start notification responses via `getLastNotificationResponseAsync()`, route by notification type/status, and navigate on in-app notification tap.

### 13. MOB-13: Location Filter Modal Broken Rating Filter & Missing Spec Filters
- **Status**: `[PARTIAL]`
- **Spec Ref**: `UC-03.1`, `FR-3.1`
- **Code Evidence**:
  - `LocationFilterModal.tsx:60-85, 194-220` renders `"Đánh Giá Của Khách"` chips (`selectedRating`) but drops `selectedRating` in `handleApply` (dead UI), lacks `guestCount`, `startDate`/`endDate`, `radiusKm`, and amenities/services filters, and does not sync `useState` when `initialFilters` changes.
- **Required Action**: Wire rating, `guestCount`, dates, `radiusKm`, and amenities filters to `GET /locations`, and sync modal state with `initialFilters`.

### 14. MOB-14: Unauthenticated Favourite Toggle Fails Silently Without Redirecting to Sign-In
- **Status**: `[MISMATCH]`
- **Spec Ref**: `UC-03.4` (Alt 1a)
- **Code Evidence**: `HomeScreen.tsx:67`, `LocationListScreen.tsx:234`, `LocationDetailScreen.tsx:106`, and `MapScreen.tsx:158` invoke `toggleFavoriteMutation.mutate(...)` directly without checking `isAuthenticated` or navigating guests to `Auth -> SignIn`.
- **Required Action**: Check authentication before toggling favourites and prompt/redirect guests to Sign-In.

### 15. MOB-15: Checkout Payment Flow Missing 15% Deposit Breakdown & Non-Success SSE / Fallback Handling
- **Status**: `[PARTIAL]`
- **Spec Ref**: `UC-04.2`, `FR-4.2`, Tuần 5 §3.1, §4.2 (`tb_payment`), §5.2 (`SSE /transactions/stream`)
- **Code Evidence**:
  - `LocationBookingScreen.tsx:260-297` labels 100% `totalAmount` as `"Tổng thanh toán"` without breaking down the 15% deposit vs balance due at check-in.
  - `PaymentQRCodeScreen.tsx:46` passes `orderCode` as `paymentId` to `usePaymentStream`, and `usePaymentStream.ts:37-57` ignores `FAILED`/`EXPIRED`/`CANCELLED` events and has no reconnect/manual status fallback.
- **Required Action**: Display 15% deposit breakdown, align SSE stream parameter, handle failure/expiry SSE events, and add manual status recheck/polling fallback.

### 16. MOB-16: QR Ticket Offline Cache Not Populated Proactively Upon Confirmation/History Sync
- **Status**: `[PARTIAL]`
- **Spec Ref**: `UC-05.1`, Constitution III
- **Code Evidence**: `ticketCache.save` (`BookingTicketScreen.tsx:38, 54`) only runs when `BookingTicketScreen` is opened — never upon payment confirmation (`PaymentResultScreen.tsx`) or `MyBookingsScreen.tsx` fetch.
- **Required Action**: Prefetch and cache `qrTicketToken` offline whenever a booking is confirmed or loaded in `MyBookingsScreen`.

### 17. MOB-17: Zero Automated Test Coverage & Missing Test Runner
- **Status**: `[MISSING]`
- **Spec Ref**: Constitution V
- **Code Evidence**: `package.json` has no `test` script or test dependencies, and 0 `*.test.*` / `*.spec.*` files exist in `mobile-app`.
- **Required Action**: Set up lightweight test runner and add targeted checks for booking/ticket/auth utilities and core flows.

---

## P2 (Secondary / Native Config / Hygiene)

### 18. MOB-18: Home Notification Bell Shows Hardcoded Red Dot Regardless of Unread Count
- **Status**: `[MISMATCH]`
- **Spec Ref**: `UC-02.1`, `UC-02.2`
- **Code Evidence**: `HomeScreen.tsx:95-106` unconditionally renders `<View style={styles.notificationBadge} />` without reading unread notifications and opens `Notifications` without an auth check.
- **Required Action**: Bind notification badge to actual unread count and guard guest taps.

### 19. MOB-19: Logout Leaves Push Token & Offline Ticket Cache in SecureStore
- **Status**: `[PARTIAL]`
- **Spec Ref**: `UC-01.2`, `UC-02.4`
- **Code Evidence**: `secureStorage.clearTokens()` (`src/shared/services/secureStore.ts:31-36`) and `useAuthStore.logout()` (`authStore.ts:36-47`) leave `fcmPushToken` and `ticket_cache_*` intact and do not deregister the device token on logout.
- **Required Action**: Clear cached sensitive session data and deregister push token on logout.

### 20. MOB-20: Hardcoded Fallback Rating (`5.0`), Review Count (`24`), and Superhost Label
- **Status**: `[MISMATCH]`
- **Spec Ref**: `UC-03.2`
- **Code Evidence**: `LocationDetailScreen.tsx:152, 155, 187, 190` falls back to `"5.0"`, `24` reviews, `"Nguyễn Văn Chủ"`, and `"Superhost • Phản hồi 100%"`; `LocationCard.tsx:40` and `MapPreviewCard.tsx:103` also show `"5.0"` when `averageRating <= 0`.
- **Required Action**: Render real `averageRating`, `reviewCount`, and owner metadata (or `"Chưa có đánh giá"` when 0).

### 21. MOB-21: Location Detail Gallery Does Not Support Video Media Playback
- **Status**: `[PARTIAL]`
- **Spec Ref**: `UC-03.2`, Tuần 5 §4.2 (`tb_location_media`: `IMAGE` | `VIDEO`)
- **Code Evidence**: `src/modules/location/components/ImageSwiper.tsx:40, 61-68` renders every media item as `<Image />` without checking `type === "VIDEO"`.
- **Required Action**: Support video playback/preview for `VIDEO` media items.

### 22. MOB-22: Anti-Self-Booking Client Guard Missing
- **Status**: `[MISSING]`
- **Spec Ref**: Tuần 5 §3.4 & §5.2 (`location.ownerId !== user.id`), `EXP-05`
- **Code Evidence**: `LocationDetailScreen.tsx` and `LocationBookingScreen.tsx` do not compare `location?.owner?.id === user?.id` to prevent/warn owners before `POST /booking`.
- **Required Action**: Disable/warn on self-booking in UI and surface backend `403` messages cleanly.

### 23. MOB-23: Map Screen Missing Type/Price Filters & GPS Permission-Denied Feedback Banner
- **Status**: `[PARTIAL]`
- **Spec Ref**: `UC-03.1`, Constitution IV
- **Code Evidence**: `MapScreen.tsx` only filters by coordinates + `radiusKm`; `useLocationMap.ts:175-179` silently falls back to `DEFAULT_MAP_CENTER` when location permission is denied without notifying the user or linking to settings.
- **Required Action**: Add location type/price filters to `MapScreen` and show a non-blocking permission-denied banner with Settings shortcut.

### 24. MOB-24: Native FCM/Permission Config Missing in `app.json` & Code Hygiene Issues
- **Status**: `[PARTIAL]`
- **Spec Ref**: `UC-02.4`, Constitution IV & V
- **Code Evidence**:
  - `app.json:24-27` configures `expo-secure-store` and `expo-notifications` without iOS remote-notification capability, or `expo-location`/`expo-image-picker` permission strings.
  - `index.ts:6` calls `LogBox.ignoreAllLogs()`; `src/shared/api/axiosClient.ts:4` hardcodes `BASE_URL = "https://datn-be-0shk.onrender.com"` instead of `process.env.EXPO_PUBLIC_API_URL`; `src/modules/location/types.ts` duplicates/diverges from `src/shared/types/location.ts`.
- **Update `2026-12-23`**: `android.googleServicesFile` is set (branch `feat/android-push-build`).
- **Required Action**: Add the remaining native permission config in `app.json` (with approval), read API URL from env, remove `ignoreAllLogs()`, and consolidate duplicated location types.

---

## Update `2026-12-23`: Customer API Sync (`007-customer-api-sync`)

The app now covers the customer APIs added by backend specs 011–015: banks, refund account, no-show answers, public questions, host contact, and the new alert types.

Open gaps:

- Alerts about an answered question or a review reply cannot open the place: the server does not send its id.
- Push notifications on a phone still need the native Firebase setup in `app.json` (`MOB-24`).
