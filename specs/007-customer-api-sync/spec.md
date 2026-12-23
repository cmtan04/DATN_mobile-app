# Feature Specification: Đồng bộ API khách hàng mới

**Feature Branch**: `007-customer-api-sync`

**Created**: 2026-12-23

**Status**: Draft

**Input**: User description: "Ghép API khách hàng mới (backend 011-015) vào mobile-app: ngân hàng, hoàn tiền, khách không đến, hỏi đáp và liên hệ chủ phòng, thông báo mới"

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Nhận lại tiền cọc đúng tài khoản (Priority: P1)

Khách hủy đơn đã cọc chọn ngân hàng từ danh sách thay vì gõ tay. Sau đó khách theo dõi được khoản hoàn bằng tiếng Việt. Khi quản trị viên cần thông tin tài khoản, khách tự nhập hoặc sửa ngay trên app.

**Why this priority**: Đây là tiền của khách. Đơn bị quản trị viên hủy luôn cần khách khai tài khoản; thiếu bước này thì khách dùng app không nhận được tiền.

**Independent Test**: Hủy một đơn đã cọc với ngân hàng trong danh sách, rồi mở đơn đang cần cập nhật tài khoản và gửi tài khoản mới.

**Acceptance Scenarios**:

1. **Given** đơn đã cọc còn được hoàn tiền, **When** khách mở form hủy, **Then** khách chọn ngân hàng từ danh sách có ô tìm kiếm, không có ô gõ tên ngân hàng tự do.
2. **Given** khách chưa chọn ngân hàng, thiếu tên chủ tài khoản hoặc nhập số tài khoản sai mẫu, **When** bấm xác nhận, **Then** app báo rõ chỗ thiếu và không gửi yêu cầu.
3. **Given** khoản hoàn cần cập nhật tài khoản, **When** khách xem đơn, **Then** khách thấy lý do và nút "Cập nhật tài khoản nhận tiền"; gửi xong thì đơn hiện "Chờ duyệt hoàn tiền".
4. **Given** khoản hoàn bị từ chối, **When** khách xem chi tiết đơn, **Then** khách thấy "Đã từ chối hoàn tiền", lý do và cách liên hệ Zalo nếu có.
5. **Given** đơn do quản trị viên hủy, **When** khách xem chi tiết đơn, **Then** khách thấy ai hủy và lý do.

---

### User Story 2 - Phản hồi khi bị ghi nhận không đến (Priority: P1)

Khách bị chủ cơ sở báo "không đến" thấy trạng thái đó, hạn phản hồi, và báo được là mình đã đến.

**Why this priority**: Quá hạn thì khách mất tiền cọc, và thông báo của hệ thống đang chỉ khách tới nút "Tôi đã đến" chưa có trên app.

**Independent Test**: Mở đơn đang chờ khách phản hồi, gửi ghi chú và thấy đơn chuyển sang chờ quản trị viên xem xét.

**Acceptance Scenarios**:

1. **Given** đơn bị ghi nhận không đến và đang chờ khách, **When** khách mở lịch sử đơn, **Then** đơn có nhãn "Khách không đến", hạn phản hồi và nút "Tôi đã đến".
2. **Given** khách nhập ghi chú từ 1 đến 500 ký tự, **When** gửi, **Then** đơn hiện "Đang chờ quản trị viên xem xét" và nút biến mất.
3. **Given** đơn không còn chờ phản hồi, **When** khách gửi, **Then** app hiện nguyên thông điệp của máy chủ và tải lại đơn.
4. **Given** khách chọn bộ lọc "Khách không đến", **Then** chỉ hiện các đơn đó.

---

### User Story 3 - Hỏi chủ phòng trước khi đặt (Priority: P2)

Khách đọc các câu hỏi đã được trả lời ở trang địa điểm và đặt câu hỏi mới. Câu của chính mình đang chờ trả lời cũng hiện.

**Why this priority**: Trang địa điểm không còn số điện thoại, nên đây là cách duy nhất để hỏi trước khi cọc.

**Independent Test**: Mở trang địa điểm khi chưa đăng nhập để đọc, rồi đăng nhập và gửi một câu hỏi.

**Acceptance Scenarios**:

1. **Given** khách chưa đăng nhập, **When** mở trang địa điểm, **Then** đọc được câu hỏi đã trả lời; bấm "Hỏi chủ phòng" thì được dẫn tới đăng nhập.
2. **Given** khách đã đăng nhập, **When** gửi câu hỏi hợp lệ, **Then** câu hỏi hiện với nhãn "Đang chờ trả lời", chỉ mình khách thấy.
3. **Given** câu hỏi có số điện thoại, email hoặc liên kết, hoặc khách đã có 3 câu đang chờ, **When** gửi, **Then** app hiện nguyên thông điệp của máy chủ và giữ nội dung đã nhập.
4. **Given** người xem là chủ của địa điểm, **Then** không có nút hỏi.

---

### User Story 4 - Liên hệ chủ phòng khi sắp nhận phòng (Priority: P2)

Khách đã cọc thấy số của chủ phòng trên vé từ 72 giờ trước giờ nhận phòng và gọi được ngay. Trước đó, vé cho biết khi nào số được mở.

**Why this priority**: Khách cần gọi khi tìm đường hoặc đến muộn. Trang địa điểm phải giải thích vì sao không còn số.

**Independent Test**: Mở vé của đơn còn hơn 72 giờ và đơn còn dưới 72 giờ.

**Acceptance Scenarios**:

1. **Given** chưa tới giờ mở, **When** mở vé, **Then** thấy tên chủ phòng và thời điểm số được mở, không có nút gọi.
2. **Given** đã mở và chủ phòng có số, **When** mở vé, **Then** thấy số và nút "Gọi chủ phòng" mở trình gọi điện.
3. **Given** đã tới giờ mở nhưng hồ sơ không có số, **Then** vé báo chủ phòng chưa cung cấp số và gợi ý liên hệ hỗ trợ.
4. **Given** đã qua giờ trả phòng mà khách chưa nhận phòng, hoặc vé đang xem ngoại tuyến, **Then** vé báo thời gian liên hệ đã kết thúc, không báo chủ phòng thiếu số.
5. **Given** mất mạng, **When** mở vé đã lưu, **Then** số đã lưu chỉ hiện tới hết giờ trả phòng.
6. **Given** khách đăng xuất, **Then** mọi vé đã lưu trên máy bị xóa.

---

### User Story 5 - Thông báo và danh sách khớp với hệ thống (Priority: P3)

Thông báo mới có nhãn tiếng Việt và đưa khách tới đúng màn. Loại hình đã tắt không còn trong ô chọn. Đơn theo giờ hiện giờ nhận và trả.

**Why this priority**: Phần hoàn thiện; các việc chính vẫn làm được khi thiếu nó.

**Independent Test**: Chạm từng loại thông báo và so màn mở ra; mở bộ lọc khi có loại hình đã tắt.

**Acceptance Scenarios**:

1. **Given** thông báo về đơn, hoàn tiền hoặc khách không đến, **When** khách chạm vào, trong app hay từ hệ điều hành, **Then** mở lịch sử đặt phòng; trong app thì thông báo cũng được đánh dấu đã đọc.
2. **Given** loại thông báo không có màn đích, **When** chạm trong app, **Then** chỉ đánh dấu đã đọc.
3. **Given** một loại hình đã tắt, **Then** nó không có trong ô chọn và thanh danh mục.
4. **Given** đơn theo giờ, **Then** lịch sử đơn và vé hiện giờ và ngày theo giờ Việt Nam.

### Edge Cases

- Không tải được danh sách ngân hàng: hiện lỗi và nút thử lại, chưa cho gửi form.
- Khoản hoàn đã được xử lý ở nơi khác khi khách đang nhập tài khoản: hiện thông điệp của máy chủ và tải lại đơn.
- Gửi quá nhiều lần trong thời gian ngắn: báo khách chờ một phút rồi thử lại.
- Hủy đơn đã qua giờ trả phòng: hiện thông điệp của máy chủ.
- Trạng thái hoàn tiền hoặc loại thông báo lạ: hiện nhãn trung tính, không hiện mã thô, không lỗi.
- Bấm gửi hai lần liên tiếp: chỉ một yêu cầu được gửi.
- Không tải được hỏi đáp: hiện nút thử lại trong mục đó, phần còn lại của trang vẫn dùng được.
- Máy đặt múi giờ khác Việt Nam: giờ nhận, giờ trả, hạn phản hồi và giờ mở số vẫn theo giờ Việt Nam.
- Vé lưu từ bản app cũ không có thông tin chủ phòng: vé vẫn hiện, bỏ qua phần liên hệ.
- Vé ngoại tuyến không có số mà đã tới giờ mở: báo cần có mạng để xem số, vì không biết vé được lưu trước hay sau giờ mở.
- Đơn đã hủy hoặc không còn vé hợp lệ: vé đã lưu của đơn đó bị xóa khỏi máy.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: Form nhận tiền hoàn MUST cho chọn ngân hàng từ danh sách của hệ thống, tìm được theo tên, không phân biệt dấu và chữ hoa.
- **FR-002**: App MUST kiểm tra đủ ngân hàng, số tài khoản (6–19 chữ số hoặc chữ cái sau khi bỏ khoảng trắng) và tên chủ tài khoản (tối đa 100 ký tự) trước khi gửi.
- **FR-003**: App MUST hiện trạng thái hoàn tiền bằng tiếng Việt cho mọi trạng thái hệ thống trả về.
- **FR-004**: Khách MUST cập nhật được tài khoản khi và chỉ khi hệ thống yêu cầu, kèm lý do yêu cầu nếu có.
- **FR-005**: App MUST hiện lý do từ chối hoàn tiền và liên hệ Zalo khi có. Zalo là liên kết web hoặc số điện thoại thì mở được khi chạm.
- **FR-006**: App MUST hiện việc quản trị viên hủy đơn và lý do.
- **FR-007**: App MUST có nhãn, bộ lọc và diễn giải cho đơn "Khách không đến" ở ba bước: chờ khách, đang xem xét, đã chốt.
- **FR-008**: Khách MUST gửi được phản hồi "Tôi đã đến" kèm ghi chú bắt buộc (1–500 ký tự) khi hệ thống cho phép, kể cả khi hạn hiển thị đã qua.
- **FR-009**: Trang địa điểm MUST hiện câu hỏi và câu trả lời, mới nhất trước, có nút tải thêm; không hiện số điện thoại chủ phòng, và ghi rõ số được mở ở vé từ 72 giờ trước giờ nhận phòng.
- **FR-010**: Khách đã đăng nhập, không phải chủ địa điểm, MUST gửi được câu hỏi 1–500 ký tự; gửi lỗi thì nội dung được giữ lại.
- **FR-011**: Vé MUST hiện tên chủ phòng, thời điểm mở số, và số kèm nút gọi khi hệ thống đã mở.
- **FR-012**: Số chủ phòng trong vé ngoại tuyến MUST NOT hiện sau giờ trả phòng.
- **FR-013**: Đăng xuất hoặc hết phiên MUST xóa mọi vé đã lưu trên máy, kể cả vé lưu từ bản trước.
- **FR-014**: Mọi loại thông báo mà khách có thể nhận MUST có nhãn tiếng Việt và màn đích xác định.
- **FR-015**: Loại hình đã tắt MUST NOT có trong ô chọn và thanh danh mục.
- **FR-016**: Đơn theo giờ MUST hiện giờ và ngày nhận, trả theo giờ Việt Nam ở lịch sử đơn, chi tiết đơn và vé.
- **FR-017**: Sau khi hủy, cập nhật tài khoản hoặc phản hồi thành công, danh sách và chi tiết đơn MUST phản ánh trạng thái mới mà khách không phải tự tải lại, kể cả khi khách đã tải thêm trang hoặc đang mở chi tiết. Lỗi do đơn đã đổi ở nơi khác cũng vậy. Mở lịch sử đơn từ một thông báo MUST cho dữ liệu mới.
- **FR-018**: Số tài khoản MUST NOT được lưu trên máy hoặc ghi vào nhật ký của app.
- **FR-019**: Nút và ô nhập mới MUST có nhãn cho trình đọc màn hình và vùng chạm cao tối thiểu 44 điểm.

### Key Entities

- **Ngân hàng**: mã và tên, do hệ thống cung cấp.
- **Khoản hoàn tiền**: trạng thái, số tiền, lý do cần cập nhật hoặc bị từ chối, liên hệ hỗ trợ.
- **Ghi nhận khách không đến**: bước hiện tại, hạn phản hồi, có được phản hồi hay không.
- **Câu hỏi công khai**: nội dung, câu trả lời, người hỏi, có phải của mình không.
- **Vé**: thêm chủ phòng và thời điểm mở liên hệ.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: 100% yêu cầu hoàn tiền gửi từ app mang mã ngân hàng hợp lệ.
- **SC-002**: Khách hoàn thành việc cập nhật tài khoản hoặc gửi "Tôi đã đến" ngay trên app, trong tối đa 3 lần chạm từ lịch sử đơn tới form.
- **SC-003**: Không có mã trạng thái thô nào hiện cho khách ở lịch sử đơn và thông báo.
- **SC-004**: Không màn nào hiện số chủ phòng ngoài khoảng thời gian cho phép, kể cả khi mất mạng. Ngoại lệ: đơn bị hủy từ nơi khác trong lúc máy mất mạng, tới khi có mạng lại.
- **SC-005**: Sau khi đăng xuất, máy không còn vé nào của tài khoản cũ.
- **SC-006**: Toàn bộ kịch bản đang có của 24 UC mobile vẫn đạt.

## Assumptions

- Backend tới hết spec 015 đã chạy và đã áp dụng migration.
- Chủ cơ sở trả lời câu hỏi ở CMS; màn đó không thuộc phạm vi này.
- Không đổi luật hoàn tiền, hạn phản hồi hay khung 72 giờ; app chỉ hiển thị.
- Khi tải đầy đủ, app tin dữ liệu số điện thoại từ máy chủ; chỉ tự ẩn với vé ngoại tuyến.

### Ngoài phạm vi

- Màn cho chủ cơ sở và quản trị viên; tài khoản nhận tiền của chủ cơ sở.
- Mở đúng địa điểm khi chạm thông báo câu hỏi được trả lời hoặc đánh giá được phản hồi: hệ thống chưa gửi mã địa điểm.
- Chat riêng, sửa hoặc xóa câu hỏi.

## Decision log

| ID | Type | Content | Decision / Assumption | Status | Source | Impact |
|---|---|---|---|---|---|---|
| C-01 | CONFLICT | Đăng xuất xóa vé theo tên khóa cũ, vé đang lưu theo tên khóa `v2` | Xóa cả hai bộ khóa | RESOLVED | Code hiện tại, constitution II | FR-013 |
| C-02 | CONFLICT | App chờ mã đơn trong thông báo đẩy, hệ thống chỉ gửi loại và mã thông báo | Thanh toán thành công không kèm mã đơn thì mở lịch sử đơn | RESOLVED | Backend `notification-push.service` | FR-014 |
| A-01 | GAP | Chạm thông báo trong app hiện chỉ đánh dấu đã đọc | Đánh dấu đã đọc và mở màn đích nếu có | ASSUMED | Phạm vi mục 5 đã thống nhất | FR-014 |
| A-02 | GAP | Vé ngoại tuyến có số chủ phòng không | Có, hiện tới hết giờ trả phòng; máy có thể sai giờ | ASSUMED | Constitution III, thiết kế 72 giờ | FR-012 |
| A-03 | GAP | Không tải được danh sách ngân hàng | Thử lại, không cho gõ tay | ASSUMED | FR-001 | FR-001 |
