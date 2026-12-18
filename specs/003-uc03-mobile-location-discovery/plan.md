# Implementation Plan: UC-03 Mobile App Location Discovery, Detail, Availability & Favourites

**Branch**: `003-uc03-mobile-location-discovery` | **Date**: 2026-12-18 | **Spec**: [spec.md](file:///d:/DATN/CODE/mobile-app/specs/003-uc03-mobile-location-discovery/spec.md)

## Summary

Complete and verify `UC-03.1`–`UC-03.5` in `mobile-app` (`MOB-03`, `MOB-13`, `MOB-14`, `MOB-20`, `MOB-21`, `MOB-22`, `MOB-23`) aligned with `be-datn` `003-uc03-location-discovery` and Constitution Principles I–V:
1. Consolidate shared location & booking contracts (`src/shared/types/location.ts`, `src/shared/types/booking.ts`), `resolveMediaUrl` (`src/shared/utils/media.ts`), catalog API (`src/shared/api/locationCatalog.ts`), `LocationFilterModal` (`src/shared/components/LocationFilterModal.tsx`), and `useFavoriteAction` (`src/shared/hooks/useFavoriteAction.ts`) in `src/shared/` so `location`, `map`, `booking`, and `user` share types, filters, and favourite redirection without cross-module coupling.
2. Upgrade `UC-03.1` filtering across `LocationListScreen` and `MapScreen`: remove dead `selectedRating` chips, add `guestCount`, `minArea`/`maxArea`, multi-select active `serviceIds` (`GET /services`), sync `initialFilters`, wire full filters into `MapScreen`, and display a non-blocking Vietnamese GPS permission-denied banner with `"Mở Cài đặt"` (`Linking.openSettings()`).
3. Upgrade `UC-03.2` across `LocationDetailScreen`, `ImageSwiper`, `LocationCard`, and `MapPreviewCard`: eliminate hardcoded `"5.0"`, `24` reviews, `"Nguyễn Văn Chủ"`, and `"Superhost"`; render real `averageRating` / `"Chưa có đánh giá"`, real host profile, room `quantity`, hourly/nightly rates, `minHours`, `bufferMinutes`, `resolveMediaUrl`, inline HTML5 video modal playback via `react-native-webview` (`Q-01=A`), anti-self-booking owner guard, and `404` unavailable view.
4. Add interactive `AvailabilityCheckerCard` (`UC-03.3`) on `LocationDetailScreen` supporting `NIGHTLY` & `HOURLY` modes, future date/time inputs, pre/post-check selectable `roomCount` (re-querying on change and clamping safely), `GET /booking/available-rooms` cost breakdown (`unitPrice`, `durationUnits`, `estimatedTotal`, 15% `depositAmount`), sold-out `0` blocking, and extracted Vietnamese errors (`extractApiErrorMessage`).
5. Fix `UC-03.4` & `UC-03.5` across Home/List/Map/Detail/Wishlist: redirect guest favourite taps directly to `Auth -> SignIn` with a brief Vietnamese reminder (`Q-02=A`) and zero unauthenticated API calls; clear session caches on logout; gate `WishlistScreen` on `isAuthenticated`, mark `isActive === false || isLocked === true` with `"Hiện không khả dụng"` + tap warning while keeping unfavourite enabled, and support `"Thử lại"` error retry + `"Khám phá ngay"` CTA.

## Technical Context

**Language/Version**: TypeScript 6, React 19, React Native 0.86, Expo ~57  
**Primary Dependencies**: `@react-navigation/native` 7, `@tanstack/react-query` 5, Zustand 5, Axios, `react-native-webview`, `expo-location`, `expo-secure-store`, `@expo/vector-icons`  
**Testing**: Jest + `jest-expo` + React Native Testing Library (`npm test`, `npm run test:e2e`, plus `LIVE_E2E=1` HTTP+MySQL suite) and `npm run typecheck` (`tsc --noEmit`)  
**Target Platform**: iOS & Android (`mobile-app`)  
**Project Type**: Mobile SPA (`src/modules/*`, `src/shared/*`, `e2e/`)  
**Constraints**: Preserve `screens -> hooks/stores/services -> shared` unidirectional dependencies (zero cross-module coupling between `map` and `location`); NEVER modify protected `package.json`, `app.json`, `tsconfig.json`, `.env*`, or `.gitignore`; `npm run typecheck` `0` errors.

## Constitution Check

- **Principle I (Feature-Modular Mobile Architecture)**: PASS — Shared types, `locationCatalog.ts`, `LocationFilterModal`, `media.ts`, and `useFavoriteAction` live in `src/shared/` so `map`, `location`, `booking`, and `user` never cross-import mutually coupled modules. Preserves all 4 bottom tabs (*Khám phá*, *Bản đồ*, *Yêu thích*, *Cá nhân*).
- **Principle II (Client-Only Auth Scope & Secure Token Storage)**: PASS — Guest favourite actions redirect to `Auth -> SignIn` (`aud = "client"`), and logout clears `isFavourite` query caches cleanly alongside `secureStorage.clearAllSessionData()`.
- **Principle III (Offline-Resilient QR Ticket & Real-Time Sync)**: PASS — Real-time `HOURLY`/`NIGHTLY` availability checker on `LocationDetailScreen` prepares accurate pricing and `roomCount` parameters ahead of booking/checkout without touching ticket security.
- **Principle IV (Mobile UX, Native Permissions & Type Safety)**: PASS — `useLocationMap` surfaces permission denial cleanly (`locationPermissionDenied`) with `Linking.openSettings()`, TanStack Query manages all server data (`enabled: isAuthenticated` on Wishlist), and `npm run typecheck` stays at `0` errors.
- **Principle V (Pragmatic Verification & Simplicity)**: PASS — Uses existing `react-native-webview` for inline HTML5 `<video controls playsinline>` (`Q-01=A`), reuses `extractApiErrorMessage` + `useAuthStore`, adds no packages to `package.json`, and verifies with unit, mocked E2E, and live HTTP+MySQL E2E suites.

## Project Structure

### Documentation (this feature)

```text
specs/003-uc03-mobile-location-discovery/
├── spec.md
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/uc03-mobile-ui.md
├── checklists/
│   ├── requirements.md
│   └── mobile-ux-and-contract.md
└── tasks.md
```

### Source Code (`d:\DATN\CODE\mobile-app`)

```text
src/
├── app/
│   └── navigation/types.ts (extend LocationBooking params with optional availability prefill)
├── shared/
│   ├── types/
│   │   ├── location.ts
│   │   └── booking.ts
│   ├── utils/media.ts
│   ├── api/locationCatalog.ts
│   ├── hooks/useFavoriteAction.ts
│   └── components/LocationFilterModal.tsx
├── modules/
│   ├── location/
│   │   ├── types.ts (re-export from @/shared/types/location)
│   │   ├── services/locationService.ts
│   │   ├── hooks/useLocationQueries.ts
│   │   ├── components/
│   │   │   ├── ImageSwiper.tsx (+ ImageSwiper.test.tsx)
│   │   │   ├── LocationCard.tsx (+ LocationCard.test.tsx)
│   │   │   ├── LocationFilterModal.tsx (re-export + test LocationFilterModal.test.tsx)
│   │   │   └── AvailabilityCheckerCard.tsx (+ AvailabilityCheckerCard.test.tsx)
│   │   └── screens/
│   │       ├── HomeScreen.tsx
│   │       ├── LocationListScreen.tsx (+ LocationListScreen.test.tsx)
│   │       └── LocationDetailScreen.tsx (+ LocationDetailScreen.test.tsx)
│   ├── map/
│   │   ├── services/mapService.ts
│   │   ├── utils/mapUtils.ts
│   │   ├── hooks/useMapQueries.ts, useLocationMap.ts (+ useLocationMap.test.ts)
│   │   ├── components/MapPreviewCard.tsx
│   │   └── screens/MapScreen.tsx (+ MapScreen.test.tsx)
│   └── user/
│       └── screens/WishlistScreen.tsx (+ WishlistScreen.test.tsx)
e2e/
├── uc03-location-discovery.e2e.test.tsx
└── uc03-live-fullstack.e2e.test.tsx
```

## Complexity Tracking

No constitution violations to justify.
