# Feature Specification: Yêu cầu mở khóa tài khoản trên ứng dụng di động

**Feature Branch**: `010-account-unlock-request`

**Created**: 2026-12-24

**Status**: Approved (2026-12-24)

**Input**: Người dùng bị quản trị viên khóa tài khoản cần biết lý do và xin mở khóa ngay ở màn đăng nhập. Backend spec 023 đã có API; CMS spec 012 đã có phần quản trị.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Xin mở khóa ở màn đăng nhập (Priority: P1)

Người bị khóa đăng nhập đúng email, mật khẩu thì thấy lý do bị khóa và gửi được một lời nhắn cho quản trị viên.

**Why this priority**: Không đăng nhập được thì đây là nơi duy nhất để hỏi.

**Independent Test**: Khóa một tài khoản, đăng nhập, gửi yêu cầu, đăng nhập lại sau khi được xử lý.

**Acceptance Scenarios**:

1. **Given** tài khoản bị khóa, **When** đăng nhập đúng, **Then** thay cho ô đăng nhập là lý do, thời điểm khóa và ô lời nhắn; không có phiên nào được lưu.
2. **Given** phần này đang mở, **When** gửi lời nhắn, **Then** đúng một yêu cầu được gửi, màn hình chuyển sang "đang chờ" và không còn ô gửi.
3. **Given** yêu cầu trước bị từ chối, **When** đăng nhập, **Then** thấy lý do từ chối, lời nhắn cũ (chỉ để đọc, không điền sẵn) và gửi lại được.
4. **Given** đã được mở khóa, **When** bấm "Kiểm tra lại", **Then** vào ứng dụng như đăng nhập thường.
5. **Given** sai mật khẩu hoặc máy chủ không trả thông tin khóa, **When** đăng nhập, **Then** chỉ có câu báo lỗi như hiện nay.
6. **Given** phần này đang mở, **When** chọn "Dùng tài khoản khác", **Then** về ô đăng nhập, email và mật khẩu trống, không còn lý do.

### Edge Cases

- Không có lý do hoặc thời điểm được lưu: nói rõ là không có lý do, bỏ thời điểm.
- "Kiểm tra lại" khi mất mạng, bị giới hạn số lần hoặc máy chủ lỗi: giữ nguyên phần đang xem, kèm câu lỗi. Bị từ chối vì lý do khác: về ô đăng nhập.
- Gửi mà không có trả lời hoặc máy chủ trả `5xx`: nói chưa rõ kết quả, giữ lời nhắn, nhắc bấm "Kiểm tra lại".
- Gửi bị từ chối vì lý do khác, kể cả `401`: hiện câu của máy chủ, giữ nguyên phần đang xem và lời nhắn.
- Rời màn hình khi đang xem: mật khẩu và lý do bị bỏ. Phần này ẩn các liên kết đăng ký, nên chỉ rời được bằng nút quay lại.

## Requirements *(mandatory)*

- **FR-001**: Màn đăng nhập MUST hiện trạng thái khóa thay cho ô đăng nhập khi máy chủ trả thông tin khóa, và chỉ khi đó.
- **FR-002**: Lời nhắn MUST bắt buộc, cắt khoảng trắng hai đầu, tối đa 1000 ký tự.
- **FR-003**: Mỗi lần bấm MUST gửi tối đa một yêu cầu; khi đang gửi hoặc đang kiểm tra, các nút khác của phần này MUST bị khóa.
- **FR-004**: Mật khẩu dùng để gửi MUST chỉ ở trong bộ nhớ của màn hình; MUST NOT ghi vào bộ nhớ thiết bị, địa chỉ trang hay log; MUST được bỏ khi rời phần này.
- **FR-005**: "Kiểm tra lại" MUST theo Edge Cases.
- **FR-006**: Lỗi MUST hiện câu của máy chủ; lỗi không rõ kết quả MUST NOT hiện như thất bại.
- **FR-007**: Trạng thái khóa MUST đọc được bằng trình đọc màn hình và tương phản đạt WCAG AA.
- **FR-008**: Ô nhập và nút MUST dùng được khi bàn phím mở; vùng chạm tối thiểu 44pt.
- **FR-009**: Chế độ dữ liệu mẫu MUST có một tài khoản bị khóa và nhận yêu cầu.

## Success Criteria *(mandatory)*

- **SC-001**: Với backend thật, người bị khóa gửi được yêu cầu và vào lại được sau khi mở khóa mà không rời màn đăng nhập.
- **SC-002**: Không tìm thấy mật khẩu trong bộ nhớ thiết bị sau khi gửi.
- **SC-003**: Test có sẵn về đăng nhập đạt mà không sửa kỳ vọng.

## Assumptions

- Nghiệp vụ theo [spec 023 của backend](https://github.com/cmtan04/DATN_BE/pull/37); quản trị viên xử lý ở CMS; kết quả gửi qua email.
- Phát hành sau khi backend chạy migration của spec 023. Trước đó máy chủ không trả thông tin khóa và màn hình giữ như cũ.

## Decision log

| ID | Type | Content | Decision / Assumption | Status | Source | Impact |
|---|---|---|---|---|---|---|
| C-01 | CONFLICT | Không đăng nhập được thì xin mở khóa ở đâu | Màn đăng nhập, kết quả qua email | CONFIRMED | Người dùng, 2026-12-24 | US1 |
| A-01 | GAP | Bố cục | Giống CMS: phần trạng thái khóa thay chỗ ô đăng nhập | CONFIRMED | Người dùng giao làm hết và merge, 2026-12-24 | FR-001 |
