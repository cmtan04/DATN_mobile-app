# Mobile UX & Contract Requirements Checklist: UC-03 Mobile Discovery (`mobile-app`)

**Purpose**: Validate mobile UX, offline/permission degradation, and cross-repo contract completeness before implementation  
**Created**: 2026-12-18  
**Feature**: [spec.md](file:///d:/DATN/CODE/mobile-app/specs/003-uc03-mobile-location-discovery/spec.md)  
**Ownership**: `[x]` marks verified requirements quality; does not indicate implementation completion.

## Filtering & Map Permissions

- [x] CHK001 Are all non-functional filter controls (dead rating filter chips) replaced or mapped cleanly to real backend filter criteria (`locationTypeId`, `guestCount`, price, area, multi-select `serviceIds`, `sortBy`/`sortOrder`)? [Completeness, Spec §FR-001]
- [x] CHK002 Is filter state synchronization specified when reopening the mobile filter modal from `LocationListScreen` and `MapScreen`? [Clarity, Spec §US1]
- [x] CHK003 Is graceful fallback behavior defined when device location permission is denied (`DEFAULT_MAP_CENTER`, non-blocking banner, `"Mở Cài đặt"` action)? [Edge Cases, Spec §FR-001]

## Location Detail, Video & Owner Guard

- [x] CHK004 Are all placeholder fallback values (`"5.0"`, `24` reviews, `"Nguyễn Văn Chủ"`, `"Superhost"`) explicitly prohibited and replaced with honest server or empty states (`"Chưa có đánh giá"`)? [Consistency, Spec §FR-002]
- [x] CHK005 Is inline in-app playback for `"VIDEO"` media specified without adding unauthorized native dependencies (`Q-01=A`)? [Completeness, Spec §FR-002]
- [x] CHK006 Are both the anti-self-booking guard (`owner.id === user.id`) and `404` / unavailable stay screen explicitly defined? [Completeness, Spec §FR-002]

## Availability Checker & Cost Estimate

- [x] CHK007 Are pre- and post-check `roomCount` selection, `HOURLY`/`NIGHTLY` mode rules, server-calculated total + 15% `depositAmount`, and sold-out `0` disable states specified? [Completeness, Spec §FR-003]

## Favourites & Wishlist

- [x] CHK008 Is unauthenticated guest favourite behavior explicitly aligned (`Q-02=A`: brief reminder + direct navigation to `SignIn`, zero unauthenticated API requests)? [Clarity, Spec §FR-004]
- [x] CHK009 Is `WishlistScreen` query gating (`enabled: isAuthenticated`) and unavailable saved location behavior (`"Hiện không khả dụng"` badge, tap warning, enabled unfavourite, `"Thử lại"`, `"Khám phá ngay"`) specified? [Coverage, Spec §FR-005]
- [x] CHK010 Is cross-session `isFavourite` cache cleanup required upon logout or account switch? [Consistency, Spec §Edge Cases]
