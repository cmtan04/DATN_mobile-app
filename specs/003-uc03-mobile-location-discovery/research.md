# Research & Technical Decisions — UC-03 Mobile App Location Discovery (`mobile-app`)

**Feature**: `003-uc03-mobile-location-discovery` | **Date**: 2026-12-18

## 1. Shared Filter, Catalog, Media & Favourite Action Placement (Constitution Principle I)
- **Decision**: Move consolidated types (`src/shared/types/location.ts`, `src/shared/types/booking.ts`), `resolveMediaUrl` (`src/shared/utils/media.ts`), catalog client (`src/shared/api/locationCatalog.ts`: `getLocationTypes`, `getServices` filtering `isActive !== false`, `normalizeServiceIds`, `toLocationQueryParams`), `LocationFilterModal` (`src/shared/components/LocationFilterModal.tsx`), and `useFavoriteAction` (`src/shared/hooks/useFavoriteAction.ts`) into `src/shared/`. Re-export `LocationFilterModal` and location types in `src/modules/location/` for backward compatibility.
- **Rationale**: Eliminates `mapService.ts -> @/modules/location/types` and `MapScreen.tsx -> @/modules/location/hooks/useLocationQueries` cross-module coupling (`Constitution I`), resolves `MOB-24` duplicated type definitions, and guarantees uniform `Q-02=A` guest behaviour across all tabs.

## 2. Inline Mobile Video Playback (`Q-01=A`) Without Protected `package.json` Edits
- **Decision**: `react-native-webview` (`^13.16.1`) is already installed in `package.json` and mocked cleanly in Jest setup/tests. Upgrade `ImageSwiper.tsx` to normalize `media.type?.trim().toUpperCase()`: for `"VIDEO"`, render a rich dark preview slide with Play icon + `"Video"` badge (`accessibilityLabel="Phát video"`), and tapping opens an in-app `Modal` hosting `WebView` with an escaped HTML5 `<video controls playsinline autoplay src="...">` snippet (using `resolveMediaUrl(media.url)`). No `package.json` or native plugin changes needed.
- **Alternatives considered**: `expo-video` (blocked by protected `package.json`), external browser `Linking.openURL` (rejected by `Q-01=A`).

## 3. Unified Explore + Map Filters (`MOB-13`, `MOB-23`) & GPS Permission Banner
- **Decision**:
  - Replace non-functional `selectedRating` chips in `LocationFilterModal` with active `serviceIds` multi-select amenity chips (`GET /services`), `guestCount` stepper (`>= 1`), area range presets (`minArea`/`maxArea`), price ranges, location types, and `sortBy`/`sortOrder`. Add `useEffect` syncing internal modal state whenever `visible` or `initialFilters` changes.
  - Reuse `LocationFilterModal` in `MapScreen` via a filter button in the floating controls, passing `showAreaAndSort` + `showAmenities` alongside `radiusKm`. Update `useLocationMap` + `useNearbyLocationsQuery` + `mapService.getNearbyLocations` to include `LocationRadiusSearchParam` filter fields (`keyword`, `locationTypeId`, `guestCount`, `minPrice`, `maxPrice`, `minArea`, `maxArea`, `serviceIds`, `sortBy`, `sortOrder`).
  - Expose `locationPermissionDenied` in `useLocationMap` whenever `Location.requestForegroundPermissionsAsync()` returns non-`"granted"`, rendering a non-blocking banner on `MapScreen` with `"Mở Cài đặt"` (`Linking.openSettings()`) while safely centering on `DEFAULT_MAP_CENTER`.

## 4. Honest Detail View & Anti-Self-Booking Guard (`MOB-20`, `MOB-22`)
- **Decision**:
  - Replace hardcoded `"5.0"`, `24`, `"Nguyễn Văn Chủ"`, and `"Superhost • Phản hồi 100%"` across `LocationDetailScreen`, `LocationCard`, and `MapPreviewCard` with honest data (`averageRating > 0 ? averageRating.toFixed(1) : "Chưa có đánh giá"`, `owner?.fullName || "Chưa cập nhật"`, `owner?.phoneNumber`, `owner?.avatarUrl` via `resolveMediaUrl`, `location.quantity` rooms, `hourlyPrice`, `nightlyPrice`, `minHours`, `bufferMinutes`).
  - Compute `isOwner = Boolean(user?.id && location?.owner?.id === user.id)` in `LocationDetailScreen`: when true, show an informative notice `"Bạn là chủ cơ sở này nên không thể tự đặt phòng."` and disable booking submission.
  - Handle `404` Axios errors (`isNotFound` or `isActive === false || isLocked === true`) in `LocationDetailScreen` with `"Địa điểm hiện không khả dụng"` + `"Quay lại"` button.

## 5. Interactive `AvailabilityCheckerCard` (`UC-03.3`, `MOB-03`)
- **Decision**: Extract `AvailabilityCheckerCard` under `src/modules/location/components/AvailabilityCheckerCard.tsx` (reusable & cleanly unit-tested). Supports `NIGHTLY` & `HOURLY` mode switch (disables `HOURLY` if `!(location.hourlyPrice && location.hourlyPrice > 0)`), reuses `DateRangeModal` for `NIGHTLY` and date + hour slot presets/selectors (respecting `minHours`) for `HOURLY`, provides pre- and post-check `roomCount` stepper (`min 1`), calls `bookingService.getAvailableRooms` (`GET /booking/available-rooms`) with `roomCount`, re-queries on `roomCount` change after check (clamping safely if `roomCount > availableRooms`), renders `availableRooms`, `unitPrice`, `durationUnits`, `estimatedTotal`, and 15% `depositAmount`, blocks `"Đặt ngay"` when `availableRooms === 0 || isOwner`, and surfaces errors via `extractApiErrorMessage`.

## 6. Guest Favourite Redirect (`Q-02=A`, `MOB-14`) & Wishlist Unavailable Handling (`UC-03.5`)
- **Decision**:
  - Centralize toggle handling in `useFavoriteAction`: when `!isAuthenticated`, show brief Vietnamese `Alert.alert` / reminder (`"Vui lòng đăng nhập để thêm địa điểm vào danh sách yêu thích."`) — or toast/status callback — and navigate immediately (`navigation.navigate("Auth", { screen: "SignIn" })`) with zero `POST /locations/:id/toggle-favourite` requests. Wait: on React Native (`Q-02=A`), calling `Alert.alert("Thông báo", "Vui lòng đăng nhập để lưu địa điểm yêu thích.")` (or setting status banner / toast) AND navigating immediately `navigate("Auth", { screen: "SignIn" })` satisfies both the brief reminder and immediate redirect without blocking behind a 2-button confirm dialog!
  - Update `WishlistScreen` to pass `{ enabled: isAuthenticated }` to `useInfiniteLocationsQuery({ isFavourite: true, limit: 10 }, { enabled: isAuthenticated })` and handle `isError` with `"Thử lại"`. Update `LocationCard` to render `<Text>Hiện không khả dụng</Text>` when `isActive === false || isLocked === true` (keeping heart button enabled), and warn in `WishlistScreen` with `Alert.alert` when tapping an unavailable favourite card instead of navigating.
