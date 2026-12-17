# Use-Case-by-Use-Case Audit — Mobile App (`mobile-app`)

- **Repository**: `CODE/mobile-app`
- **Audit Date**: `2026-12-16`
- **Reference Specs**:
  - `Báo cáo/Tuần 4/Tuan_04_Phan_tich_yeu_cau_SRS.md` (§4, `UC-01.1`–`UC-10.4`)
  - `Báo cáo/Tuần 5/Tuan_05_Thiet_ke_he_thong.md` (§2.1, §3.3, §3.4, §5.2, §6.2)
- **Gap Index**: `CODE/mobile-app/docs/gap-analysis.md`

## Summary Counts

| Status | Count | Use Cases |
| :--- | :---: | :--- |
| **`PASS`** | **4** | `UC-01.3`, `UC-01.4`, `UC-01.5`, `UC-03.5` |
| **`PARTIAL`** | **13** | `UC-01.1`, `UC-01.2`, `UC-01.7`, `UC-02.1`, `UC-02.2`, `UC-02.4`, `UC-03.1`, `UC-03.2`, `UC-04.1`, `UC-04.2`, `UC-04.3`, `UC-04.4`, `UC-04.5` |
| **`MISMATCH`** | **2** | `UC-03.4`, `UC-05.1` |
| **`MISSING`** | **5** | `UC-01.6`, `UC-03.3`, `UC-06.1`, `UC-06.2`, `UC-06.3` |
| **`N/A`** | **22** | `UC-02.3`, `UC-05.2`, `UC-05.3`, `UC-06.4`, `UC-07.1`–`UC-07.7`, `UC-08.1`–`UC-08.3`, `UC-09.1`–`UC-09.4`, `UC-10.1`–`UC-10.4` |
| **Total** | **46** | `UC-01.1` – `UC-10.4` (24 Mobile-applicable) |

---

## UC-01: Quản lý tài khoản cá nhân

### `UC-01.1`: Đăng nhập
- **Status**: `[PARTIAL]`
- **Main Flow**:
  - **Works**: `SignInScreen` + `authService.login` (`POST /auth/sign-in`), `expo-secure-store` persistence, `axiosClient` 401 refresh queue (`POST /auth/refresh-token`).
  - **Fails**: Omits `aud: "client"`; does not block `Admin` (`userRole === 0`, and `ProfileScreen:21` renders `"Quản trị viên"`).
- **Alt/Exception Flows**: `2a`: **PASS**; `3a`: **PARTIAL** (Admin not blocked; unverified email has no OTP redirect); `5a`: **PASS** (clears `useAuthStore`, though no auto-redirect to `SignIn`).
- **Gap Ref**: `MOB-02`

### `UC-01.2`: Đăng xuất
- **Status**: `[PARTIAL]`
- **Main Flow**:
  - **Works**: `ProfileScreen` confirms logout and calls `useAuthStore.logout()` (`POST /auth/logout` + `clearTokens()`).
  - **Fails**: `clearTokens()` leaves `fcmPushToken` & `ticket_cache_*` in `SecureStore`, doesn't deregister device token, and never calls `queryClient.clear()`.
- **Alt/Exception Flows**: `3a`, `4a`: **PASS**.
- **Gap Ref**: `MOB-19`, `NEW`

### `UC-01.3`: Đổi mật khẩu
- **Status**: `[PASS]`
- **Main Flow**: `ChangePasswordScreen` validates length `>= 6` + confirmation match and calls `POST /users/me/change-password`.
- **Alt/Exception Flows**: `3a`, `4a`: **PASS**.
- **Gap Ref**: `NONE`

### `UC-01.4`: Cập nhật hồ sơ cá nhân
- **Status**: `[PASS]`
- **Main Flow**: `EditProfileScreen` updates `fullName`, `phoneNumber`, and Cloudinary avatar (`expo-image-picker` + `POST /upload/signature` + `PATCH /users/me`), syncing `useAuthStore`.
- **Alt/Exception Flows**: `3a`: **PARTIAL/PASS** (no client phone regex; relies on backend error); `3b`: **PASS**.
- **Gap Ref**: `NONE` (`NEW` minor: phone regex)

### `UC-01.5`: Quên mật khẩu
- **Status**: `[PASS]`
- **Main Flow**: `ForgotPasswordScreen` (`POST /otp/send`) -> `OtpVerifyScreen` (`POST /otp/verify`) -> `ResetPasswordScreen` (`POST /auth/reset-password`).
- **Alt/Exception Flows**: `2a`, `3a`: **PASS** *(minor defect at `OtpVerifyScreen.tsx:76`: `"token-placeholder"` fallback)*.
- **Gap Ref**: `NONE`

### `UC-01.6`: Đăng ký tài khoản
- **Status**: `[MISSING]`
- **Main Flow**: `SignUpScreen` calls `POST /auth/sign-up` and goes back / sets auth directly without Email OTP verification (`OtpVerifyScreen` only supports reset flow).
- **Alt/Exception Flows**: `2a`: **PASS**; `4a` (OTP error): **MISSING**.
- **Gap Ref**: `MOB-01`

### `UC-01.7`: Đăng ký làm Chủ cơ sở (Gửi hồ sơ chờ duyệt)
- **Status**: `[PARTIAL]`
- **Main Flow**: `OwnerRequestScreen` sends an empty `POST /users/me/owner-request` without business fields (`businessName`, `businessAddress`, `identityDocUrl`, `description`), does not sync `authStore.user`, and `ProfileScreen` still shows entry to existing Owners.
- **Alt/Exception Flows**: `1a`, `3a`: **FAIL**.
- **Gap Ref**: `MOB-11`

---

## UC-02: Quản lý thông báo

### `UC-02.1`: Xem danh sách thông báo cá nhân
- **Status**: `[PARTIAL]`
- **Main Flow**:
  - **Works**: `NotificationsScreen` (`GET /notifications/me`) renders list, pull-to-refresh, unread indicators.
  - **Fails**: `HomeScreen:95-106` shows hardcoded red dot regardless of unread count and lacks guest guard; tapping item in `NotificationsScreen` doesn't navigate.
- **Alt/Exception Flows**: `2a` (empty): **PASS**.
- **Gap Ref**: `MOB-18`, `MOB-12`

### `UC-02.2`: Đánh dấu thông báo đã đọc
- **Status**: `[PARTIAL]`
- **Main Flow**: `NotificationsScreen` (`PATCH /notifications/:id/read`) updates read state, **but** Home bell badge stays hardcoded.
- **Alt/Exception Flows**: `2a` (missing/not owned): **FAIL / SILENT** (no `onError` feedback).
- **Gap Ref**: `MOB-18`, `NEW`

### `UC-02.3`: Nhận thông báo thời gian thực (SSE Web Stream)
- **Status**: `[N/A]` (Desktop Web & Web CMS only)

### `UC-02.4`: Đăng ký thiết bị nhận thông báo (FCM Device Token)
- **Status**: `[PARTIAL]`
- **Main Flow**:
  - **Works**: `usePushNotifications` registers `expo-notifications` token (`POST /notifications/device-token`) and invalidates queries on receipt.
  - **Fails**: Missing `getLastNotificationResponseAsync()` for cold start; routes any `bookingCode` blindly to `BookingTicket`; `app.json` lacks `googleServicesFile` / iOS capability; logout doesn't deregister.
- **Alt/Exception Flows**: `1a` (denied permission): **PASS**.
- **Gap Ref**: `MOB-12`, `MOB-19`, `MOB-24`

---

## UC-03: Tìm kiếm và lưu địa điểm yêu thích

### `UC-03.1`: Tìm kiếm và lọc địa điểm (Từ khóa, bản đồ, giá, loại hình)
- **Status**: `[PARTIAL]`
- **Main Flow**:
  - **Works**: `LocationListScreen` + `LocationFilterModal` + `MapScreen` (`LeafletMapView`, `radiusKm`, GPS, autocomplete).
  - **Fails**: `LocationFilterModal` drops `selectedRating`, lacks `guestCount`/dates/`radiusKm`/amenities filters, doesn't sync `initialFilters`; `MapScreen` lacks type/price filters and silently falls back on denied GPS.
- **Alt/Exception Flows**: `2a` (no results): **PASS**.
- **Gap Ref**: `MOB-13`, `MOB-23`

### `UC-03.2`: Xem chi tiết địa điểm
- **Status**: `[PARTIAL]`
- **Main Flow**:
  - **Works**: `LocationDetailScreen` fetches detail + related locations, renders gallery, amenities, map preview.
  - **Fails**: Missing hourly/nightly/package pricing, availability checker, reviews, video playback (`ImageSwiper`), anti-self-booking guard; hardcodes `"5.0"`, `24` reviews, `"Nguyễn Văn Chủ"`, `"Superhost"`.
- **Alt/Exception Flows**: `2a` (missing/inactive/locked): **PASS**.
- **Gap Ref**: `MOB-03`, `MOB-08`, `MOB-20`, `MOB-21`, `MOB-22`

### `UC-03.3`: Kiểm tra lịch phòng trống (Theo giờ / Theo đêm)
- **Status**: `[MISSING]`
- **Main Flow**: `LocationDetailScreen` lacks availability checker widget (`GET /booking/available-rooms`); `LocationBookingScreen` checks `NIGHTLY` only (no `HOURLY`).
- **Alt/Exception Flows**: `2a`: **PARTIAL** (nightly only); `3a`: **PASS** (in `LocationBookingScreen` only).
- **Gap Ref**: `MOB-03`, `MOB-04`

### `UC-03.4`: Lưu / bỏ lưu địa điểm yêu thích
- **Status**: `[MISMATCH]`
- **Main Flow**: Authenticated toggle works via `POST /locations/:id/toggle-favourite`.
- **Alt/Exception Flows**: `1a` (guest -> redirect to SignIn): **FAIL** (fires API call unauthenticated and fails silently); `2a` (404): **FAIL / SILENT**.
- **Gap Ref**: `MOB-14`, `NEW`

### `UC-03.5`: Xem danh sách địa điểm yêu thích
- **Status**: `[PASS]`
- **Main Flow**: `WishlistScreen` handles guest prompt, infinite list (`isFavourite=true`), and unfavorite *(minor note: add `enabled: isAuthenticated` to query)*.
- **Alt/Exception Flows**: `2a` (empty + `"Khám phá ngay"` CTA): **PASS**.
- **Gap Ref**: `NONE`

---

## UC-04: Đặt phòng

### `UC-04.1`: Tạo đơn đặt phòng
- **Status**: `[PARTIAL]`
- **Main Flow**: `LocationBookingScreen` creates `NIGHTLY` booking + checkout, **but** lacks `HOURLY` & `PKG` (`pricingId`) modes, drops `note` from `POST /booking`, lacks anti-self-booking guard, and hold countdown is 15m instead of 10m.
- **Alt/Exception Flows**: `2a`: **PARTIAL**; `3a`: **PASS**; `4a` (10m expiry): **MISMATCH** (`15 * 60`).
- **Gap Ref**: `MOB-04`, `MOB-05`, `MOB-22`

### `UC-04.2`: Thanh toán cọc trực tuyến (Quét VietQR PayOS)
- **Status**: `[PARTIAL]`
- **Main Flow**: `PaymentQRCodeScreen` renders VietQR + `react-native-sse`, **but** shows 100% total instead of 15% deposit breakdown, passes `orderCode` as `paymentId`, ignores `FAILED`/`EXPIRED`/`CANCELLED` SSE events & lacks fallback polling, uses 15m timer, and doesn't prefetch QR ticket on confirmation.
- **Alt/Exception Flows**: `1a`: **PARTIAL** (`MyBookingsScreen:108` swallows checkout error).
- **Gap Ref**: `MOB-05`, `MOB-15`, `MOB-16`, `NEW`

### `UC-04.3`: Hủy đặt phòng
- **Status**: `[PARTIAL]`
- **Main Flow**: Cancel works for `CONFIRMED` in `MyBookingsScreen` and during checkout, **but** unpaid `CREATED`/`PENDING_PAYMENT` bookings have no cancel button in `MyBookingsScreen`.
- **Alt/Exception Flows**: `3a`: **PASS**.
- **Gap Ref**: `MOB-06`

### `UC-04.4`: Tạo yêu cầu hoàn tiền (Theo chính sách hủy)
- **Status**: `[PARTIAL]`
- **Main Flow**: Cancel modal collects bank fields, **but** lacks `100%`/`50%`/`0%` refund tier preview (`SupportScreen` states wrong `"80%"`) and sends empty bank fields as `undefined` without validation.
- **Alt/Exception Flows**: `2a` (required bank fields): **FAIL**; `3a` (`< 24h` `0%`): **PARTIAL**.
- **Gap Ref**: `MOB-06`

### `UC-04.5`: Xem lịch sử đặt phòng
- **Status**: `[PARTIAL]`
- **Main Flow**: `MyBookingsScreen` (`GET /booking/me`) supports search, tabs, continue payment, QR ticket, **but** omits `CHECKED_IN` & refund status, limits `"Xem chi tiết"` to `CONFIRMED`, lacks `"Viết đánh giá"` for `COMPLETED`, and hardcodes `page: 1, limit: 20` without pagination.
- **Alt/Exception Flows**: `3a` (empty): **PARTIAL** (missing search CTA).
- **Gap Ref**: `MOB-06`, `MOB-09`, `NEW`

---

## UC-05: Xác thực nhận và trả phòng (Check-in / Check-out)

### `UC-05.1`: Xem / xuất trình vé điện tử QR
- **Status**: `[MISMATCH]`
- **Main Flow**: `BookingTicketScreen` never calls `GET /booking/:bookingCode/ticket`, builds an unsigned client JSON payload (`buildTicketQrPayload`), hardcodes `"14:00"`/`"12:00"` times, and only caches when opened (`MOB-16`).
- **Alt/Exception Flows**: `1a` (unpaid/cancelled): **MISMATCH** (still renders QR code when status `!== CONFIRMED`).
- **Gap Ref**: `MOB-07`, `MOB-16`, `NEW`

### `UC-05.2` & `UC-05.3`: Quét QR Check-in / Xác nhận Check-out
- **Status**: `[N/A]` (Scoped to Web CMS `aud = "cms"` per Tuần 5 §2.1, §3.3, §5.2, §6.2)

---

## UC-06: Đánh giá và phản hồi

### `UC-06.1`: Viết đánh giá & chấm điểm sao
- **Status**: `[MISSING]`
- **Main Flow**: No `"Viết đánh giá"` action, 1–5 star form, or `POST /location-reviews` call exists.
- **Alt/Exception Flows**: `2a`, `3a` — **MISSING**.
- **Gap Ref**: `MOB-09`

### `UC-06.2`: Xem danh sách đánh giá
- **Status**: `[MISSING]`
- **Main Flow**: No `GET /location-reviews/location/:locationId` call or reviews/owner-reply UI on `LocationDetailScreen`.
- **Alt/Exception Flows**: `3a` — **MISSING**.
- **Gap Ref**: `MOB-08`

### `UC-06.3`: Báo cáo đánh giá vi phạm
- **Status**: `[MISSING]`
- **Main Flow**: No report action or `POST /location-reviews/:id/report` call exists.
- **Alt/Exception Flows**: `1a`, `3a` — **MISSING**.
- **Gap Ref**: `MOB-10`

### `UC-06.4`: Phản hồi đánh giá
- **Status**: `[N/A]` (Web CMS Owner only)

---

## UC-07 .. UC-10 (Web CMS Only)

- `UC-07.1`–`UC-07.7`, `UC-08.1`–`UC-08.3`, `UC-09.1`–`UC-09.4`, `UC-10.1`–`UC-10.4`: `[N/A]`
