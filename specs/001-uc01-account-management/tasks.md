---

description: "Executable task list for UC-01 Account Management (mobile-app)"
---

# Tasks: Quản Lý Tài Khoản Ứng Dụng Di Động (UC-01) (`mobile-app`)

**Input**: Design documents from `specs/001-uc01-account-management/`
**Prerequisites**: [plan.md](file:///d:/DATN/CODE/mobile-app/specs/001-uc01-account-management/plan.md), [spec.md](file:///d:/DATN/CODE/mobile-app/specs/001-uc01-account-management/spec.md), [research.md](file:///d:/DATN/CODE/mobile-app/specs/001-uc01-account-management/research.md), [data-model.md](file:///d:/DATN/CODE/mobile-app/specs/001-uc01-account-management/data-model.md), [mobile-uc01-api-nav.md](file:///d:/DATN/CODE/mobile-app/specs/001-uc01-account-management/contracts/mobile-uc01-api-nav.md)

**Tests**: Unit/screen tests (`Jest` + `jest-expo` + `@testing-library/react-native`) and multi-screen mobile E2E integration tests (`e2e/uc01-account.e2e.test.tsx`) are MANDATORY (write story tests first, observe failure, then implement minimal code to pass; explicitly import `@jest/globals` so `npm run typecheck` stays green without editing `tsconfig.json`).

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Maps task to User Story (`US1`–`US7`) from `spec.md`

---

## Phase 1: Setup (Jest & Expo Test Harness)

**Purpose**: Install Jest + `jest-expo` + `@testing-library/react-native` and configure standalone test setup without touching protected `tsconfig.json` or `app.json`.

- [X] T001 Install `jest`, `jest-expo`, `@testing-library/react-native`, `@types/jest`, and `react-test-renderer` devDependencies and add `"test": "jest --testPathIgnorePatterns=e2e/"` and `"test:e2e": "jest e2e/"` scripts in `package.json` (`SC-001`)
- [X] T002 [P] Create standalone Jest configuration in `jest.config.js` using `jest-expo` preset, `@/` path mapping (`<rootDir>/src/$1`), and `setupFilesAfterEnv: ["<rootDir>/src/test/setup.ts"]` (`SC-001`)
- [X] T003 [P] Create shared RN/Expo mock setup in `src/test/setup.ts` providing clean mocks for `expo-secure-store`, `expo-image-picker`, `expo-device`, and `@expo/vector-icons` (`SC-001`)

---

## Phase 2: Foundational (Validation, Error Extractor, SecureStore, Media Upload, Axios & Auth/User Services)

**Purpose**: Shared client-scope primitives, error extraction, media pre-checks, SecureStore purge, and backend contracts required before implementing any user story (`FR-001`–`FR-013`).

**⚠️ CRITICAL**: Complete Phase 2 before starting Phases 3–9. Keep `src/shared/*` strictly free of `src/app/*` and `src/modules/*` imports.

### Tests for Foundational Modules (TDD First)

- [X] T004 [P] Write unit tests for `PASSWORD_REGEX`, `PHONE_REGEX`, `OTP_REGEX`, `isValidHttpUrl`, `isClientPortalUser`, and `extractApiErrorMessage` (array messages, generic HTTP phrase replacement, timeout/network fallback) in `src/shared/utils/authValidation.test.ts` and `src/shared/utils/apiError.test.ts` (`FR-001`, `FR-002`, `FR-008`)
- [X] T005 [P] Write unit tests for `secureStorage.clearAllSessionData()` (`accessToken`, `refreshToken`, `fcmPushToken`, `ticket_cache_*`, `ticket_cache_index` deletion), `validateAndUploadImage` pre-signature `>5MB`/MIME checks & denied permission guard in `src/shared/services/secureStore.test.ts` and `src/shared/services/mediaUpload.test.ts` (`FR-004`, `FR-007`)
- [X] T006 [P] Write unit tests for `axiosClient` 401 single-flight refresh, `"/auth/"` + `"/otp/"` bypass, and full `clearAllSessionData()` + `sessionExpiredHandler` cleanup on refresh failure in `src/shared/api/axiosClient.test.ts` (`FR-003`, `FR-004`)

### Implementation for Foundational Modules

- [X] T007 [P] Create shared validation helpers (`PASSWORD_REGEX`, `PHONE_REGEX`, `OTP_REGEX`, `IMAGE_ALLOWED_MIME_TYPES`, `MAX_UPLOAD_IMAGE_BYTES`, `isValidHttpUrl`, `isClientPortalUser`, `ADMIN_PORTAL_BLOCKED_MESSAGE`) in `src/shared/utils/authValidation.ts` (`FR-001`, `FR-007`, `FR-008`, `FR-012`)
- [X] T008 [P] Create pure `extractApiErrorMessage(error, fallback)` helper (handling array messages, network/timeout errors, and ignoring generic HTTP phrases `"Request failed with status code ..."`, `"Network Error"`, `"Bad Request"`, `"Unauthorized"`, `"Forbidden"`, `"Conflict"`, `"Internal Server Error"`) in `src/shared/utils/apiError.ts` (`FR-002`)
- [X] T009 Update `USER_ROLE`, `OWNER_REQUEST_STATUS`, `OtpPurpose`, `User` (`User.id`, `User.email`, `User.userRole`, `User.ownerRequestStatus`, `User.status`, `User.profile` without `bio`), `VerifyEmailRequest` (`VerifyEmailRequest.email`, `VerifyEmailRequest.otp`), `AuthMessageResponse` (`AuthMessageResponse.success`, `AuthMessageResponse.message`, `AuthMessageResponse.resetToken`), `OwnerRequestPayload`, `OwnerRegisterRequest`, `OwnerRegisterResponse` (`OwnerRegisterResponse.message`, `OwnerRegisterResponse.applicationId`, `OwnerRegisterResponse.ownerRequestStatus`), and `ChangePasswordPayload` (`ChangePasswordPayload.confirmPassword`) per [data-model.md](file:///d:/DATN/CODE/mobile-app/specs/001-uc01-account-management/data-model.md) in `src/shared/types/auth.ts` (`FR-001`, `FR-005`, `FR-006`, `FR-010`, `FR-011`)
- [X] T010 Update `src/shared/services/secureStore.ts` to add `clearAllSessionData()` deleting `accessToken`, `refreshToken`, `fcmPushToken`, all keys indexed by `ticket_cache_index`, and `ticket_cache_index` cleanly (`FR-004`, `SC-003`)
- [X] T011 [P] Create shared authenticated image upload helper (`UploadSignatureRequest.resourceType`, `UploadSignatureRequest.purpose`, `UploadSignatureResponse.cloudName`, `UploadSignatureResponse.apiKey`, `UploadSignatureResponse.timestamp`, `UploadSignatureResponse.signature`, `UploadSignatureResponse.folder`, `UploadSignatureResponse.resourceType`, `UploadSignatureResponse.uploadUrl`, `UploadSignatureResponse.maxFileSize`, `UploadSignatureResponse.allowedMimeTypes`, `UploadAsset.mimeType`, `UploadAsset.size` pre-checked against `JPEG`/`PNG`/`WEBP` & `<= 5 MB` BEFORE `POST /upload/signature` per [data-model.md](file:///d:/DATN/CODE/mobile-app/specs/001-uc01-account-management/data-model.md)) in `src/shared/services/mediaUpload.ts` (`FR-007`, `FR-012`)
- [X] T012 Update `src/shared/api/axiosClient.ts` to skip 401 refresh retries on BOTH `"/auth/"` and `"/otp/"` URLs and invoke `secureStorage.clearAllSessionData()` + `sessionExpiredHandler` when refresh fails (`FR-003`, `FR-004`)
- [X] T013 Update `src/modules/auth/services/authService.ts` and `src/modules/user/services/userService.ts` to inject `audience: "client"` in `authService.login`, add `authService.verifyEmail` and `authService.ownerRegister`, update `userService.submitOwnerRequest(payload)` and delegate `userService.uploadAvatarToCloudinary` to `mediaUpload.ts` (`FR-001`, `FR-007`, `FR-010`, `FR-011`)

**Checkpoint**: Foundational test suites passing; shared validation, error handling, SecureStore wipe, media upload pre-checks, axios interceptor, and API services complete.

---

## Phase 3: User Story 1 - Mobile Client Sign-In, Admin Guard & Refresh (Priority: P1) 🎯 MVP

**Goal**: Authenticate `Customer`/`Owner` under `audience: "client"`, resolve `GET /users/me` inside `useLoginMutation`, reject `Admin` (`userRole === 0`) on BOTH sign-in and `initializeAuth`, clean temporary tokens if `GET /users/me` fails, expose exact backend error reasons, and verify axios bypass on `/auth/` & `/otp/` (`UC-01.1`, `FR-001`, `FR-002`, `FR-003`, `SC-002`).

**Independent Test**: Run `npx jest src/shared/api/axiosClient.test.ts src/modules/auth/screens/SignInScreen.test.tsx`.

### Tests for User Story 1

- [X] T014 [P] [US1] Write unit & screen tests for `useLoginMutation`, `authStore.initializeAuth`, and `SignInScreen` covering `audience: "client"`, `GET /users/me` fetch + `try/catch` token cleanup on `getMe()` failure, `Admin` rejection + `clearAllSessionData()` at login & boot, exact error banner text, and unverified-email `OtpVerify { email, purpose: "REG", autoSend: true }` shortcut in `src/modules/auth/screens/SignInScreen.test.tsx`

### Implementation for User Story 1

- [X] T015 [US1] Update `useLoginMutation` in `src/modules/auth/hooks/useAuthMutations.ts` to persist returned tokens, wrap `GET /users/me` in `try/catch` calling `clearAllSessionData()` on failure, enforce `isClientPortalUser` (clearing session & throwing `ADMIN_PORTAL_BLOCKED_MESSAGE` on `Admin`), and commit `setAuth` (`FR-001`)
- [X] T016 [US1] Update `setAuth` and `initializeAuth` in `src/shared/stores/authStore.ts` to enforce `isClientPortalUser` on startup restore (clearing storage via `clearAllSessionData()` on `Admin`) (`FR-001`, `SC-002`)
- [X] T017 [US1] Update `src/modules/auth/screens/SignInScreen.tsx` to bind `LoginRequest.email`, `LoginRequest.password`, `LoginRequest.rememberMe`, `LoginRequest.audience` (injected via `authService.login` per [data-model.md](file:///d:/DATN/CODE/mobile-app/specs/001-uc01-account-management/data-model.md)), extract errors via `extractApiErrorMessage`, offer "Xác thực email ngay" button navigating to `OtpVerify { email, purpose: "REG", autoSend: true }` when backend reports unverified email, and link to `OwnerRegister` (`FR-001`, `FR-002`, `FR-011`)

**Checkpoint**: `UC-01.1` independently functional and verified by Jest.

---

## Phase 4: User Story 2 - Resilient Sign-Out & Complete Device Cache Wipe (Priority: P1)

**Goal**: Call `POST /auth/logout` with `{ refreshToken? }` and unconditionally wipe `accessToken`, `refreshToken`, `fcmPushToken`, `ticket_cache_*`, `ticket_cache_index`, `queryClient.clear()`, and `authStore` state even when offline or server fails (`UC-01.2`, `FR-004`, `SC-003`).

**Independent Test**: Run `npx jest src/shared/stores/authStore.test.ts`.

### Tests for User Story 2

- [X] T018 [P] [US2] Write unit tests for `authStore.logout`, `sessionExpiredHandler`, and `secureStorage.clearAllSessionData()` covering `{ refreshToken }` call, offline/401 error resilience, removal of `accessToken`/`refreshToken`/`fcmPushToken`/`ticket_cache_*`, and `queryClient.clear()` in `src/shared/stores/authStore.test.ts`

### Implementation for User Story 2

- [X] T019 [US2] Update `src/shared/stores/authStore.ts` to add `setLogoutCleanupHandler` (without importing `src/app`), always attempt `POST /auth/logout` cleanly, and run `clearAllSessionData()` + `logoutCleanupHandler()` inside `finally` on both `logout()` and `sessionExpired` (`FR-004`, `SC-003`)
- [X] T020 [US2] Register `setLogoutCleanupHandler(() => queryClient.clear())` inside `src/app/providers/AppProviders.tsx` and update logout trigger handling in `src/modules/user/screens/ProfileScreen.tsx` (`await logout()`) (`FR-004`)

**Checkpoint**: `UC-01.2` independently functional and verified by Jest.

---

## Phase 5: User Story 6 - Customer Sign-Up with 6-Digit Email OTP `REG` (Priority: P1)

**Goal**: Register customer via `POST /auth/sign-up` WITHOUT saving premature tokens, navigate to `OtpVerify` (`purpose: "REG"`) calling `POST /auth/verify-email` with 60s `REG` resend (plus optional `autoSend` from SignIn shortcut), and return to `SignIn` with verified email (`UC-01.6`, `FR-002`, `FR-008`, `FR-010`, `SC-004`, `SC-005`).

**Independent Test**: Run `npx jest src/modules/auth/screens/SignUpScreen.test.tsx`.

### Tests for User Story 6

- [X] T021 [P] [US6] Write unit & screen tests for `SignUpScreen` + `OtpVerifyScreen` (`purpose: "REG"`, `autoSend?: boolean`) covering `PHONE_REGEX` & `PASSWORD_REGEX` blocking, zero premature token storage on `POST /auth/sign-up`, `POST /auth/verify-email`, auto-send on `autoSend: true` + 60s `REG` OTP resend, and `SignIn` navigation with prefilled email in `src/modules/auth/screens/SignUpScreen.test.tsx`

### Implementation for User Story 6

- [X] T022 [US6] Update `src/app/navigation/types.ts` (`SignIn: { email?: string } | undefined`, `OtpVerify: { email: string; purpose: "REG" | "RESET"; autoSend?: boolean }`, `OwnerRegister: undefined`) and `src/app/navigation/AuthNavigator.tsx` (`FR-010`, `FR-011`)
- [X] T023 [US6] Update `useRegisterMutation` (remove `setAuth`) and add `useVerifyEmailMutation` in `src/modules/auth/hooks/useAuthMutations.ts` (`FR-010`)
- [X] T024 [US6] Update `src/modules/auth/screens/SignUpScreen.tsx` to bind `RegisterRequest.fullName`, `RegisterRequest.email`, `RegisterRequest.phoneNumber`, `RegisterRequest.password` per [data-model.md](file:///d:/DATN/CODE/mobile-app/specs/001-uc01-account-management/data-model.md) with `PHONE_REGEX` & `PASSWORD_REGEX`, `extractApiErrorMessage`, navigation to `OtpVerify` (`{ email, purpose: "REG" }`), and link to `OwnerRegister` (`FR-002`, `FR-008`, `FR-010`, `FR-011`)
- [X] T025 [US6] Update `src/modules/auth/screens/OtpVerifyScreen.tsx` to support `purpose === "REG"` + optional `autoSend: true` auto-dispatch (binding `VerifyEmailRequest.email`, `VerifyEmailRequest.otp`, `GetOtpRequest.email`, `GetOtpRequest.purpose` per [data-model.md](file:///d:/DATN/CODE/mobile-app/specs/001-uc01-account-management/data-model.md)), navigating cleanly to `SignIn` with `{ email }` upon email verification (`FR-002`, `FR-010`)

**Checkpoint**: `UC-01.6` independently functional and verified by Jest.

---

## Phase 6: User Story 3 - Change Password (Priority: P2)

**Goal**: Enforce `PASSWORD_REGEX` + `confirmPassword` match, submit `{ currentPassword, newPassword, confirmPassword }`, extract backend errors cleanly, and clear fields on success (`UC-01.3`, `FR-002`, `FR-005`, `SC-004`).

**Independent Test**: Run `npx jest src/modules/user/screens/ChangePasswordScreen.test.tsx`.

### Tests for User Story 3

- [X] T026 [P] [US3] Write unit tests for `ChangePasswordScreen` covering weak-password blocking (`PASSWORD_REGEX`), `{ currentPassword, newPassword, confirmPassword }` submission, backend error extraction, and input reset on success in `src/modules/user/screens/ChangePasswordScreen.test.tsx`

### Implementation for User Story 3

- [X] T027 [US3] Update `src/modules/user/screens/ChangePasswordScreen.tsx` to validate & bind `ChangePasswordPayload.currentPassword`, `ChangePasswordPayload.newPassword`, and `ChangePasswordPayload.confirmPassword` per [data-model.md](file:///d:/DATN/CODE/mobile-app/specs/001-uc01-account-management/data-model.md), extract errors via `extractApiErrorMessage`, and clear state on success (`FR-002`, `FR-005`)

**Checkpoint**: `UC-01.3` independently functional and verified by Jest.

---

## Phase 7: User Story 4 - View & Edit Profile + Avatar Upload (Priority: P2)

**Goal**: Lock `email` read-only, remove `"Quản trị viên"` label and `bio` field, enforce `PHONE_REGEX` & unchanged no-op guard, pre-validate picked avatar (`<= 5 MB`, `JPEG/PNG/WEBP`), and degrade cleanly on denied permission (`UC-01.4`, `FR-006`, `FR-007`, `FR-008`, `SC-004`).

**Independent Test**: Run `npx jest src/modules/user/screens/EditProfileScreen.test.tsx`.

### Tests for User Story 4

- [X] T028 [P] [US4] Write unit tests for `ProfileScreen` + `EditProfileScreen` covering non-Admin role labels, read-only `email`, no `bio`, `PHONE_REGEX` validation, unchanged no-op skip, denied permission alert, pre-signature >5MB/invalid-MIME rejection, valid `http(s)://` `avatarUrl` check, and `PATCH /users/me` avatar sync in `src/modules/user/screens/EditProfileScreen.test.tsx`

### Implementation for User Story 4

- [X] T029 [US4] Update `src/modules/user/screens/ProfileScreen.tsx` to remove `"Quản trị viên"` role label (`USER_ROLE.OWNER` vs `Thành viên`) and restrict Owner upgrade shortcut to `Customer` (`userRole !== USER_ROLE.OWNER`) while exposing `OwnerRegister` link on guest view (`FR-006`, `FR-011`)
- [X] T030 [US4] Update `src/modules/user/screens/EditProfileScreen.tsx` to keep `User.email` read-only, validate & bind `UpdateCurrentUserPayload.fullName`, `UpdateCurrentUserPayload.phoneNumber`, and valid `http(s)://` `UpdateCurrentUserPayload.avatarUrl` (omitting blank/unchanged `avatarUrl`) per [data-model.md](file:///d:/DATN/CODE/mobile-app/specs/001-uc01-account-management/data-model.md), skip `PATCH /users/me` when values are unchanged, enforce `<= 5 MB` / `JPEG|PNG|WEBP` via `mediaUpload.ts`, omit `bio`, and use `extractApiErrorMessage` (`FR-002`, `FR-006`, `FR-007`, `FR-008`)

**Checkpoint**: `UC-01.4` independently functional and verified by Jest.

---

## Phase 8: User Story 5 - Forgot Password via 6-Digit Email OTP `RESET` (Priority: P2)

**Goal**: Pass explicit `purpose: "RESET"` in OTP send/verify, remove `"token-placeholder"` defect, and enforce `PASSWORD_REGEX` on `ResetPasswordScreen` (`UC-01.5`, `FR-002`, `FR-008`, `FR-009`, `SC-004`).

**Independent Test**: Run `npx jest src/modules/auth/screens/ForgotPasswordFlow.test.tsx`.

### Tests for User Story 5

- [X] T031 [P] [US5] Write unit tests for `ForgotPasswordScreen` -> `OtpVerifyScreen` (`RESET`) -> `ResetPasswordScreen` covering explicit `purpose: "RESET"`, blocking navigation when `resetToken` is missing (no placeholder fallback), `PASSWORD_REGEX` check, and `POST /auth/reset-password` -> `SignIn` in `src/modules/auth/screens/ForgotPasswordFlow.test.tsx`

### Implementation for User Story 5

- [X] T032 [US5] Update `src/modules/auth/screens/ForgotPasswordScreen.tsx` to bind `GetOtpRequest.email` & `GetOtpRequest.purpose` (`"RESET"`) per [data-model.md](file:///d:/DATN/CODE/mobile-app/specs/001-uc01-account-management/data-model.md), extract errors via `extractApiErrorMessage`, and navigate to `OtpVerify` with `{ email, purpose: "RESET" }` (`FR-002`, `FR-009`)
- [X] T033 [US5] Update `src/modules/auth/screens/OtpVerifyScreen.tsx` (`RESET` branch) to bind `VerifyOtpRequest.email`, `VerifyOtpRequest.otp`, and `VerifyOtpRequest.purpose` (`"RESET"`) per [data-model.md](file:///d:/DATN/CODE/mobile-app/specs/001-uc01-account-management/data-model.md), remove `"token-placeholder"`, and alert without navigating if `data.resetToken` is missing (`FR-002`, `FR-009`)
- [X] T034 [US5] Update `src/modules/auth/screens/ResetPasswordScreen.tsx` to bind `ResetPasswordRequest.resetToken` and `ResetPasswordRequest.password` per [data-model.md](file:///d:/DATN/CODE/mobile-app/specs/001-uc01-account-management/data-model.md) with `PASSWORD_REGEX`, `extractApiErrorMessage`, and `SignIn` navigation (`{ email }`) (`FR-002`, `FR-008`, `FR-009`)

**Checkpoint**: `UC-01.5` independently functional and verified by Jest.

---

## Phase 9: User Story 7 - Dual-Path Owner Registration (Priority: P2)

**Goal**: Support BOTH authenticated Customer upgrade (`OwnerRequestScreen` calling `POST /users/me/owner-request` with business fields + image picker/URL + `OWN` OTP and syncing `authStore`) AND public Guest registration (`OwnerRegisterScreen` calling `POST /auth/owner-register` with account/business fields + URL-only doc + `OWN` OTP invalidating token on email edit) (`UC-01.7`, `FR-008`, `FR-011`, `FR-012`, `FR-013`, `SC-006`).

**Independent Test**: Run `npx jest src/modules/user/screens/OwnerRequestScreen.test.tsx src/modules/auth/screens/OwnerRegisterScreen.test.tsx`.

### Tests for User Story 7

- [X] T035 [P] [US7] Write unit tests for `OwnerRequestScreen` covering `NONE`/`PENDING`/`APPROVED`/`REJECTED` gating, `OWN` OTP send & verify, optional `ImagePicker` upload (<=5MB/permission denial) OR URL input, optional field `undefined` omission (never `""`), `POST /users/me/owner-request` payload, and `authStore.user` update to `PENDING` in `src/modules/user/screens/OwnerRequestScreen.test.tsx`
- [X] T036 [P] [US7] Write unit tests for `OwnerRegisterScreen` covering account + business fields validation, `OWN` OTP verification & email-change invalidation, URL-only `identityDocUrl` (never calling `/upload/signature`), optional field `undefined` omission (never `""`), `POST /auth/owner-register` submission, and pending `#applicationId` confirmation in `src/modules/auth/screens/OwnerRegisterScreen.test.tsx`

### Implementation for User Story 7

- [X] T037 [US7] Update `useOwnerRequest` in `src/modules/user/hooks/useUserQueries.ts` to accept `OwnerRequestPayload`, update `useAuthStore.getState().setUser(updatedUser)` and `queryClient.setQueryData(userKeys.me(), updatedUser)` on success, and add `useOwnerRegisterMutation` in `src/modules/auth/hooks/useAuthMutations.ts` (`FR-011`, `FR-013`)
- [X] T038 [US7] Upgrade `src/modules/user/screens/OwnerRequestScreen.tsx` to render status cards (`NONE`/`PENDING`/`APPROVED`/`REJECTED`), `OWN` Email OTP verification (`GetOtpRequest.email`, `GetOtpRequest.purpose`, `VerifyOtpRequest.email`, `VerifyOtpRequest.otp`, `VerifyOtpRequest.purpose`), optional gallery image upload via `mediaUpload.ts` OR HTTP(S) URL input, and submit `OwnerRequestPayload.businessName`, `OwnerRequestPayload.businessAddress`, `OwnerRequestPayload.identityDocUrl` (`trimmed || undefined`), `OwnerRequestPayload.description` (`trimmed || undefined`), and `OwnerRequestPayload.verificationToken` per [data-model.md](file:///d:/DATN/CODE/mobile-app/specs/001-uc01-account-management/data-model.md) (`FR-007`, `FR-008`, `FR-011`, `FR-012`, `FR-013`)
- [X] T039 [US7] Create `src/modules/auth/screens/OwnerRegisterScreen.tsx` and export it in `src/modules/auth/index.ts`, binding `OwnerRegisterRequest.fullName`, `OwnerRegisterRequest.email`, `OwnerRegisterRequest.phoneNumber`, `OwnerRegisterRequest.password`, `OwnerRegisterRequest.businessName`, `OwnerRegisterRequest.businessAddress`, URL-only `OwnerRegisterRequest.identityDocUrl` (`trimmed || undefined`), `OwnerRegisterRequest.description` (`trimmed || undefined`), `OwnerRegisterRequest.verificationToken` (invalidated alongside OTP resend state if email changes), and rendering `OwnerRegisterResponse.applicationId`, `OwnerRegisterResponse.ownerRequestStatus`, and `OwnerRegisterResponse.message` pending confirmation per [data-model.md](file:///d:/DATN/CODE/mobile-app/specs/001-uc01-account-management/data-model.md) (`FR-002`, `FR-008`, `FR-011`, `FR-012`, `SC-006`)

**Checkpoint**: `UC-01.7` dual flows independently functional and verified by Jest.

---

## Phase 10: Polish, Mobile E2E Navigation Suite & Audit Sync

**Purpose**: Multi-screen mobile E2E integration verification across `UC-01.1`–`UC-01.7`, TypeScript typecheck, and audit sync.

- [X] T040 Create multi-screen React Navigation integration E2E suite covering `UC-01.1`–`UC-01.7` (SignIn + Admin guard, Logout + SecureStore/query cache wipe, ChangePassword, Profile/EditProfile + avatar upload, ForgotPassword `RESET` -> ResetPassword, SignUp + `REG` Email OTP -> SignIn, Customer OwnerRequest upgrade & Guest OwnerRegister) in `e2e/uc01-account.e2e.test.tsx` (`SC-001`–`SC-006`)
- [X] T041 Run full verification suite (`npm test`, `npm run test:e2e`, `npm run typecheck`) in `d:\DATN\CODE\mobile-app` per [quickstart.md](file:///d:/DATN/CODE/mobile-app/specs/001-uc01-account-management/quickstart.md) (`SC-001`)
- [X] T042 Update UC-01 audit statuses (`UC-01.1`–`UC-01.7` -> `PASS`) and recalculated counts in `docs/usecase-audit.md` and `docs/task.md` (`SC-001`)

---

## Dependencies & Execution Order

- **Setup (Phase 1)**: `T001`–`T003` required before `npm test` / `npm run test:e2e`.
- **Foundational (Phase 2)**: Tests `T004`–`T006` run before implementations `T007`–`T013`, which block ALL story phases (`US1`–`US7`).
- **P1 Stories**: `US1` (Phase 3: `T014`–`T017`), `US2` (Phase 4: `T018`–`T020`), `US6` (Phase 5: `T021`–`T025`) depend on Phase 2 (`US1`/`US2` coordinate sequentially on `authStore.ts`; `US6` depends on `OtpVerifyScreen.tsx` alongside `US5`).
- **P2 Stories**: `US3` (Phase 6: `T026`–`T027`), `US4` (Phase 7: `T028`–`T030`), `US5` (Phase 8: `T031`–`T034`), `US7` (Phase 9: `T035`–`T039`) depend on Phase 2 (`US7` Path A shares `ProfileScreen.tsx` visibility with `US4`).
- **Polish & Verification (Phase 10)**: `T040`–`T042` run after Phases 3–9 complete.

### Parallel Opportunities

- Phase 1: `T002`, `T003` in parallel alongside/after `T001`.
- Phase 2: Tests `T004`–`T006` in parallel; implementations `T007`, `T008`, `T011` in parallel.
- Story phases: `[P]` unit tests run before implementation tasks in each phase.

## Implementation Strategy

1. **MVP First**: Phases 1–3 deliver client-scoped Sign-In, Admin guard, `GET /users/me` profile check, and `/otp/` refresh bypass (`UC-01.1`).
2. **Core P1 Completeness**: Add resilient device wipe on Logout (`UC-01.2`) and Customer Sign-Up + Email OTP `REG` activation (`UC-01.6`).
3. **Self-Service & Dual Owner Flows**: Finish `UC-01.3`, `UC-01.4`, `UC-01.5`, and `UC-01.7`, then run full `npm test`, `npm run test:e2e`, and `npm run typecheck`.
