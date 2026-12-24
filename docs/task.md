# Session Handoff Task Checklist — `mobile-app`

- **Updated**: `2026-12-24`
- **Branch**: `010-account-unlock-request` (off `origin/develop`)
- **Working Tree Note**: Pre-existing booking/payment WIP committed cleanly at `fd43bf3`; Jest + `jest-expo` + RNTL harness & unit/mocked E2E/live full-stack HTTP E2E verified for `UC-01`–`UC-06`; `axiosClient.ts` reads `EXPO_PUBLIC_API_URL`.
- **Audit Doc**: [usecase-audit.md](file:///d:/DATN/CODE/mobile-app/docs/usecase-audit.md) (`24 PASS / 0 PARTIAL / 0 MISMATCH / 0 MISSING / 22 N/A`; **100% of 24 Mobile UCs PASS!**)
- **Gap Doc**: [gap-analysis.md](file:///d:/DATN/CODE/mobile-app/docs/gap-analysis.md)
- **Constitution**: [constitution.md](file:///d:/DATN/CODE/mobile-app/.specify/memory/constitution.md) (`v1.0.0`)

## Project Rules & Backend Alignment

1. **Test Setup Approved (`d:\DATN`)**: User explicitly approved installing a unit/E2E test framework in `mobile-app` (e.g., Jest + React Native Testing Library / Maestro or E2E harness) and committing all new test files.
2. **Backend UC-01 Contract Ready**: Align mobile auth/account screens with [uc01-auth-user-otp.md](file:///d:/DATN/CODE/be-datn/specs/001-uc01-account-management/contracts/uc01-auth-user-otp.md) (`audience: 'client'` / omitted default, `POST /auth/verify-email` on sign-up, `PATCH /users/me` with `fullName` + `phoneNumber` + `avatarUrl` and no bio field, `POST /users/me/owner-request` + `POST /auth/owner-register` with `OWN` OTP).
3. **PASS Definition**: Run `speckit-flow-full` per UC group; a UC is `[PASS]` ONLY when both internal unit tests AND mobile E2E tests pass. Never auto-`git push`.

## Roadmap & Task Checklist (`mobile-app`)

- [x] Bootstrap Spec Kit, `constitution.md` (`v1.0.0`), `docs/gap-analysis.md`, `docs/usecase-audit.md`
- [x] **UC-01 (`UC-01.1`–`UC-01.7`)** (`[PASS]` — `npm test` `13/13` suites / `33/33` tests, `npm run test:e2e` `6/6` offline E2E + `1/1` live full-stack HTTP+MySQL E2E `e2e/uc01-live-fullstack.e2e.test.tsx`, `npm run typecheck` `0` errors; Spec Kit [spec.md](file:///d:/DATN/CODE/mobile-app/specs/001-uc01-account-management/spec.md))
- [x] **UC-02 (`UC-02.1`, `UC-02.2`, `UC-02.4`; `2.3` N/A)** (`[PASS]` — `npm test` `19/19` suites / `78/78` tests, `npm run test:e2e` `8/8` offline E2E + `1/1` live full-stack HTTP+MySQL E2E `e2e/uc02-live-fullstack.e2e.test.tsx`, `npm run typecheck` `0` errors; Spec Kit [spec.md](file:///d:/DATN/CODE/mobile-app/specs/002-uc02-mobile-notifications/spec.md))
- [x] **UC-03 (`UC-03.1`–`UC-03.5`)** (`[PASS]` — `npm test` `28/28` suites / `99/99` tests, `npm run test:e2e` `11/11` offline E2E (`3/3` suites) + `1/1` live full-stack HTTP+MySQL E2E `e2e/uc03-live-fullstack.e2e.test.tsx`, `npm run typecheck` `0` errors; Independent Spec Reviewer `APPROVED`; Spec Kit [spec.md](file:///d:/DATN/CODE/mobile-app/specs/003-uc03-mobile-location-discovery/spec.md))
- [x] **UC-04 (`UC-04.1`–`UC-04.5`)** (`[PASS]` — `npm run typecheck` `0`, `npm test` `32/32` suites / `107/107` tests, offline E2E `4/4` suites / `12/12` tests, live full-stack E2E `e2e/uc04-live-fullstack.e2e.test.tsx` `1/1` (`155 ms`); Independent Spec Review blockers fixed)
- [x] **UC-05 (`UC-05.1`; `5.2`, `5.3` N/A)** -> `[PASS]` (`2026-12-21`; `npm run typecheck` `0`, `npm test` `33/33` / `110/110`, offline E2E `5/5` / `13/13`, live E2E `1/1` `185 ms`, Independent Spec Reviewer `APPROVED`)
- [x] **UC-06 (`UC-06.1`–`UC-06.3`; `6.4` N/A)** -> `[PASS]` (`2026-12-21`; `npm run typecheck` `0`, `npm test` `34/34` / `111/111`, offline E2E `6/6` / `14/14`, live E2E `1/1` `131 ms`) — **100% of Mobile UCs complete!**
- [x] **More than 100 notifications and map places** (`2026-12-23`, branch `fix/list-limits`)
  - Notifications stopped at the newest 100; "Xem thông báo cũ hơn" now loads the next 100.
  - The map stopped at 50 places; it now loads up to 500.
  - Verified: typecheck `0`, unit and mocked E2E `260/260`, live `uc02` `2/2` with 130 notifications and `uc03` `1/1` with 120 places (throwaway MySQL schemas), independent review `0` blockers.
- [x] **Hourly-only places** (`2026-12-23`, branch `fix/hourly-only-pricing`, off `006-uc06-mobile-reviews` @ `6477f2a`)
  - A place rented by the hour only keeps its hourly price in `price`: `nightlyPriceOf` stops the app from selling it per night. The availability card picks a day in hourly mode, and `LocationBookingScreen` shows hourly bookings in hours.
  - Verified: typecheck `0`, unit and offline E2E passed, live `uc05-live-fullstack` `2/2`.
  - Hours in `MyBookingsScreen` were added later by `007-customer-api-sync`.
- [x] **Offline session** (`2026-12-23`, branch `fix/offline-session`)
  - Any failure at launch, or while refreshing the token, signed the user out and deleted the saved QR tickets. Now only a `401`/`403` from the server does; the signed-in user is kept in SecureStore to open the app offline.
  - The bookings screen said there were no bookings when it could not load them; it now offers a retry and the saved tickets. The token refresh has a 30s limit.
  - Verified: typecheck `0`, unit and mocked E2E `265/265`, live `uc01` `1/1`, `uc02` `1/1`, `uc07` `6/6` (throwaway MySQL schemas), independent review: its one blocker fixed.
  - Known: the first offline launch after updating shows the guest view once, because older versions did not save the user.
  - Known: a token refresh still running during logout can write its tokens back.
- [x] **Customer API sync, backend specs 011–015** (`2026-12-23`, branch `007-customer-api-sync`; Spec Kit [spec.md](file:///d:/DATN/CODE/mobile-app/specs/007-customer-api-sync/spec.md))
  - Refunds: pick a bank from the list when cancelling, follow the refund, send a new account when asked.
  - No-show: status, filter, deadline and "Tôi đã đến".
  - Public questions on the place page; the host phone moved to the ticket, from 72 hours before check-in.
  - Alerts have Vietnamese labels and open the right screen; disabled place types are hidden; hourly bookings show their hours.
  - `[PASS]`: typecheck `0`, unit and mocked E2E `253/253`, live E2E `13/13` (`uc01`–`uc07`, throwaway MySQL schemas), Independent Spec Review `0` blockers.
  - Known: a guest's own waiting question can be missing after the 1-day access token expires, until another request refreshes it.
  - Known: an answered question or a review reply only opens the notification list, because the server does not send the place id.
  - To check on a phone: call button, Zalo link, keyboard over the forms, tapping a push notification.
- [x] **Logout stops push notifications** (`2026-12-23`, branch `fix/logout-device-token`)
  - `POST /auth/logout` now carries `deviceToken`; before, a signed-out phone kept receiving the old account's notifications.
  - Verified: typecheck `0`, unit and mocked E2E `254/254`, live `uc01` `1/1` and `uc02` `1/1` (throwaway MySQL schemas), independent review `0` blockers.
  - Known: signing out without the server (offline logout, or the app clearing a session it could not check at launch) does not unregister the phone.
- [x] **Android development build and UI fixes** (`2026-12-23`, branch `feat/android-push-build`)
  - Push needs a development build, not Expo Go. The build reads `google-services.json` at the repo root; it is git-ignored because this repository is public. Download it from the Firebase console (Android app `com.stayhub.mobile`), then run `npx eas-cli build --profile development --platform android`. Without the file the Android build fails.
  - Forms stay above the keyboard; sheets and bottom bars stay clear of the gesture bar; guests sign in before booking; the home screen offers a retry when places fail to load.
  - Icon buttons have labels and larger touch areas; disabled choices are readable; terms start unticked; made-up place counts are gone.
  - Verified: typecheck `0`, unit and mocked E2E passed, screens checked on an Android emulator, independent review `0` blockers.
  - Not run: the live E2E files changed here (`uc01`, `uc03`), and iOS.
- [x] **App-styled dialogs** (`2026-12-23`, branch `feat/app-dialog`)
  - Import `Alert` from `@/shared/components/AppDialog`, not from `react-native`: same call, drawn in the app style on Android.
  - iOS keeps the system dialog, because it cannot present a second modal over an open sheet and the message would be lost.
  - Verified: typecheck `0`, unit and mocked E2E passed, seen on an Android emulator, also over an open sheet.
- [x] **Room availability calendar** (`2026-12-23`, branch `008-availability-calendar`; Spec Kit [spec.md](file:///d:/DATN/CODE/mobile-app/specs/008-availability-calendar/spec.md))
  - The place page shows the free rooms of the next 14 days, of a whole month, and of each hour from 07:00 to 23:00. Guests tap what is free and the price loads by itself.
  - One request per day or hour, as on the web; a single request for a range of days was put off.
  - Verified: typecheck `0`, unit `300/300`, mocked E2E `19/19`, nights and month view seen on an Android emulator with real data. The hour grid was seen with temporary data only: no place in the local database rents by the hour.
  - Live E2E passed on `2026-12-24`, see "Live check" below.
- [x] **Real-time notifications while the app is open** (`2026-12-23`, branch `feat/notification-stream`)
  - `useNotificationStream` uses the backend SSE stream that the web already uses; no Firebase and no new library.
  - Alerts while the app is closed come from push, which needs the Android development build.
  - Known: in "Đơn đặt phòng", pages loaded with "load more", an open booking detail and an open ticket still need a manual reload.
- [x] **Live check against backend `develop`** (`2026-12-24`, backend `fd86b03`, branch `test/live-backend-dir`)
  - All seven live files passed, `15/15` tests, on throwaway MySQL schemas: hourly booking from the new grid and a notification through the live stream included.
  - `uc02` to `uc07` take the backend folder from `BE_DATN_DIR`, so a build of `develop` can be tested without switching the main checkout. `uc01` still needs its own server on port 8089.
  - Left: receive a real notification on the Android emulator, signed in.
- [x] **Answered questions and review replies open their place** (`2026-12-24`, branch `fix/notification-links`)
  - In the list; an answered question also from its push message (the backend sends no push for a review reply). The place opens as a new screen, so its answers and reviews are current.
  - A review reply needs the `be-datn` branch `fix/review-reply-location`, which sends `locationId` with it. Older notifications without it stay on the list.
  - Verified: typecheck `0`, unit and mocked E2E `343/343`, live `uc07` `7/7`, independent review `0` blockers. Not tapped on an emulator.
- [x] **Mark all notifications as read** (`2026-12-24`, spec [009-mark-all-read](../specs/009-mark-all-read/spec.md); needs `be-datn` spec 020, release that first)
  - One button above the list, for older pages too. The badge on Home follows.
  - Verified: typecheck `0`, unit `338/338`, mocked E2E `19/19`, live `uc02` `2/2` with 130 notifications on a temporary schema. Independent review: 0 blockers, 5 suggestions, four done. Not seen on a device.
- [x] **Unlock requests of locked accounts** (`2026-12-24`, spec [010-account-unlock-request](../specs/010-account-unlock-request/spec.md); needs `be-datn` spec 023 and its migration `1798934400000-account-unlock-request`) -> UC-01.1 `[PASS]`
  - A locked person sees the reason on the sign-in screen and asks for unlocking there. The password stays in memory only; the sign-in mutation no longer keeps it in its cache. Until the migration has run, the sign-in looks as before.
  - Sample data: sign in as `locked@stayhub.vn`.
  - Verified: typecheck `0`, unit and mocked E2E `385/385`, live `uc07` `8/8` on a temporary schema. Independent review: 0 blockers, 3 suggestions, all fixed (not reviewed again).
  - Seen on the Android emulator with sample data: signing in, the reason, sending a message, the waiting state.
  - Not checked: a real phone, a real email.
