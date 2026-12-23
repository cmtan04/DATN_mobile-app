# Feature Specification: Lịch số phòng trống ở trang chi tiết

**Feature Branch**: `008-availability-calendar`

**Created**: 2026-12-23

**Status**: Draft

**Input**: User description: "Hiển thị sẵn số phòng trống theo lịch như trên web ở trang chi tiết của app, theo mẫu giao diện đã duyệt"

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Chọn đêm còn phòng ngay trên trang chi tiết (Priority: P1)

Khách mở một chỗ ở và thấy 14 ngày tới, mỗi ngày kèm số phòng trống. Khách chạm ngày nhận, chạm ngày trả, rồi thấy tổng tiền và đặt được luôn.

**Why this priority**: Hiện khách phải đoán ngày, bấm kiểm tra, gặp ngày hết phòng thì làm lại từ đầu.

**Independent Test**: Mở một chỗ ở có ngày hết phòng, chọn 3 đêm liền còn phòng và sang được bước đặt phòng với đúng ngày.

**Acceptance Scenarios**:

1. **Given** chỗ ở cho thuê theo đêm, **When** mở trang chi tiết, **Then** thấy 14 ngày kể từ hôm nay, mỗi ngày ghi số phòng trống hoặc "Hết"; chưa ngày nào được chọn sẵn.
2. **Given** chưa chọn ngày, **When** chạm một ngày còn phòng, **Then** ngày đó là ngày nhận, tạm tính 1 đêm, và có lời nhắc chọn ngày trả.
3. **Given** đã chọn ngày nhận, **When** chạm một ngày sau đó và mọi đêm ở giữa còn phòng, **Then** ngày đó là ngày trả, tổng tiền và số phòng còn cho cả kỳ tự hiện.
4. **Given** đã chọn ngày nhận 25, đêm 28 hết phòng, **When** chạm ngày 28, **Then** ngày 28 được nhận làm ngày trả.
5. **Given** đã chọn ngày nhận, **When** chạm một ngày sớm hơn, hoặc một ngày còn phòng nằm sau một đêm đã hết, **Then** ngày vừa chạm thành ngày nhận mới.
6. **Given** đã có giá, **When** đổi số phòng, **Then** giá tính lại; số phòng không vượt quá số còn trống.
7. **Given** đã có giá và còn phòng, **When** bấm "Đặt phòng", **Then** sang màn đặt phòng với đúng ngày và số phòng.

---

### User Story 2 - Xem số phòng trống cả tháng (Priority: P2)

Khách đi xa hơn 14 ngày bấm "Xem cả tháng" để mở lịch tháng có số phòng dưới từng ngày.

**Why this priority**: Đặt trước cho kỳ nghỉ thường quá 14 ngày.

**Independent Test**: Mở lịch tháng, sang tháng sau, chọn 2 đêm, xác nhận và thấy dải ngày chuyển tới đúng kỳ đã chọn.

**Acceptance Scenarios**:

1. **Given** trang chi tiết, **When** bấm "Xem cả tháng", **Then** lịch tháng mở, mỗi ngày từ hôm nay trở đi có số phòng trống hoặc "Hết".
2. **Given** lịch tháng, **When** chọn ngày, **Then** quy tắc ngày hết phòng giống User Story 1.
3. **Given** đã xác nhận một kỳ ngoài 14 ngày đầu, **When** lịch đóng, **Then** dải ngày bắt đầu từ ngày nhận đã chọn.
4. **Given** đã chọn ngày trong lịch, **When** đóng mà không xác nhận, **Then** lựa chọn cũ giữ nguyên.

---

### User Story 3 - Chọn giờ còn phòng (Priority: P2)

Với chỗ ở cho thuê theo giờ, khách thấy từng giờ từ 07:00 đến 23:00 kèm số phòng trống của ngày đã chọn.

**Why this priority**: Hiện chỉ có ba mốc 9h, 14h, 18h và không biết mốc nào còn phòng.

**Independent Test**: Chọn một ngày, chạm giờ bắt đầu và giờ cuối, thấy tổng tiền đúng số giờ.

**Acceptance Scenarios**:

1. **Given** chế độ theo giờ, **When** chọn một ngày, **Then** thấy các giờ của ngày đó kèm số phòng trống hoặc "Hết"; giờ đã qua không chọn được.
2. **Given** tối thiểu 2 giờ, **When** chạm 14:00, **Then** chọn 14:00–16:00 và giá tự hiện.
3. **Given** đã chạm 14:00, **When** chạm 16:00 và các giờ ở giữa còn phòng, **Then** chọn 14:00–17:00.
4. **Given** đã chọn giờ, **When** đổi ngày, **Then** giờ đã chọn được bỏ và số phòng tải lại theo ngày mới.

---

### Edge Cases

- Không tải được số phòng của một ngày hoặc giờ: hiện "–", vẫn chọn được; phần giá vẫn kiểm tra lại trước khi cho đặt.
- Không tính được giá: hiện lỗi tiếng Việt và nút thử lại; không đặt được.
- Kỳ đã chọn vừa hết phòng: hiện "Hết phòng trong thời gian này"; không đặt được.
- Khách đổi lựa chọn khi giá cũ chưa về: giá cũ không bao giờ hiện cho lựa chọn mới.
- Chỗ ở chỉ thuê theo giờ hoặc chỉ theo đêm: chế độ kia bị khóa như hiện nay.
- Chủ nhà xem chỗ của mình: xem được lịch, không đặt được.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: Trang chi tiết MUST hiện dải 14 ngày với số phòng trống của từng đêm, không cần bấm nút kiểm tra.
- **FR-002**: Ngày hết phòng MUST ghi "Hết", có gạch ngang và không chọn được làm ngày nhận; MUST vẫn chọn được làm ngày trả khi các đêm trước đó còn phòng.
- **FR-003**: Ngày còn 1–2 phòng MUST có chữ màu cảnh báo; thông tin MUST không chỉ dựa vào màu.
- **FR-004**: Kỳ đã chọn MUST không chứa đêm hoặc giờ đã biết là hết phòng.
- **FR-005**: Giá, tiền cọc và số phòng còn cho cả kỳ MUST tự hiện sau khi chọn và MUST lấy từ máy chủ.
- **FR-006**: Nút đặt MUST chỉ bật khi máy chủ xác nhận còn phòng cho đúng lựa chọn đang hiện.
- **FR-007**: "Xem cả tháng" MUST mở lịch tháng có số phòng, dùng cùng quy tắc chọn.
- **FR-008**: Chế độ theo giờ MUST hiện lưới giờ 07:00–23:00 kèm số phòng và tôn trọng số giờ tối thiểu.
- **FR-009**: Số phòng đã tải MUST được dùng lại trong 1 phút và MUST tải lại sau khi khách đặt phòng.
- **FR-010**: Mỗi ngày và giờ MUST có nhãn đọc được gồm thời gian, số phòng, và trạng thái đang chọn; vùng chạm tối thiểu 44.
- **FR-011**: Màn đặt phòng và lịch chọn ngày ở đó MUST giữ nguyên cách hoạt động.

### Key Entities

- **Số phòng của một ngày hoặc giờ**: thời gian, số phòng trống, hoặc chưa biết.
- **Lựa chọn thời gian**: hình thức thuê, bắt đầu, kết thúc, đang chờ chọn điểm cuối hay không.
- **Báo giá**: số phòng còn cho cả kỳ, đơn giá, số đơn vị, tổng tiền, tiền cọc.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Khách chọn được một kỳ còn phòng và có giá trong 2 lần chạm kể từ khi thấy lịch.
- **SC-002**: 100% ngày hết phòng nhận ra được trước khi chọn, khi số phòng đã tải xong.
- **SC-003**: Không có trường hợp nào đặt được với kỳ mà máy chủ báo hết phòng.
- **SC-004**: Mở một trang chi tiết và chọn một kỳ đầu tiên dùng không quá 15 lần hỏi số phòng ở chế độ đêm, 17 lần ở chế độ giờ, khi chưa mở lịch tháng.

## Assumptions

- Giờ hoạt động 07:00–23:00 giống web.
- Giờ trên điện thoại là giờ Việt Nam, như các phần đặt phòng hiện có.
- Dùng nguồn số phòng hiện có của máy chủ; không đổi backend.
- Chỉ nghiệm thu trên Android; iOS ngoài phạm vi.
- Lịch ở màn đặt phòng chưa hiện số phòng trong đợt này.

## Decision log

| ID | Type | Content | Decision / Assumption | Status | Source | Impact |
|---|---|---|---|---|---|---|
| C-01 | CONFLICT | Web đặt lịch tháng cạnh danh sách ngày; màn điện thoại hẹp | Dải ngày ngang và lịch tháng mở riêng | CONFIRMED | Người dùng duyệt mẫu 2026-12-23 | US1, US2 |
| C-02 | CONFLICT | Web khóa ngày nằm sau một đêm đã hết; app hiện chọn lại từ ngày vừa chạm | Theo app: ngày vừa chạm thành ngày nhận mới, tránh kẹt lựa chọn | CONFIRMED | Lịch hiện có của app; người dùng duyệt 2026-12-23 | US1 kịch bản 5 |
| A-01 | GAP | Ngày mai đang được chọn sẵn | Bỏ chọn sẵn, giống web | CONFIRMED | Web; người dùng duyệt 2026-12-23 | US1 kịch bản 1 |
| A-02 | GAP | Mẫu không có tiền cọc, trang hiện tại có | Giữ tiền cọc 15% thành một dòng nhỏ dưới tổng tiền | CONFIRMED | Trang hiện tại; người dùng duyệt 2026-12-23 | FR-005 |
| A-03 | GAP | Lưới giờ có 16 giờ, thuê từ 1 giờ cần 16 lần hỏi nên vượt mức 15 | SC-004 tách mức riêng cho chế độ giờ: 17 lần | ASSUMED | Review độc lập 2026-12-23 | SC-004 |
