# Quickstart Validation Guide: `UC-01` Account Management (`mobile-app`)

**Feature**: `001-uc01-account-management` | **Date**: `2026-12-17`

## Prerequisites

- Working directory: `d:\DATN\CODE\mobile-app`
- Node dependencies installed (including Jest, `jest-expo`, `@testing-library/react-native` from Phase 1 setup)

## Validation Commands

1. **Unit & Screen Tests (`Jest` + `jest-expo` + `@testing-library/react-native`)**:
   ```powershell
   Set-Location d:\DATN\CODE\mobile-app
   npm test
   ```
   Expected: All unit & screen suites under `src/**/*.test.{ts,tsx}` pass (`authValidation`, `apiError`, `secureStore`, `mediaUpload`, `axiosClient`, `authStore`, `SignInScreen`, `SignUpScreen` + `OtpVerifyScreen` `REG`, `ForgotPassword` -> `ResetPasswordScreen`, `EditProfileScreen`, `ChangePasswordScreen`, `OwnerRequestScreen`, `OwnerRegisterScreen`).

2. **Mobile End-to-End Navigation Integration Tests (`e2e/uc01-account.e2e.test.tsx`)**:
   ```powershell
   Set-Location d:\DATN\CODE\mobile-app
   npm run test:e2e
   ```
   Expected: Multi-screen React Navigation integration flows covering all `UC-01.1`–`UC-01.7` journeys pass with mocked HTTP & SecureStore.

3. **TypeScript Static Type Check**:
   ```powershell
   Set-Location d:\DATN\CODE\mobile-app
   npm run typecheck
   ```
   Expected: `tsc --noEmit` exits `0` cleanly across app, unit tests, and E2E integration tests.

## Cross-References

- Data constraints: [data-model.md](file:///d:/DATN/CODE/mobile-app/specs/001-uc01-account-management/data-model.md)
- API, SecureStore & Navigation contracts: [mobile-uc01-api-nav.md](file:///d:/DATN/CODE/mobile-app/specs/001-uc01-account-management/contracts/mobile-uc01-api-nav.md)
