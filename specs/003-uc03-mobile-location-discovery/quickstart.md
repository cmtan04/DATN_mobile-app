# Validation Quickstart — UC-03 Mobile App (`mobile-app`)

**Prerequisites**: Node 20+, `be-datn` (`003-uc03-location-discovery`) built (`dist/`), MySQL `127.0.0.1:3306` running for live E2E.

## 1. Typecheck & Unit Tests
```powershell
cd d:\DATN\CODE\mobile-app
npm run typecheck
npm test
```

## 2. Offline Mocked E2E Suite
```powershell
cd d:\DATN\CODE\mobile-app
npm run test:e2e
```
Validates `e2e/uc03-location-discovery.e2e.test.tsx` (`UC-03.1`–`UC-03.5`, inline WebView video modal, availability checker `HOURLY`/`NIGHTLY` + 15% deposit, guest Sign-In redirect, `/wishlist` unavailable badge + warning).

## 3. Live Full-Stack HTTP + MySQL E2E
```powershell
cd d:\DATN\CODE\mobile-app
$env:LIVE_E2E="1"; npx jest e2e/uc03-live-fullstack.e2e.test.tsx --runInBand
```
Boots `be-datn` on a disposable MySQL `3306` schema, runs real HTTP requests through `axiosClient` + `locationCatalog` + `bookingService` + `wishlist` flows, and drops the temporary schema cleanly on teardown.
