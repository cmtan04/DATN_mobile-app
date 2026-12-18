# Feature Specification: UC-03 Mobile App Location Discovery, Detail, Availability & Favourites

**Feature Branch**: `003-uc03-mobile-location-discovery`  
**Created**: 2026-12-18  
**Status**: Draft  
**Input**: User description: "Triển khai và nghiệm thu nhóm UC-03 (`UC-03.1`–`UC-03.5`: Tìm kiếm & lọc địa điểm, Xem chi tiết địa điểm, Kiểm tra lịch phòng trống theo giờ/đêm, Lưu/bỏ lưu địa điểm yêu thích, Xem danh sách địa điểm yêu thích) cho `mobile-app` theo SRS Tuần 4 §4.3, `docs/usecase-audit.md`, `docs/gap-analysis.md` (`MOB-03`, `MOB-13`, `MOB-14`, `MOB-20`, `MOB-21`, `MOB-22`, `MOB-23`) và hợp đồng `be-datn` UC-03."

## Clarifications

### Session 2026-12-18

- Q: How should location detail video items play inside the mobile gallery carousel? (Q-01) → A: Play video directly inside the app via an inline video player card/modal without requiring external apps or new third-party dependencies.
- Q: What should happen when an unauthenticated guest taps the favourite heart icon on Home, Explore, Map, or Location Detail? (Q-02) → A: Show a brief Vietnamese login reminder and navigate directly to the Sign-In screen, preventing unauthenticated favourite submissions.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Search and Filter Locations Across Home, Explore & Map (Priority: P1)

Customers browsing Mobile App tabs (*Khám phá*, *Bản đồ*) can search locations by accent-insensitive keyword and filter by location type, guest count, price range, area range, multi-select amenities (`ALL` match), sort order, and map search radius, with full synchronization between filter controls and results and clear guidance when location permission is denied on the map tab.

**Why this priority**: Customers on mobile rely on fast, accurate search and filtering from Explore and Map tabs; currently broken rating filter chips, missing amenities/capacity/area filters, missing map type/price filters, and silent GPS fallback block discovery.

**Independent Test**: Can be fully tested by applying keyword, type, capacity, area, price, sorting, and multi-select amenity filters on the Explore and Map tabs, reopening filter modals to verify synchronized criteria, and denying GPS permission on Map to verify the non-blocking banner with Settings shortcut.

**Acceptance Scenarios**:

1. **Given** a customer filtering on the Explore screen, **When** the customer selects location type, guest capacity, price range, area range, sort order, or multiple amenities, and reopens the filter sheet, **Then** the filter controls initialize from active criteria (removing non-functional rating filter controls) and display matching active, unlocked locations (`ALL` selected amenities).
2. **Given** a customer on the Map explorer tab, **When** the customer searches an address or selects location type, price range, guest capacity, amenities, and radius, **Then** matching nearby active unlocked locations render cleanly on the map and preview card.
3. **Given** a customer who denies browser/device location permission when opening the Map tab, **When** location lookup fails or is denied, **Then** the map centers safely on the default city while displaying a non-blocking Vietnamese notice banner with an option to open system Settings.
4. **Given** empty results or a search failure, **When** results load, **Then** empty results show guidance to adjust filters and failed requests show a clear Vietnamese message with a `"Thử lại"` action.

---

### User Story 2 - View Accurate Location Details, Real Host Info, Media & Anti-Self-Booking Guard (Priority: P1)

Customers opening a location detail screen see real server data (removing hardcoded placeholder ratings, review counts, and owner labels), including real average rating or `"Chưa có đánh giá"`, actual host profile, room quantity, hourly and nightly pricing tiers, minimum hours, buffer minutes, amenities, interactive map preview, share link feedback, related stays, self-booking guard when viewing one's own property, unavailable state on missing/inactive/locked stays, and video media playback.

**Why this priority**: Hardcoded fake host names/ratings (`"5.0"`, `24`, `"Nguyễn Văn Chủ"`, `"Superhost"`) and missing hourly pricing or video support mislead customers and conflict with real backend records.

**Independent Test**: Can be fully tested by opening an active unlocked location with images, video media, zero vs non-zero ratings, and real owner info (as both guest/customer and as the property's owner), sharing the link, and opening a `404` paused/locked location.

**Acceptance Scenarios**:

1. **Given** an active unlocked location, **When** a customer opens its detail screen, **Then** real average rating (or `"Chưa có đánh giá"` when zero), real host identity, available room count, hourly and nightly rates, minimum rental hours, buffer time, amenities, and normalized media render without hardcoded placeholder values.
2. **Given** a location with video media, **When** viewed in the gallery carousel, **Then** customers see a playable video indicator and can play the video inline inside the app without leaving the application.
3. **Given** the signed-in user is the owner of the viewed location, **When** viewing the detail screen, **Then** booking controls display a clear Vietnamese notice explaining owners cannot book their own location and block self-booking.
4. **Given** a missing, paused, or locked location, **When** opening its detail screen, **Then** an unavailable Vietnamese state and back-to-discovery action appear cleanly.

---

### User Story 3 - Check Real-Time Room Availability and Cost Breakdown on Detail Screen (Priority: P1)

Directly on a location's detail screen, customers can switch between hourly and nightly rental modes, pick valid future dates/times and desired room count (default `1`), check real-time remaining rooms, view server-calculated unit price, duration units, estimated total, and 15% deposit estimate, and see clear Vietnamese feedback when sold out or invalid.

**Why this priority**: Currently the detail screen has no availability checker at all and the booking flow only checks nightly stays; customers need upfront hourly/nightly availability and deposit estimates before entering checkout.

**Independent Test**: Can be fully tested on the location detail screen by running `HOURLY` and `NIGHTLY` checks with selectable `roomCount`, adjusting `roomCount` after check, verifying server totals/15% deposit, verifying sold-out `0` blocking, and verifying Vietnamese error messages on invalid/sub-`minHours` windows.

**Acceptance Scenarios**:

1. **Given** an active unlocked location and valid future hourly or nightly selections plus desired room count (selectable before checking and updated on change), **When** the customer checks availability, **Then** the screen shows remaining rooms, unit price, duration units, estimated total, and 15% deposit matching the calculated server breakdown.
2. **Given** a window returning zero remaining rooms, **When** availability is checked, **Then** sold-out status is displayed and proceeding to booking is disabled for that window.
3. **Given** a past time, inverted window, unsupported hourly mode, or duration shorter than the minimum hours, **When** checked, **Then** a clear Vietnamese validation or error message appears without technical jargon.

---

### User Story 4 - Save or Remove Favourite Location Across Mobile Screens (Priority: P2)

Signed-in customers can toggle the favourite heart icon from Home, Explore list, Map preview, Location Detail, and Wishlist screens with immediate UI feedback, error rollback with Vietnamese toast/alert feedback, and cache cleanup on logout/account switch, while unauthenticated visitors receive a brief Vietnamese login reminder and are navigated directly to Sign-In.

**Why this priority**: Currently guest favourite taps fail silently by calling protected endpoints without authentication, and server errors fail without user feedback.

**Independent Test**: Can be fully tested by toggling favourites across screens as a signed-in customer (including `404`/network error rollback) and tapping favourite while signed out.

**Acceptance Scenarios**:

1. **Given** an authenticated customer, **When** tapping the heart button on an active unlocked location across Home, List, Map, or Detail, **Then** the saved state syncs across views and persists on the server.
2. **Given** an unauthenticated visitor tapping the heart button, **When** the tap occurs, **Then** the app skips favourite submission, displays a brief Vietnamese login reminder, and navigates directly to the Sign-In screen.
3. **Given** a failed toggle request (such as on a newly deactivated stay or network failure), **When** the error returns, **Then** optimistic interface state rolls back and displays a clear Vietnamese error message.

---

### User Story 5 - Browse Personal Wishlist Including Unavailable Stays (Priority: P2)

Signed-in customers opening the *Yêu thích* tab see their saved stays (skipping personal queries when signed out), clearly spot saved locations that were paused or administrator-locked (`"Hiện không khả dụng"`), unfavourite them, recover from load failures in Vietnamese, or jump back to discovery when empty.

**Why this priority**: Previously saved locations can later become paused or locked on the server; flagging them clearly while allowing removal prevents broken booking journeys.

**Independent Test**: Can be fully tested by opening Wishlist while signed out vs signed in with active and paused/locked saved items, tapping an unavailable card, unfavouriting it, triggering error retry `"Thử lại"`, and tapping the empty-state discovery button `"Khám phá ngay"`.

**Acceptance Scenarios**:

1. **Given** an unauthenticated visitor on the Wishlist tab, **When** the screen renders, **Then** no authenticated favourites request is fired and a clean login prompt + explore button is shown.
2. **Given** an authenticated customer whose saved locations include active and inactive/locked items, **When** Wishlist loads, **Then** unavailable items display an `"Hiện không khả dụng"` badge, remain unfavouritable, and warn in Vietnamese instead of opening booking when tapped.
3. **Given** zero saved locations or a load failure, **When** the screen updates, **Then** empty state offers `"Khám phá ngay"` navigation and error state shows a Vietnamese error with `"Thử lại"`.

---

### Edge Cases

- What happens when a customer logs out or switches accounts while locations or favourites are cached? Cached personal favourite state and authenticated lists are cleared immediately so another account's favourites never appear.
- What happens when media paths are relative locations or case-varied media types? Media locations are normalized consistently against the service origin, and image/video media types are recognized regardless of uppercase or lowercase formatting.
- What happens when a location supports only nightly bookings without an hourly rate? Hourly mode in the availability checker is disabled with an explanatory label and defaults safely to nightly stays.
- What happens when the customer denies GPS permission on Map and later grants it? The fallback notice informs cleanly without crashing or looping permission prompts, and the user can still search addresses or pick any location manually.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: System MUST support complete `UC-03.1` discovery filtering across Explore and Map tabs—accent-insensitive keyword, location type, guest capacity, price range, area range, multi-select active amenities (all selected matching), sorting, map radius, filter state synchronization on reopen, and non-blocking Vietnamese location permission-denied guidance with a Settings action.
- **FR-002**: System MUST render accurate `UC-03.2` location details without hardcoded placeholder ratings (`5.0`), fake review counts (`24`), or hardcoded host/Superhost labels—normalizing relative media paths and image/video types, providing inline in-app video playback, displaying real host details, room quantity, hourly/nightly pricing rules, share confirmation, self-booking owner guard, and an unavailable state when missing or deactivated.
- **FR-003**: System MUST provide an interactive `UC-03.3` hourly and nightly availability checker on the location detail screen accepting desired room count (defaulting to 1) before and after checking, displaying remaining rooms, unit price, duration units, estimated total, and 15% deposit, disabling booking when zero rooms remain or when viewer is owner, and showing clear Vietnamese error messages.
- **FR-004**: System MUST handle `UC-03.4` favourite toggling across Home, Explore List, Map Preview, Detail, and Wishlist screens with optimistic sync, failure rollback with Vietnamese error feedback, logout session cleanup, and direct Sign-In navigation with a brief Vietnamese reminder for unauthenticated guests (`Q-02=A`).
- **FR-005**: System MUST protect `UC-03.5` personal Wishlist behind authentication, mark saved paused or locked locations with `"Hiện không khả dụng"` while keeping unfavourite enabled and warning on tap, show an empty-state `"Khám phá ngay"` call-to-action, and render `"Thử lại"` on load failures.
- **FR-006**: System MUST keep all visible UC-03 labels, badges, empty states, and extracted error messages in consistent accented Vietnamese without raw technical error text.

### Key Entities

- **Public Location Summary**: Listing card item containing identifier, title, pricing, area, guest capacity, average rating, favourite status, active/lock flags, coordinates, type metadata, and thumbnail media.
- **Location Detail**: Full public stay record with room quantity, hourly/nightly pricing rules (`minHours`, `bufferMinutes`), owner identity, ordered media gallery, active amenities, and real review aggregate metrics.
- **Amenity Service**: Filterable facility option (`id`, `name`, `icon`, `isActive`) used in list/map filters.
- **Availability Estimate**: Real-time check result (`availableRooms`, rental mode, unit price, duration units, `roomCount`, estimated total, 15% deposit amount).

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Customers can apply keyword, type, guest capacity, area, price, sorting, multi-select amenities, and radius filters on Explore and Map tabs, with 100% synchronization between filter modal inputs and displayed locations and clear recovery on GPS denial.
- **SC-002**: 100% of location detail views display real server data with zero hardcoded placeholder ratings/hosts, support inline in-app video playback without external redirects, block self-booking by owners, and present a clear unavailable view for missing, paused, or locked stays.
- **SC-003**: Availability checks on location detail accurately switch between hourly and nightly modes, display remaining rooms, total cost, and 15% deposit for chosen room counts, and disable reservations at zero available rooms.
- **SC-004**: Unauthenticated favourite taps show a brief Vietnamese reminder and navigate directly to Sign-In without submitting favourite mutations (`Q-02=A`), while signed-in Wishlist clearly badges unavailable stays (`"Hiện không khả dụng"`), warns on tap, allows removal, and recovers cleanly from empty or error states.

## Assumptions

- Backend UC-03 services are finalized with all-selected amenities matching, retention of previously saved unavailable favourites with status flags while still allowing unfavouriting, and server calculation of room availability, duration units, estimated total, and 15% deposit.
- Guest Wishlist data loading remains skipped while signed out so unauthenticated visitors never trigger protected requests.

## Decision log

| ID | Type | Content | Decision / Assumption | Status | Source | Impact |
|---|---|---|---|---|---|---|
| Q-01 | GAP | Mobile video playback experience in location detail gallery | Option A: Play video inline inside the app using an in-app player card/modal without external apps or extra packages | RESOLVED | User (`Q-01=A`) | US2, FR-002, SC-002 |
| Q-02 | GAP | Guest favourite tap handling across Home, List, Map & Detail | Option A: Show a brief Vietnamese login reminder and navigate directly to Sign-In without submitting unauthenticated requests | RESOLVED | User (`Q-02=A`) | US4, FR-004, SC-004 |
