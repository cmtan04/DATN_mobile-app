# Mobile API, Storage & Navigation Contracts: `UC-01` (`mobile-app`)

**Feature**: `001-uc01-account-management` | **Date**: `2026-12-17`

---

## 1. Backend HTTP Endpoint Mapping (`axiosClient`)

| Use Case | Action | Method & Path | Request Payload | Response & Client Side-Effects | Error Contract |
|---|---|---|---|---|---|
| `UC-01.1` | Sign In | `POST /auth/sign-in` -> `GET /users/me` | `{ email, password, rememberMe, audience: "client" }` | `200 { message, accessToken, refreshToken }` -> persist temporarily -> `try { GET /users/me } catch -> clearAllSessionData()` -> verify `isClientPortalUser(user)` (`1 \| 2`) -> commit `authStore.setAuth(...)`. | Reject `ADMIN (0)` immediately (`clearAllSessionData()` + localized Admin restriction error), and clean up temporary tokens if `GET /users/me` fails. Surface exact backend failure via `extractApiErrorMessage`; offer "Xác thực email ngay" button navigating to `OtpVerify { email, purpose: "REG", autoSend: true }` when email is unverified. |
| `UC-01.1` | Refresh Token | `POST /auth/refresh-token` | `{ refreshToken }` | `200 { message, accessToken, refreshToken? }` | Skip interceptor on URLs containing `"/auth/"` OR `"/otp/"`. On failure run `clearAllSessionData()`, `logoutCleanupHandler()` (`queryClient.clear()`), and `sessionExpiredHandler`. |
| `UC-01.2` | Logout | `POST /auth/logout` | Header `Authorization: Bearer <accessToken>`, Body `{ refreshToken? }` | `200 { message }` | Execute `clearAllSessionData()` (`accessToken`, `refreshToken`, `fcmPushToken`, `ticket_cache_index`, `ticket_cache_*`) + `logoutCleanupHandler()` (`queryClient.clear()`) + reset `authStore` inside `try/finally` even if network or server returns `401` or `refreshToken` is null. |
| `UC-01.3` | Change Password | `POST /users/me/change-password` | `{ currentPassword, newPassword, confirmPassword }` | `200 { message }` | Validate `PASSWORD_REGEX` (`6..255`) + `confirmPassword` match; surface backend error via `extractApiErrorMessage`; clear inputs on success. |
| `UC-01.4` | Get / Update Profile | `GET /users/me`, `PATCH /users/me` | `{ fullName?, phoneNumber?, avatarUrl? }` | `200 User` | `email` strictly `editable={false}`; omit `bio`; omit unchanged fields and empty `avatarUrl` (require `isValidHttpUrl` if edited); skip `PATCH` when trimmed `(fullName, phoneNumber, avatarUrl)` unchanged; update `authStore.user` & invalidate `userKeys.me()`. |
| `UC-01.4`, `UC-01.7` (Path A) | Signed Image Upload | `POST /upload/signature` -> `fetch(uploadUrl, multipart)` | `{ resourceType: "image", purpose: "general" }` | `201/200 signature` -> `{ secure_url }` | Pre-check `JPEG/PNG/WEBP` & `<= 5 MB` (`fileSize` if present) BEFORE `POST /upload/signature`; handle permission denial gracefully. |
| `UC-01.5`, `UC-01.6`, `UC-01.7` | Send OTP | `POST /otp/send` | `{ email, purpose: "REG" \| "RESET" \| "OWN" }` | `200 { success, message }` | Start 60s resend countdown; display extracted error (`404`, `409`). |
| `UC-01.5`, `UC-01.7` | Verify OTP (`RESET` / `OWN`) | `POST /otp/verify` | `{ email, otp, purpose: "RESET" \| "OWN" }` | `200 { success, message, resetToken }` | Require non-empty `resetToken` (**zero placeholder fallback**); clear token when email changes. |
| `UC-01.5` | Reset Password | `POST /auth/reset-password` | `{ resetToken, password }` | `200 { message }` | Enforce `PASSWORD_REGEX` + confirm match; alert -> navigate `SignIn` (`{ email }`). |
| `UC-01.6` | Customer Sign-Up | `POST /auth/sign-up` | `{ fullName, email, phoneNumber, password }` | `201 { message }` | **Never store tokens on sign-up**; navigate `OtpVerify` (`{ email, purpose: "REG" }`). |
| `UC-01.6` | Verify Email (`REG`) | `POST /auth/verify-email` | `{ email, otp }` | `200 { success, message }` | Alert activation success -> navigate `SignIn` (`{ email }`). |
| `UC-01.7` (Path A) | Customer Owner Upgrade | `POST /users/me/owner-request` | `{ businessName, businessAddress, identityDocUrl?, description?, verificationToken }` | `201 User` (`ownerRequestStatus: 1`) | Require `userRole === 2` and `status` in `[0, 3]`, require `OWN` `verificationToken`, allow image picker upload OR URL `identityDocUrl`; update `authStore.user` & `userKeys.me()` cache. |
| `UC-01.7` (Path B) | Guest Direct Owner Sign-Up | `POST /auth/owner-register` | `{ fullName, email, phoneNumber, password, businessName, businessAddress, identityDocUrl?, description?, verificationToken }` | `201 { message, applicationId, ownerRequestStatus }` | Guest access via `AuthNavigator`; URL-only `identityDocUrl` (**no `/upload/signature`**); clear `verificationToken` & resend state on email edit; render `#applicationId` Pending confirmation + Sign-In button. |

---

## 2. Mobile Navigation Contract (`src/app/navigation/types.ts`)

```ts
export type AuthStackParamList = {
  SignIn: { email?: string } | undefined;
  SignUp: undefined;
  ForgotPassword: { email?: string } | undefined;
  OtpVerify: { email: string; purpose: "REG" | "RESET"; autoSend?: boolean };
  ResetPassword: { resetToken: string; email: string };
  OwnerRegister: undefined;
};
```
- `ProfileScreen` (authenticated Customer `userRole === 2`): displays `"Đăng ký trở thành Chủ nhà"` -> `OwnerRequest` (`RootStack`). Hides/suppresses upgrade CTA when `userRole === USER_ROLE.OWNER (1)`.
- `ProfileScreen` (guest): displays `"Đăng nhập / Đăng ký"` (`Auth -> SignIn`) and `"Đăng ký trở thành Chủ nhà"` (`Auth -> OwnerRegister`).
- `SignInScreen` & `SignUpScreen`: include link `"Trở thành Chủ nhà? Đăng ký ngay"` -> `AuthNavigator.OwnerRegister`.

---

## 3. Secure Device Wipe Contract (`src/shared/services/secureStore.ts`)

`clearAllSessionData()` MUST delete ALL of the following cleanly (`Promise.allSettled` / `try-catch` per key so partial absence never throws):
1. `accessToken`
2. `refreshToken`
3. `fcmPushToken`
4. Every cached ticket key `ticket_cache_<bookingCode>` indexed by `ticket_cache_index`
5. `ticket_cache_index` itself
