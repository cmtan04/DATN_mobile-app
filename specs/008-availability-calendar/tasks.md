---
description: "Task list for the room availability calendar"
---

# Tasks: Lịch số phòng trống ở trang chi tiết

**Input**: Design documents from `/specs/008-availability-calendar/`

**Prerequisites**: plan.md, spec.md, research.md, data-model.md, quickstart.md

**Tests**: Có, viết trước theo quy định của repo (TDD).

**Organization**: Chia theo user story để làm và kiểm tra riêng từng phần.

## Phase 1: Setup

- [X] T001 Chạy `npm run typecheck`, `npm test`, `npm run test:e2e` trên nhánh `008-availability-calendar` để ghi mốc ban đầu vào specs/008-availability-calendar/tasks.md (kiểu 0 lỗi; 275 test đơn vị qua; e2e 19 qua, 14 live bỏ qua)

---

## Phase 2: Foundational

**Purpose**: Phần tải số phòng và ô hiển thị mà mọi story đều cần

- [X] T002 Thêm hook `useRoomCounts(requests, enabled)` dùng `useQueries` và tùy chọn `staleTime` cho `useAvailableRooms` trong src/modules/booking/hooks/useBookingQueries.ts; giá trị trả về theo data-model.md `RoomCounts.count`
- [X] T003 [P] Tạo ô ngày/giờ kèm số phòng, nhãn đọc màn hình và các trạng thái (thường, đang chọn, trong kỳ, ngày trả, hết, ít phòng, chưa biết) trong src/modules/location/components/RoomCountCell.tsx

**Checkpoint**: Có số phòng và ô hiển thị

---

## Phase 3: User Story 1 - Chọn đêm còn phòng ngay trên trang chi tiết (Priority: P1) MVP

**Goal**: Dải 14 ngày có số phòng, chọn xong tự có giá

**Independent Test**: Chọn 3 đêm liền còn phòng và sang màn đặt phòng với đúng ngày

### Tests for User Story 1

- [X] T004 [P] [US1] Test quy tắc chọn đêm (ngày hết làm ngày trả, chọn lại, đêm chưa biết) trong src/modules/booking/utils/availabilitySelection.test.ts
- [X] T005 [P] [US1] Viết lại test chế độ đêm: số phòng từng ngày, tự báo giá, đổi số phòng, lỗi và thử lại, giá cũ không hiện, chủ nhà không đặt được, trong src/modules/location/components/AvailabilityCheckerCard.test.tsx

### Implementation for User Story 1

- [X] T006 [US1] Viết `pickNight` theo data-model.md `NightSelection.start` và data-model.md `NightSelection.end` trong src/modules/booking/utils/availabilitySelection.ts
- [X] T007 [US1] Thay ô ngày và nút kiểm tra bằng dải ngày và báo giá tự động trong src/modules/location/components/AvailabilityCheckerCard.tsx (cần T002, T003, T006)
- [X] T008 [US1] Đổi thao tác sang chạm ngày trong e2e/uc03-location-discovery.e2e.test.tsx và e2e/uc05-live-fullstack.e2e.test.tsx

**Checkpoint**: Đặt được theo đêm từ dải ngày

---

## Phase 4: User Story 2 - Xem số phòng trống cả tháng (Priority: P2)

**Goal**: Lịch tháng có số phòng dưới từng ngày

**Independent Test**: Chọn 2 đêm ở tháng sau, dải ngày chuyển tới đúng kỳ

### Tests for User Story 2

- [X] T009 [P] [US2] Test lịch tháng có số phòng, và không gọi số phòng khi thiếu `locationId`, trong src/modules/booking/components/DateRangeModal.test.tsx

### Implementation for User Story 2

- [X] T010 [US2] Thêm `locationId` tùy chọn, số phòng từng ngày và `pickNight` trong src/modules/booking/components/DateRangeModal.tsx
- [X] T011 [US2] Nối nút "Xem cả tháng" và chuyển dải ngày tới kỳ đã chọn trong src/modules/location/components/AvailabilityCheckerCard.tsx

**Checkpoint**: Chọn được kỳ xa hơn 14 ngày

---

## Phase 5: User Story 3 - Chọn giờ còn phòng (Priority: P2)

**Goal**: Lưới giờ 07:00–23:00 có số phòng

**Independent Test**: Chạm giờ đầu và giờ cuối, tổng tiền đúng số giờ

### Tests for User Story 3

- [X] T012 [P] [US3] Test quy tắc chọn giờ (số giờ tối thiểu, giờ sát 23:00, giờ hết phòng ở giữa, giờ đã qua) trong src/modules/booking/utils/availabilitySelection.test.ts
- [X] T013 [P] [US3] Viết lại test chế độ giờ trong src/modules/location/components/AvailabilityCheckerCard.test.tsx

### Implementation for User Story 3

- [X] T014 [US3] Viết `hourCounts` và `pickHour` theo data-model.md `HourSelection.start`, data-model.md `HourSelection.end` và data-model.md `HourSelection.isOpen` trong src/modules/booking/utils/availabilitySelection.ts
- [X] T015 [US3] Thay ba mốc giờ và nút tăng giảm giờ bằng lưới giờ trong src/modules/location/components/AvailabilityCheckerCard.tsx

**Checkpoint**: Cả hai hình thức thuê chọn được từ lịch

---

## Phase 6: Polish & Cross-Cutting Concerns

- [X] T016 Chạy lại toàn bộ kiểm tra tự động trong specs/008-availability-calendar/quickstart.md
- [X] T017 Kiểm tra trên máy ảo Android theo specs/008-availability-calendar/quickstart.md, chỉ xem, không tạo đơn
- [X] T018 [P] Cập nhật docs/task.md và docs/usecase-audit.md
- [ ] T019 Chạy e2e/uc05-live-fullstack.e2e.test.tsx và e2e/uc03-live-fullstack.e2e.test.tsx với backend thật, sau khi người dùng báo backend sửa xong

---

## Dependencies & Execution Order

- Phase 1 → Phase 2 → US1 → US2 và US3 → Phase 6.
- US2 và US3 đều sửa AvailabilityCheckerCard.tsx sau US1, nên làm lần lượt.
- T019 chờ backend; các việc khác không phụ thuộc nó.

## Parallel Example: User Story 1

```text
T004 trong availabilitySelection.test.ts
T005 trong AvailabilityCheckerCard.test.tsx
```

## Implementation Strategy

Làm US1 trước vì đã đặt được phòng từ lịch. Sau đó US2, rồi US3. Mỗi story một commit, test qua mới sang story kế.

---

## Phase 7: Convergence

- [X] T020 Giữ số phòng của các tháng đã xem để kỳ vắt qua hai tháng không chứa đêm đã hết per FR-004, US2/AC2 (partial)
- [X] T021 Không hiện và không cho đặt bằng giá cũ khi đang tải lại hoặc tải lại lỗi per FR-006 (partial)
- [X] T022 Màn đặt phòng luôn hỏi lại số phòng khi mở per FR-011 (partial)
- [X] T023 Khóa nút tăng khi số phòng đã bằng số còn trống per US1/AC6 (partial)
- [X] T024 Bỏ ngày hôm qua khỏi dải khi màn mở qua nửa đêm per FR-001 (partial)
- [X] T025 Không ghi "Hết" khi số giờ tối thiểu dài hơn khung 07:00–23:00 per FR-008 (partial)
- [X] T026 Test dùng lại số phòng trong 1 phút và tải lại sau khi đặt per FR-009 (partial)
