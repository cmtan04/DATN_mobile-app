# Quickstart & Validation Guide: Mobile App UC-02

**Feature**: `002-uc02-mobile-notifications`
**Contracts**: [mobile-notifications.md](file:///d:/DATN/CODE/mobile-app/specs/002-uc02-mobile-notifications/contracts/mobile-notifications.md)
**Data Model**: [data-model.md](file:///d:/DATN/CODE/mobile-app/specs/002-uc02-mobile-notifications/data-model.md)

## Prerequisites

- Working directory: `d:\DATN\CODE\mobile-app`
- Node dependencies already installed (`npm test`, `npm run test:e2e`, `npm run typecheck`)
- For Live Full-Stack HTTP + MySQL E2E:
  - MySQL server running at `127.0.0.1:3306`
  - Built UC-02 backend via `BE_DATN_DIR` (defaults to `../../be-datn`, or `C:\Users\ADMIN\.codex\worktrees\uc02-be\be-datn` when using the UC-02 worktree) with compiled `dist/`

## 1. Static Type Check

```powershell
Set-Location d:\DATN\CODE\mobile-app
npm run typecheck
```
Expected: exit code `0`, zero TypeScript errors.

## 2. Unit Tests

```powershell
Set-Location d:\DATN\CODE\mobile-app
npm test
```
Expected: All existing suites plus new UC-02 unit suites (`notificationUtils.test.ts`, `NotificationsScreen.test.tsx`, `HomeScreen.notifications.test.tsx`, `pushNotificationService.test.ts`, `usePushNotifications.test.tsx`) pass with `0` failures.

## 3. Mocked E2E Tests

```powershell
Set-Location d:\DATN\CODE\mobile-app
npm run test:e2e
```
Expected: `e2e/uc01-account.e2e.test.tsx` and `e2e/uc02-notifications.e2e.test.tsx` pass (`e2e/uc01-live-fullstack.e2e.test.tsx` and `e2e/uc02-live-fullstack.e2e.test.tsx` skip when `LIVE_E2E` is unset).

## 4. Live Full-Stack HTTP + MySQL E2E

1. Provision an isolated temporary MySQL schema on `127.0.0.1:3306` (using local `root` credentials from environment or `be-datn` `.env` without printing secrets) and seed/verify tables via `be-datn` TypeORM/migrations or helper.
2. Start the UC-02 `be-datn` server (`BE_DATN_DIR` or default worktree/repo path) pointing to that temporary schema on a dedicated local port (e.g. `8092`).
3. Run `e2e/uc02-live-fullstack.e2e.test.tsx` with `LIVE_E2E=1` and `EXPO_PUBLIC_API_URL=http://127.0.0.1:8092/api`:
   - Verifies real `e2e-*` user registration/verification/sign-in (`aud = "client"`), account isolation between two `e2e-*` users, `GET /notifications/me?includeUnreadCount=true`, `HomeScreen` unread badge & `NotificationsScreen` list, `PATCH /notifications/:id/read` idempotency and `403`/`404` resync, `POST /notifications/device-token` with `provider: "fcm"`, permission-denied graceful skip, and logout cleanup.
4. Stop the temporary `be-datn` server and `DROP DATABASE` the temporary schema cleanly in `finally` (leaving zero `e2e-*` records or temp schemas behind).
