---

description: "Task list for customer API sync"
---

# Tasks: Đồng bộ API khách hàng mới

**Input**: Design documents from `/specs/007-customer-api-sync/`

**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/customer-api.md

**Tests**: Bắt buộc theo `AGENTS.md`. Viết test trước, thấy test lỗi rồi mới viết code. Giữ lại mọi test.

**Organization**: Theo câu chuyện người dùng. Mỗi pha kết thúc bằng typecheck, test liên quan và một hoặc vài commit nhỏ.

## Phase 1: Setup

- [X] T001 Ghi lại kết quả nền (typecheck, unit, E2E giả lập) và xác nhận `be-datn` build được bản có spec 015, theo specs/007-customer-api-sync/quickstart.md

## Phase 2: Foundational

- [X] T002 [P] Thêm kiểu mới vào src/shared/types/booking.ts, src/shared/types/payment.ts, src/shared/types/location.ts và src/shared/types/auth.ts theo data-model.md: `Bank.bin`, `Bank.name`, `UserBookingItem.status`, `UserBookingItem.refundStatus`, `UserBookingItem.noShowState`, `BookingTicketResponse.owner`, `BookingTicketResponse.contactOpensAt`, `LocationType.isActive`
- [X] T003 [P] Viết test rồi viết `formatVnDateTime`, `formatVnTimeRange` trong src/shared/utils/vnTime.ts và src/shared/utils/vnTime.test.ts, gồm trường hợp qua nửa đêm và giá trị rỗng hoặc sai
- [X] T004 Viết test lưu vé bằng `ticketCache.save` rồi đăng xuất trong src/shared/services/secureStore.test.ts, sau đó xóa cả khóa cũ và khóa v2 trong src/shared/services/secureStore.ts (FR-013)

**Checkpoint**: Nền xong; các câu chuyện làm được độc lập.

## Phase 3: User Story 1 - Nhận lại tiền cọc đúng tài khoản (Priority: P1) 🎯 MVP

**Goal**: Hủy đơn bằng ngân hàng trong danh sách, theo dõi và sửa tài khoản nhận tiền.

**Independent Test**: Kịch bản live 1 và 2 trong quickstart.md.

### Tests for User Story 1

- [X] T005 [P] [US1] Test nhãn trạng thái, lọc ngân hàng không dấu, kiểm tra tài khoản, liên kết Zalo và thông điệp 429 trong src/modules/booking/utils/refundUtils.test.ts
- [X] T006 [P] [US1] Test form: chọn ngân hàng, lỗi tải và thử lại, thiếu thông tin, chặn gửi trùng, 404/409 gọi `onChanged` và đóng form, lỗi khác giữ form, không ghi số tài khoản ra console (FR-018) trong src/modules/booking/components/RefundAccountModal.test.tsx
- [X] T007 [P] [US1] Test hủy đơn gửi `bankBin` không gửi `bankName`, hiện lý do từ chối, Zalo và việc quản trị viên hủy; gửi từ trang 2 và từ chi tiết thì danh sách được làm mới (FR-017); hủy gặp 400 thì làm mới danh sách mà giữ form; thay chỗ tìm ô gõ tên ngân hàng cũ, trong src/modules/user/screens/MyBookingsScreen.test.tsx

### Implementation for User Story 1

- [X] T008 [US1] Viết src/modules/booking/utils/refundUtils.ts: nhãn theo data-model.md `UserBookingItem.refundStatus`; ràng buộc theo data-model.md `RefundAccount.bankBin`, data-model.md `RefundAccount.accountNumber`, data-model.md `RefundAccount.accountHolder`
- [X] T009 [US1] Thêm `getBanks`, `updateRefundAccount` vào src/modules/payment/services/paymentService.ts và `useBanks`, `useUpdateRefundAccount` vào src/modules/payment/hooks/usePaymentQueries.ts
- [X] T010 [US1] Viết src/modules/booking/components/RefundAccountFields.tsx: danh sách ngân hàng có tìm kiếm ngay trong form, số tài khoản, tên chủ tài khoản, nhãn trình đọc màn hình
- [X] T011 [US1] Viết src/modules/booking/components/RefundAccountModal.tsx, gọi `onChanged` khi thành công hoặc gặp 404, 409 theo research.md
- [X] T012 [US1] Viết src/modules/booking/components/BookingOutcomeNotice.tsx: trạng thái hoàn, quản trị viên hủy, và data-model.md `UserBookingItem.refundBankUpdateReason`, data-model.md `UserBookingItem.refundRejectReason`, data-model.md `UserBookingItem.supportZalo`, data-model.md `UserBookingItem.cancelReason`
- [X] T013 [US1] Nối vào src/modules/user/screens/MyBookingsScreen.tsx: form hủy cuộn được, nút cập nhật tài khoản ở thẻ và chi tiết, chặn gửi trùng; viết `refreshBookings` theo research.md và dùng cho mọi thao tác; đóng chi tiết trước khi mở form

**Checkpoint**: US1 dùng được độc lập.

## Phase 4: User Story 2 - Phản hồi khi bị ghi nhận không đến (Priority: P1)

**Goal**: Khách thấy trạng thái, hạn phản hồi và gửi được "Tôi đã đến".

**Independent Test**: Kịch bản live 3 trong quickstart.md.

### Tests for User Story 2

- [X] T014 [P] [US2] Test form phản hồi: ghi chú rỗng, tối đa 500 ký tự, gửi trùng, 404/409 gọi `onChanged` và đóng form trong src/modules/booking/components/ArrivalClaimModal.test.tsx
- [X] T015 [P] [US2] Test bộ lọc, nhãn ba bước, hạn phản hồi và nút theo `canClaimArrival` trong src/modules/user/screens/MyBookingsScreen.test.tsx

### Implementation for User Story 2

- [X] T016 [US2] Thêm `claimArrival` vào src/modules/booking/services/bookingService.ts và `useClaimArrival` vào src/modules/booking/hooks/useBookingQueries.ts
- [X] T017 [US2] Viết src/modules/booking/components/ArrivalClaimModal.tsx theo data-model.md `ArrivalClaim.note`
- [X] T018 [US2] Thêm nhãn data-model.md `UserBookingItem.noShowState` và data-model.md `UserBookingItem.guestDeadline` vào src/modules/booking/components/BookingOutcomeNotice.tsx; thêm bộ lọc, nhãn trạng thái 6 và nút "Tôi đã đến" vào src/modules/user/screens/MyBookingsScreen.tsx, dùng `refreshBookings` và đóng chi tiết trước khi mở form

**Checkpoint**: US1 và US2 cùng chạy.

## Phase 5: User Story 3 - Hỏi chủ phòng trước khi đặt (Priority: P2)

**Goal**: Đọc và gửi câu hỏi ở trang địa điểm.

**Independent Test**: Kịch bản live 4 trong quickstart.md.

### Tests for User Story 3

- [X] T019 [P] [US3] Test khách vãng lai, gửi thành công, giữ nội dung khi lỗi, câu đang chờ, tải thêm, chặn gửi trùng, lỗi tải, chủ địa điểm trong src/modules/location/components/LocationQuestionsSection.test.tsx
- [X] T020 [P] [US3] Sửa test trang địa điểm: không còn số điện thoại, có ghi chú 72 giờ và mục hỏi đáp, thêm `QueryClientProvider`, trong src/modules/location/screens/LocationDetailScreen.test.tsx; thêm API hỏi đáp giả vào e2e/uc03-location-discovery.e2e.test.tsx

### Implementation for User Story 3

- [X] T021 [US3] Viết src/modules/location/services/questionService.ts và src/modules/location/hooks/useQuestionQueries.ts, khóa cache gồm địa điểm và người dùng
- [X] T022 [US3] Viết src/modules/location/components/LocationQuestionsSection.tsx theo data-model.md `LocationQuestion.content`, data-model.md `LocationQuestion.answer`, data-model.md `LocationQuestion.answeredAt`, data-model.md `LocationQuestion.asker`
- [X] T023 [US3] Gắn mục hỏi đáp, bỏ số điện thoại, thêm ghi chú 72 giờ ở src/modules/location/screens/LocationDetailScreen.tsx; bỏ `LocationOwner.phoneNumber` ở src/shared/types/location.ts và dữ liệu giả liên quan

**Checkpoint**: Hỏi đáp dùng được độc lập.

## Phase 6: User Story 4 - Liên hệ chủ phòng khi sắp nhận phòng (Priority: P2)

**Goal**: Vé hiện số và nút gọi đúng lúc, kể cả ngoại tuyến.

**Independent Test**: Kịch bản live 5 trong quickstart.md.

### Tests for User Story 4

- [X] T024 [P] [US4] Test `hostContactOf` theo thứ tự trạng thái ở research.md (chưa mở, đã mở, thiếu số, đã kết thúc, vé cũ, ngoại tuyến cần mạng, ngoại tuyến sau giờ trả phòng, đã nhận phòng) và `ticketCache.remove` trong tệp mới src/modules/booking/utils/ticketUtils.test.ts
- [X] T025 [P] [US4] Test phần liên hệ, nút gọi, xóa vé đã lưu khi máy chủ trả 400/403/404 trong src/modules/booking/screens/BookingTicketScreen.test.tsx, thêm `remove` vào `ticketCache` giả

### Implementation for User Story 4

- [X] T026 [US4] Viết `ticketStayEnd`, `hostContactOf`, `ticketCache.remove` trong src/modules/booking/utils/ticketUtils.ts theo data-model.md `BookingTicketResponse.owner`, data-model.md `BookingTicketResponse.contactOpensAt`
- [X] T027 [US4] Viết src/modules/booking/components/TicketHostContact.tsx và gắn vào src/modules/booking/screens/BookingTicketScreen.tsx
- [X] T028 [US4] Xóa vé đã lưu sau khi hủy đơn thành công, kể cả nhánh 502, ở src/modules/user/screens/MyBookingsScreen.tsx

**Checkpoint**: Không số nào hiện ngoài khoảng cho phép.

## Phase 7: User Story 5 - Thông báo và danh sách khớp với hệ thống (Priority: P3)

**Goal**: Nhãn, màn đích, loại hình đã tắt và giờ của đơn theo giờ.

**Independent Test**: Chạy test của pha này; E2E giả lập `uc02` vẫn đạt.

### Tests for User Story 5

- [X] T029 [P] [US5] Test bảng nhãn và màn đích theo data-model.md trong src/modules/user/utils/notificationUtils.test.ts và src/shared/utils/notificationNavigation.test.ts; thay ca `PAYMENT_SUCCEEDED` thiếu mã đơn theo C-02
- [X] T030 [P] [US5] Test chạm thông báo: đã đọc và chưa đọc, có và không có màn đích, làm mới đơn, `MyBookings` đang mở sẵn, trong src/modules/user/screens/NotificationsScreen.test.tsx và src/shared/hooks/usePushNotifications.test.tsx; test `refreshedAt` mới xóa các trang đã tải và đóng chi tiết trong src/modules/user/screens/MyBookingsScreen.test.tsx; sửa e2e/uc02-notifications.e2e.test.tsx để kiểm màn đích rồi quay lại trước lần chạm sau
- [X] T031 [P] [US5] Test ẩn loại hình đã tắt trong tệp mới src/shared/api/locationCatalog.test.ts
- [X] T032 [P] [US5] Test giờ của đơn theo giờ trong src/modules/user/screens/MyBookingsScreen.test.tsx và src/modules/booking/screens/BookingTicketScreen.test.tsx

### Implementation for User Story 5

- [X] T033 [US5] Cập nhật src/modules/user/utils/notificationUtils.ts, src/shared/utils/notificationNavigation.ts, src/modules/user/screens/NotificationsScreen.tsx và src/shared/hooks/usePushNotifications.ts; chạm thông báo thì làm mới `bookingKeys.myBookingsRoot()` và truyền `refreshedAt` khai báo ở src/app/navigation/types.ts; src/modules/user/screens/MyBookingsScreen.tsx gọi `refreshBookings` khi giá trị này đổi
- [X] T034 [US5] Lọc data-model.md `LocationType.isActive` trong src/shared/api/locationCatalog.ts
- [X] T035 [US5] Hiện giờ của đơn theo giờ bằng `formatVnTimeRange` ở src/modules/user/screens/MyBookingsScreen.tsx và src/modules/booking/screens/BookingTicketScreen.tsx

## Phase 8: Polish & Cross-Cutting Concerns

- [X] T036 Thêm API mới vào chế độ dữ liệu giả và sửa dạng cũ (trạng thái đơn bằng số, `meta` của danh sách, vé có `qrTicketToken` dạng `STH1.`) ở src/shared/services/mock/mobileMockAdapter.ts, src/shared/services/mock/fixtures.ts và test ở src/shared/services/mock/mobileMockAdapter.test.ts
- [X] T037 Viết E2E giả lập cho 5 câu chuyện trong e2e/uc07-customer-api.e2e.test.tsx
- [X] T038 Viết e2e/helpers/uc07-live-backend.cjs (schema tạm, tài khoản `e2e-*`, tự xóa) và e2e/uc07-customer-api-live.e2e.test.tsx theo 5 kịch bản live
- [X] T039 Chạy toàn bộ quickstart.md, gồm lại các bài live `uc01`–`uc06`; sửa hết lỗi
- [X] T040 Kiểm nhãn trình đọc màn hình, vùng chạm 44 điểm, không lưu và không ghi nhật ký số tài khoản trong các component mới (FR-018, FR-019)
- [X] T041 Cập nhật docs/usecase-audit.md, docs/gap-analysis.md và docs/task.md

## Dependencies & Execution Order

- Phase 1 → Phase 2 → các câu chuyện → Phase 8.
- US1 trước US2: cùng dùng `BookingOutcomeNotice.tsx` và `MyBookingsScreen.tsx`. US3 độc lập. US4 cần T004; T028 sau T013. US5 cần T003; T035 sau T018 và T027.
- Trong mỗi câu chuyện: test → tiện ích và service → component → màn hình.

## Parallel Example

- T005 và T006 khác tệp nên viết song song được; T007 và T015 cùng tệp nên làm lần lượt.
- US3 làm song song được với US1 và US2.

## Implementation Strategy

1. MVP: Phase 1–3, khách nhận được tiền hoàn.
2. Thêm US2, rồi US3 và US4, rồi US5.
3. Phase 8, review độc lập và bằng chứng. Không push khi chưa được duyệt.

## Phase 9: Convergence

- [X] T042 Thêm gợi ý liên hệ hỗ trợ vào vé khi chủ phòng chưa có số, ở src/modules/booking/components/TicketHostContact.tsx per US4/AC3 (partial)

## Phase 10: Review fixes

- [X] T043 Ẩn số chủ phòng khi vé ngoại tuyến đang mở qua giờ trả phòng, và tải lại vé khi app được mở lại, ở TicketHostContact.tsx và BookingTicketScreen.tsx per FR-012
- [X] T044 Xóa vé đã lưu khi danh sách đơn cho biết đơn không còn hiệu lực, ở useBookingQueries.ts và ticketUtils.ts per SC-004
- [X] T045 Không giữ vé được lưu sau khi phiên đã xóa, ở secureStore.ts và BookingTicketScreen.tsx per FR-013
- [X] T046 Dùng đúng chữ trên nút và nhãn theo đặc tả; hạn giữ chỗ theo giờ Việt Nam per US1/AC3, US3/AC1, US3/AC2, US4/AC2
