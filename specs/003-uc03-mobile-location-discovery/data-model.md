# Data Model & Client Types — UC-03 Mobile Location Discovery (`mobile-app`)

**Feature**: `003-uc03-mobile-location-discovery` | **Date**: 2026-12-18

## 1. Shared Location Contracts (`src/shared/types/location.ts`)

| Type / Interface | Field & Type | Notes |
| :--- | :--- | :--- |
| `GetLocationsQuery` | `serviceIds?: number[] \| string` | Serialized comma-separated (`"1,2"`) via `toLocationQueryParams` for `ALL` match |
| `LocationOwner` | `id: number`, `fullName: string \| null`, `phoneNumber: string \| null`, `avatarUrl?: string \| null` | Host identity shown on detail card & used in `owner.id === user.id` guard |
| `LocationListItem` | `reviewCount?: number`, `isActive?: boolean`, `isLocked?: boolean` | Reflects DB state on authenticated `isFavourite=true` for `"Hiện không khả dụng"` badge |
| `LocationDetail` | `quantity?: number`, `hourlyPrice?: number \| null`, `nightlyPrice?: number \| null`, `minHours?: number`, `bufferMinutes?: number`, `reviewCount?: number`, `isActive?: boolean`, `isLocked?: boolean`, `owner: LocationOwner \| null` | Aligned with `be-datn` `GET /locations/:id` |
| `ServiceCatalogItem` | `id: number`, `name: string`, `icon?: string \| null`, `isActive?: boolean` | Retrieved from `GET /services`; client keeps active items (`isActive !== false`) |
| `LocationRadiusSearchParam` | `lat: number`, `lng: number`, `radiusKm: number`, `page?: number`, `limit?: number`, `keyword?: string`, `locationTypeId?: number`, `guestCount?: number`, `minPrice?: number`, `maxPrice?: number`, `minArea?: number`, `maxArea?: number`, `serviceIds?: number[]`, `sortBy?: LocationSortBy`, `sortOrder?: LocationSortOrder` | Enables `MapScreen` to share full filters with `LocationListScreen` |
| `LocationFilterParams` | `page?: number`, `limit?: number`, `keyword?: string`, `locationTypeId?: number`, `minPrice?: number`, `maxPrice?: number`, `minArea?: number`, `maxArea?: number`, `guestCount?: number`, `serviceIds?: number[]`, `sortBy?: LocationSortBy`, `sortOrder?: LocationSortOrder`, `isFavourite?: boolean`, `lat?: number`, `lng?: number`, `radiusKm?: number` | Unified filter contract re-exported from `@/modules/location/types` |

## 2. Shared Booking Availability Contracts (`src/shared/types/booking.ts`)

| Type / Interface | Field & Type | Notes |
| :--- | :--- | :--- |
| `BookingType` | `"HOURLY" \| "NIGHTLY"` | Supported availability check modes in `UC-03.3` |
| `GetAvailableRoomsRequest` | `locationId: number \| string`, `bookingType?: BookingType`, `startDate?: string`, `endDate?: string`, `startTime?: string`, `endTime?: string`, `roomCount?: number` | `roomCount` defaults to `1` |
| `GetAvailableRoomsResponse` | `availableRooms: number`, `bookingType: BookingType`, `unitPrice: number`, `durationUnits: number`, `roomCount: number`, `estimatedTotal: number`, `depositAmount: number` | Matches `be-datn` `Q-03=A` (`depositAmount = Math.round(estimatedTotal * 0.15)`) |
