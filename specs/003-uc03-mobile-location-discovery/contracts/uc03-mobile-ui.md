# UI & Integration Contracts — UC-03 Mobile App (`mobile-app`)

**Feature**: `003-uc03-mobile-location-discovery` | **Date**: 2026-12-18

## 1. `UC-03.1`: Search, Filter Modal & Map Explorer (`LocationListScreen` & `MapScreen`)
- **API**: `GET /locations`, `GET /locations/location-types` (returns `LocationType[]`), `GET /services` (returns `ServiceCatalogItem[]` `{ id, name, icon?, isActive? }`; client filters `isActive !== false`).
- **Shared Layer**: `LocationFilterModal` (`src/shared/components/LocationFilterModal.tsx`), `locationCatalog.ts`, and `LocationFilterParams` eliminate `map` <-> `location` imports.
- **Filter Controls**: Type chips, price ranges, area ranges, guest count stepper (`guestCount`), multi-select active amenity chips (`serviceIds`), and sort options; syncs internal modal state with `initialFilters` on open and removes broken `selectedRating`.
- **`MapScreen`**: Exposes filter trigger alongside `radiusKm`, forwards full `LocationRadiusSearchParam`, and shows a non-blocking Vietnamese permission banner (`"Bạn đã từ chối quyền vị trí..."`) + `"Mở Cài đặt"` (`Linking.openSettings()`) when GPS permission is denied.

## 2. `UC-03.2`: Location Detail, Media & Self-Booking Guard (`LocationDetailScreen` & `ImageSwiper`)
- **API**: `GET /locations/:id`, `GET /locations/:id/related`.
- **Honest Data**: No `"5.0"`, `24` reviews, `"Nguyễn Văn Chủ"`, or `"Superhost"` defaults; renders `averageRating > 0 ? averageRating.toFixed(1) : "Chưa có đánh giá"`, omits or renders `(0 đánh giá)` safely when optional `reviewCount` is `undefined` (never `undefined` or hardcoded `24`), real `owner?.fullName`, `quantity` rooms, `hourlyPrice`, `nightlyPrice`, `minHours`, `bufferMinutes`, and `resolveMediaUrl` on relative paths.
- **Inline Video (`Q-01=A`)**: `ImageSwiper` detects `type.trim().toUpperCase() === "VIDEO"`, displays play indicator + `"Video"` badge, and opens an inline `Modal` backed by `WebView` HTML5 `<video controls playsinline autoplay>`.
- **Owner & 404 Guards**: `isOwner = owner.id === user.id` shows owner notice and disables self-booking; `404` / unavailable location renders `"Địa điểm hiện không khả dụng"` + `"Quay lại"`.

## 3. `UC-03.3`: Availability Checker (`AvailabilityCheckerCard` on `LocationDetailScreen`)
- **API**: `GET /booking/available-rooms` with `{ locationId, bookingType, startDate/endDate | startTime/endTime, roomCount }`.
- **UI**: `HOURLY` / `NIGHTLY` switch (`HOURLY` disabled if no `hourlyPrice`), future window inputs, `roomCount` stepper pre- & post-check (re-queries on change and clamps to `availableRooms` when exceeded), displays `availableRooms`, `unitPrice`, `durationUnits`, `estimatedTotal`, and 15% `depositAmount`, disables `"Đặt ngay"` when `availableRooms === 0 || isOwner`, and surfaces extracted errors via `extractApiErrorMessage`.

## 4. `UC-03.4` & `UC-03.5`: Favourites Toggle & Wishlist (`useFavoriteAction` & `WishlistScreen`)
- **Guest Tap (`Q-02=A`)**: Shows brief Vietnamese reminder and navigates directly to `Auth -> SignIn` with `0` unauthenticated API calls.
- **Authenticated Toggle**: Optimistically updates cached location lists, details, infinite queries, and map nearby queries; reverts and alerts via `extractApiErrorMessage` on error; logout clears cached `isFavourite` flags.
- **`WishlistScreen`**: Passes `enabled: isAuthenticated`; badges unavailable saved cards (`isActive === false || isLocked === true`) with `"Hiện không khả dụng"` while keeping heart toggle enabled; warns via `Alert.alert` instead of navigating when unavailable cards are tapped; shows `"Khám phá ngay"` empty CTA and `"Thử lại"` error retry.
