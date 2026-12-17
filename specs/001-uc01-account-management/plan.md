# Implementation Plan: Quản Lý Tài Khoản Ứng Dụng Di Động (UC-01)

**Branch**: `001-uc01-account-management` | **Date**: `2026-12-17` | **Spec**: [spec.md](file:///d:/DATN/CODE/mobile-app/specs/001-uc01-account-management/spec.md)

**Input**: Feature specification from `/specs/001-uc01-account-management/spec.md`, aligned with backend contract [uc01-auth-user-otp.md](file:///d:/DATN/CODE/be-datn/specs/001-uc01-account-management/contracts/uc01-auth-user-otp.md) (`Q-01`–`Q-03`).

## Summary

Complete all 7 user stories of `UC-01` (`UC-01.1`–`UC-01.7`) on `mobile-app` (StayHub React Native / Expo app):
- **`UC-01.1` (Mobile Sign-In, Client Scope & Refresh)**: Inject `audience: "client"` in `authService.login`; fetch `GET /users/me` inside `useLoginMutation` to resolve user profile & block `ADMIN` (`userRole === 0`) BEFORE committing `authStore.setAuth`; block `ADMIN` on `authStore.initializeAuth()`; skip `/auth/` and `/otp/` in `axiosClient` 401 refresh; normalize API errors via shared `extractApiErrorMessage`.
- **`UC-01.2` (Resilient Sign-Out & Complete Device Cache Wipe)**: Call `POST /auth/logout` (attaching `{ refreshToken }` when present), then inside `try/finally` execute `secureStorage.clearAllSessionData()` (`accessToken`, `refreshToken`, `fcmPushToken`, `ticket_cache_index` + all `ticket_cache_*` entries) and `logoutCleanupHandler()` (`queryClient.clear()`, registered in `AppProviders.tsx`); wire the same wipe into `sessionExpiredHandler`.
- **`UC-01.3` (Change Password)**: Enforce `PASSWORD_REGEX` (`6..255` chars, letter + digit), send `{ currentPassword, newPassword, confirmPassword }`, extract backend errors cleanly, and clear password inputs on success.
- **`UC-01.4` (Profile & Avatar Upload)**: Keep `email` read-only (`editable={false}`), omit `bio` (`Q-03`) and `"Quản trị viên"` role label, enforce `PHONE_REGEX` (`<= 50`), skip redundant `PATCH` calls on unchanged values, and extract shared `validateAndUploadImage` checking `image/jpeg|png|webp` and `<= 5 MB` BEFORE calling `POST /upload/signature`.
- **`UC-01.5` (Forgot Password)**: Pass explicit `purpose: "RESET"` to `POST /otp/send` and `POST /otp/verify`; remove `"token-placeholder"` defect (reject navigation when `resetToken` missing); enforce `PASSWORD_REGEX` on `ResetPasswordScreen`.
- **`UC-01.6` (Sign-Up + `REG` Email OTP)**: Remove `setAuth` from `useRegisterMutation`; route `SignUpScreen` (enforcing `PHONE_REGEX` & `PASSWORD_REGEX`) -> `OtpVerifyScreen` (`{ email, purpose: "REG" }`) calling `POST /auth/verify-email` + 60s resend `POST /otp/send { purpose: "REG" }` -> navigate to `SignIn` pre-filling `email`.
- **`UC-01.7` (Dual-Path Owner Registration)**:
  - **Path A (`OwnerRequestScreen`)**: Hide Owner upgrade link on `ProfileScreen` for existing `Owner` (`userRole === 1`); display status (`Chưa đăng ký`, `Đang chờ duyệt`, `Đã phê duyệt`, `Bị từ chối`), collect `businessName`, `businessAddress`, optional `identityDocUrl` (`ImagePicker` upload `<= 5 MB` OR HTTP(S) URL), optional `description`, and mandatory `OWN` Email OTP verification (`verificationToken`); submit `POST /users/me/owner-request` and sync updated `User` into `authStore` & query cache.
  - **Path B (`OwnerRegisterScreen`)**: New public guest screen in `AuthNavigator` linked from `SignInScreen`, `SignUpScreen`, and guest `ProfileScreen`; collects account + business fields + optional URL-only `identityDocUrl` (no `/upload/signature`) + `OWN` OTP (clearing verification token & resend cooldown when email edits) -> `POST /auth/owner-register` -> pending confirmation card with `#applicationId` & Sign-In CTA.

## Technical Context

**Language/Version**: TypeScript `~6.0.3`, React `19.2.3`, React Native `0.86.3`, Expo `~57.0.28`  
**Primary Dependencies**: `@react-navigation/native` `^7.5.1`, `@react-navigation/native-stack` `^7.21.0`, `@react-navigation/bottom-tabs` `^7.21.0`, `@tanstack/react-query` `^5.104.2`, Zustand `^5.0.15`, Axios `^1.20.0`, `expo-secure-store`, `expo-image-picker`, `@expo/vector-icons`  
**Storage**: `expo-secure-store` (`accessToken`, `refreshToken`, `fcmPushToken`, `ticket_cache_*`) + Cloudinary signed upload (`/upload/signature`)  
**Testing**: Jest + `jest-expo` + `@testing-library/react-native` + `@types/jest` (unit tests under `src/**/*.test.{ts,tsx}` & multi-screen React Navigation integration E2E under `e2e/uc01-account.e2e.test.tsx`)  
**Target Platform**: iOS / Android via Expo React Native  
**Project Type**: Modular Expo Mobile Application (`mobile-app`)  
**Performance Goals**: Instant client-side validation blocking invalid submissions before HTTP calls; single-flight 401 refresh; zero unhandled rejections  
**Constraints**: Protected `tsconfig.json` and `app.json` MUST remain untouched (`package.json` Jest/RNTL install pre-approved); all `*.test.*` files MUST explicitly import `@jest/globals` so `npm run typecheck` (`tsc --noEmit`) passes `0` errors; `src/shared/*` MUST NOT import `src/app/*` or `src/modules/*`  
**Scale/Scope**: UC-01 account lifecycle across auth, user, shared, and app navigation (`7` stories, `10` screens: `6` auth + `4` user, unit + E2E test suites)

## Constitution Check

*GATE: Checked pre-design and re-checked post-design against `d:\DATN\CODE\mobile-app\.specify\memory\constitution.md`.*

- **Principle I (Feature-Modular Mobile Architecture)**: **PASS**. Auth screens/services remain under `src/modules/auth/`, user screens/services remain under `src/modules/user/`, navigation sits in `src/app/navigation/`, and shared storage/validation/error/upload helpers live cleanly in `src/shared/` without upward imports into `src/app/` or `src/modules/`.
- **Principle II (Client-Only Auth Scope & Secure Token Storage)**: **PASS**. `audience: "client"` enforced on login; `Admin` (`userRole === 0`) rejected at both login and `initializeAuth`; all tokens stored in `expo-secure-store` and purged completely on logout/expiration.
- **Principle III (Offline-Resilient QR Ticket & Real-Time Sync)**: **PASS**. `ticket_cache_*` entries continue working offline during authenticated sessions and are purged cleanly via `clearAllSessionData()` upon logout/expiration so one account's cached QR tickets never leak to another user.
- **Principle IV (Mobile UX, Native Permissions & Type Safety)**: **PASS**. Graceful alerts on denied `ImagePicker` permissions, ergonomy across `ScrollView` + `KeyboardAvoidingView`, Zustand + TanStack Query v5 separation, `npm run typecheck` (`tsc --noEmit`) verified with `0` errors.
- **Principle V (Pragmatic Verification & Simplicity)**: **PASS**. Shared validation/error/upload helpers eliminate duplication; `bio` omitted (`Q-03`); Jest + RNTL unit & navigation E2E suites plus `tsc --noEmit` verify every UC-01 flow.
- **Development Workflow & Protected Files**: **PASS**. `tsconfig.json` and `app.json` remain untouched; `package.json` Jest/RNTL addition explicitly pre-approved by user; branch `001-uc01-account-management` isolated from unfinished booking/payment WIP (`fd43bf3`).

## Project Structure

### Documentation (this feature)

```text
specs/001-uc01-account-management/
├── spec.md                         # Feature specification (US1-US7, Clarifications, FRs, SCs)
├── plan.md                         # This file
├── research.md                     # Mobile gap audit & Jest/Expo 57 architecture decisions
├── data-model.md                   # Exact DTOs, enums & field validation rules
├── quickstart.md                   # Verification commands
├── contracts/
│   └── mobile-uc01-api-nav.md      # API, navigation params & SecureStore wipe contracts
├── checklists/
│   ├── requirements.md             # Spec quality checklist (16/16)
│   └── security-ux.md              # Security & UX requirements quality checklist
└── tasks.md                        # Executable TDD-ordered task breakdown
```

### Source Code (`d:\DATN\CODE\mobile-app`)

```text
package.json                        # (Pre-approved) Add jest, jest-expo, @testing-library/react-native, @types/jest, react-test-renderer + "test", "test:e2e"
jest.config.js                      # Standalone Jest Expo config (ignore e2e/ for unit test script via CLI/projects cleanly)

src/
├── test/
│   └── setup.ts                    # Shared mocks for expo-secure-store, expo-image-picker, expo-device, @expo/vector-icons
├── app/
│   ├── navigation/
│   │   ├── types.ts                # AuthStackParamList: SignIn (+email?), OtpVerify (+purpose, +autoSend?), OwnerRegister
│   │   └── AuthNavigator.tsx       # Register OwnerRegister screen
│   └── providers/
│       └── AppProviders.tsx        # Register queryClient.clear() via setLogoutCleanupHandler
├── modules/
│   ├── auth/
│   │   ├── index.ts                # Export OwnerRegisterScreen
│   │   ├── services/
│   │   │   └── authService.ts      # Inject audience="client", verifyEmail, ownerRegister
│   │   ├── hooks/
│   │   │   └── useAuthMutations.ts # useLoginMutation (+getMe & Admin guard), useRegisterMutation (no setAuth), useVerifyEmailMutation, useOwnerRegisterMutation
│   │   └── screens/
│   │       ├── SignInScreen.tsx         # Admin/unverified feedback, link to OwnerRegister, email/password input guards, prefilled email param
│   │       ├── SignUpScreen.tsx         # PASSWORD_REGEX, PHONE_REGEX, confirm match -> OtpVerify { email, purpose: "REG" } + link to OwnerRegister
│   │       ├── ForgotPasswordScreen.tsx # Explicit purpose="RESET" -> OtpVerify { email, purpose: "RESET" }
│   │       ├── OtpVerifyScreen.tsx      # Support purpose="REG" (/auth/verify-email) & "RESET" (/otp/verify + real resetToken check, no placeholder)
│   │       ├── ResetPasswordScreen.tsx  # PASSWORD_REGEX + confirm match -> Alert -> SignIn { email }
│   │       └── OwnerRegisterScreen.tsx  # New UC-01.7 Path B public visitor Owner Sign-Up (URL-only doc + OWN OTP + Pending result)
│   └── user/
│       ├── services/
│       │   └── userService.ts      # submitOwnerRequest(payload), delegate image upload to mediaUpload.ts
│       ├── hooks/
│       │   └── useUserQueries.ts   # useOwnerRequest(payload) updating authStore + userKeys.me()
│       └── screens/
│           ├── ProfileScreen.tsx        # Role labels without Admin, hide Owner upgrade CTA from Owners, guest OwnerRegister CTA
│           ├── EditProfileScreen.tsx    # Read-only email, no bio, PHONE_REGEX, dirty no-op check, upload pre-validation & graceful permission handling
│           ├── ChangePasswordScreen.tsx # PASSWORD_REGEX, confirmPassword payload, extractApiErrorMessage, clear fields on success
│           └── OwnerRequestScreen.tsx   # UC-01.7 Path A Customer upgrade (status card, business fields, image upload OR URL, OWN OTP)
└── shared/
    ├── types/
    │   └── auth.ts                 # USER_ROLE, OWNER_REQUEST_STATUS, OtpPurpose, VerifyEmailRequest, OwnerRequestPayload, OwnerRegisterRequest/Response, ChangePasswordPayload (+confirmPassword)
    ├── utils/
    │   ├── authValidation.ts       # Shared PASSWORD_REGEX, PHONE_REGEX, OTP_REGEX, URL check, isClientPortalUser, IMAGE allowlist/size helpers
    │   └── apiError.ts             # Shared extractApiErrorMessage helper
    ├── services/
    │   ├── secureStore.ts          # clearAllSessionData() wiping accessToken, refreshToken, fcmPushToken, ticket_cache_index, ticket_cache_*
    │   └── mediaUpload.ts          # Authenticated signed image upload pre-checking JPEG/PNG/WEBP & <= 5 MB BEFORE /upload/signature
    ├── api/
    │   └── axiosClient.ts          # Skip refresh on both "/auth/" & "/otp/"; invoke full session cleanup on failure
    └── stores/
        └── authStore.ts            # setLogoutCleanupHandler, Admin rejection in setAuth & initializeAuth, resilient logout

e2e/
└── uc01-account.e2e.test.tsx       # Multi-screen React Navigation integration E2E covering UC-01.1..UC-01.7

docs/
├── usecase-audit.md                # Sync UC-01.1..UC-01.7 status -> PASS & recalculate totals
└── task.md                         # Sync UC-01 completion checklist & verification log
```

**Structure Decision**: Retain `mobile-app` feature-modular React Native architecture (`app` / `modules/{auth,user}` / `shared`), isolating shared utilities cleanly below `app`/`modules` and leaving `tsconfig.json` and `app.json` untouched.

## Complexity Tracking

No Constitution violations require exceptions.
