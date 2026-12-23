# Tasks: Nút đánh dấu tất cả thông báo là đã đọc

**Input**: Design documents from `/specs/009-mark-all-read/`

**Prerequisites**: [plan.md](plan.md), [spec.md](spec.md), [research.md](research.md), [data-model.md](data-model.md), [contracts/mark-all-read.md](contracts/mark-all-read.md)

**Tests**: Viết test trước, thấy thất bại, rồi mới viết code. Giữ và commit test.

## Phase 1: Setup

- [X] T001 Chạy các lệnh trong `specs/009-mark-all-read/quickstart.md` làm mốc

## Phase 2: Foundational

- [X] T002 Thêm ca thất bại vào `src/modules/user/hooks/useMarkAllNotificationsRead.test.tsx`: áp dụng sau xác nhận, giữ nguyên khi lỗi hoặc phản hồi sai, mục đến sau vẫn chưa đọc, bỏ kết quả và lỗi của phiên cũ (FR-002, FR-003, FR-006; kịch bản 1, 4, 6, 9)
- [X] T003 Thêm lời gọi API vào `src/modules/user/services/userService.ts` và `useMarkAllNotificationsRead` vào `src/modules/user/hooks/useUserQueries.ts` theo R1, R2, `data-model.md` và kiểm tra phản hồi ở `contracts/mark-all-read.md`

## Phase 3: User Story 1 - Đọc hết bằng một nút (P1) 🎯 MVP

**Independent Test**: Kịch bản 1, 2, 3, 7 trong [quickstart.md](quickstart.md).

- [X] T004 [US1] Thêm ca thất bại vào `src/modules/user/screens/NotificationsScreen.test.tsx` cho kịch bản 1, 2, 3, 7, 10, tìm nút theo vai trò và nhãn (FR-001, FR-002, FR-007).
- [X] T005 [US1] Thêm nút vào `src/modules/user/screens/NotificationsScreen.tsx` theo R3, R4 (FR-001, FR-007)
- [X] T006 [P] [US1] Thêm API vào `src/shared/services/mock/mobileMockAdapter.ts` cho chế độ dữ liệu mẫu, kèm ca kiểm tra (FR-009)

## Phase 4: User Story 2 - Biết khi thao tác không thành công (P2)

**Independent Test**: Kịch bản 4, 5 trong [quickstart.md](quickstart.md).

- [X] T007 [US2] Thêm ca thất bại vào `src/modules/user/screens/NotificationsScreen.test.tsx` cho kịch bản 4, 5, gồm hai lần bấm liền nhau, và lỗi đến sau khi đổi phiên (FR-004, FR-005, FR-006)
- [X] T008 [US2] Báo lỗi và chặn bấm lặp trong `src/modules/user/screens/NotificationsScreen.tsx` theo R4 (FR-004, FR-005, FR-006)

## Phase 5: Polish

- [X] T009 [P] Thêm luồng bấm nút, lỗi rồi bấm lại vào `e2e/uc02-notifications.e2e.test.tsx`
- [X] T010 [P] Thêm kịch bản 8 vào `e2e/uc02-live-fullstack.e2e.test.tsx` và chạy với backend thật (SC-001)
- [X] T011 Chạy toàn bộ [quickstart.md](quickstart.md), gồm mọi test thông báo cũ (FR-008, SC-003)
- [X] T012 Cập nhật `docs/task.md` (kết quả và phần còn lại) và `docs/usecase-audit.md` (UC-02.2)

## Dependencies

- T001 → T002 → T003 → T004 → T005 → T007 → T008 → T011 → T012. T011 chờ cả T006, T009, T010.
- T006 sau T003. T009, T010 sau T008.

## Parallel Opportunities

T006 độc lập với T004, T005. T009 và T010 sửa file khác nhau.

## Implementation Strategy

Làm hết cả hai story rồi mới phát hành. Một commit code kèm test, một commit tài liệu.
