# Feature Specification: Quản lý thông báo và đăng ký thiết bị trên Mobile App

**Feature Branch**: `002-uc02-mobile-notifications`

**Created**: 2026-12-18

**Status**: Draft

**Input**: Triển khai UC-02 trên Mobile App (`d:\DATN\CODE\mobile-app`) gồm `UC-02.1` (xem danh sách thông báo cá nhân + tổng chưa đọc), `UC-02.2` (đánh dấu đã đọc, chống gọi lặp, báo lỗi & đồng bộ lại khi 403/404), `UC-02.4` (đăng ký FCM device token với `provider: "fcm"`, xử lý từ chối quyền thông báo và điều hướng khi nhấn thông báo); `UC-02.3` (SSE Web Stream) là N/A cho Mobile App.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Xem danh sách thông báo cá nhân và bộ đếm chưa đọc (Priority: P1)

Khách hàng (hoặc Chủ cơ sở đăng nhập dưới phạm vi khách đặt chỗ trên Mobile App) mở màn hình Trang chủ để thấy số lượng thông báo chưa đọc trên biểu tượng chuông và mở màn hình Thông báo cá nhân để xem các thông báo thuộc tài khoản của mình.

**Why this priority**: Danh sách thông báo và bộ đếm chưa đọc giúp người dùng nắm bắt kịp thời kết quả đặt phòng, thanh toán, hủy/hết hạn giữ chỗ, phản hồi đánh giá và kết quả hồ sơ chủ cơ sở ngay khi mở ứng dụng.

**Independent Test**: Đăng nhập lần lượt bằng hai tài khoản khách hàng khác nhau có dữ liệu thông báo riêng, kiểm tra huy hiệu trên biểu tượng chuông ở Trang chủ và danh sách hiển thị tại màn hình Thông báo cá nhân, đồng thời kiểm tra hành vi khi chưa đăng nhập và khi đăng xuất.

**Acceptance Scenarios**:

1. **Given** người dùng đã đăng nhập và có thông báo đã đọc lẫn chưa đọc, **When** mở Trang chủ và chuyển sang màn hình Thông báo cá nhân, **Then** biểu tượng chuông chỉ hiển thị huy hiệu khi tổng số chưa đọc lớn hơn 0 (giới hạn hiển thị `99+` nếu vượt 99) và danh sách hiển thị đúng thông báo của tài khoản đó theo thứ tự mới nhất trước, gồm nhãn loại sự kiện, tiêu đề, nội dung, thời gian và dấu hiệu chưa đọc.
2. **Given** người dùng đã đăng nhập nhưng chưa có thông báo nào hoặc mọi thông báo đều đã đọc, **When** xem Trang chủ và màn hình Thông báo cá nhân, **Then** biểu tượng chuông không hiển thị huy hiệu số chưa đọc và danh sách hiển thị trạng thái trống `"Chưa có thông báo nào"` khi không có mục nào.
3. **Given** người dùng chưa đăng nhập (khách vãng lai), **When** xem Trang chủ hoặc nhấn vào biểu tượng chuông / màn hình Thông báo cá nhân, **Then** biểu tượng chuông không hiển thị huy hiệu chưa đọc, ứng dụng không tải dữ liệu thông báo và điều hướng/nhắc người dùng đăng nhập.
4. **Given** việc tải danh sách thông báo gặp sự cố kết nối hoặc lỗi máy chủ, **When** người dùng mở hoặc kéo làm mới màn hình Thông báo cá nhân, **Then** ứng dụng hiển thị thông báo lỗi rõ ràng kèm nút thử lại.
5. **Given** người dùng đăng xuất, hết hạn phiên hoặc chuyển sang tài khoản khác, **When** trạng thái phiên thay đổi, **Then** toàn bộ danh sách thông báo và bộ đếm chưa đọc của tài khoản trước đó bị xóa sạch khỏi bộ nhớ hiển thị.

---

### User Story 2 - Đánh dấu thông báo đã đọc (Priority: P2)

Người dùng nhấn vào một thông báo chưa đọc trong danh sách để đánh dấu đã xem và cập nhật lại số lượng thông báo chưa đọc.

**Why this priority**: Đánh dấu đã đọc giữ chính xác số lượng thông báo cần chú ý trên huy hiệu Trang chủ và tránh gây nhiễu cho người dùng khi đã xử lý xong thông báo.

**Independent Test**: Nhấn liên tiếp vào một thông báo chưa đọc, xác nhận trạng thái đọc và bộ đếm chưa đọc chỉ giảm một lần; mô phỏng lỗi quyền truy cập (`403`), mục không tồn tại (`404`) và lỗi mạng để kiểm tra phản hồi lỗi và đồng bộ lại danh sách.

**Acceptance Scenarios**:

1. **Given** người dùng đang xem một thông báo chưa đọc, **When** người dùng nhấn vào thông báo đó và hệ thống xác nhận thành công, **Then** thông báo chuyển sang trạng thái đã đọc và tổng số chưa đọc giảm đúng 1 đơn vị.
2. **Given** thông báo đã được đánh dấu đã đọc hoặc đang trong quá trình gửi yêu cầu đánh dấu, **When** người dùng nhấn lặp lại nhiều lần vào cùng thông báo đó, **Then** hệ thống không gửi thêm yêu cầu cập nhật trùng lặp và không làm giảm thêm bộ đếm chưa đọc.
3. **Given** yêu cầu đánh dấu đã đọc thất bại do không có quyền (`403`), mục không còn tồn tại (`404`) hoặc lỗi kết nối, **When** người dùng nhấn vào thông báo chưa đọc, **Then** ứng dụng hiển thị phản hồi lỗi rõ ràng, không đánh dấu sai là đã đọc, và tự động đồng bộ lại danh sách thông báo khi lỗi là `403` hoặc `404`.

---

### User Story 3 - Đăng ký thiết bị nhận thông báo đẩy và xử lý từ chối quyền (Priority: P3)

Khi người dùng đăng nhập hợp lệ trên thiết bị di động, ứng dụng xin quyền thông báo, lấy mã thiết bị và đăng ký với máy chủ để nhận thông báo đẩy cho các sự kiện quan trọng; nếu người dùng từ chối quyền thông báo hoặc nhấn vào thông báo nhận được, ứng dụng xử lý mượt mà và an toàn.

**Why this priority**: Thông báo đẩy giúp khách hàng nhận được xác nhận thanh toán, cảnh báo hết giữ chỗ, hủy đơn hoặc kết quả duyệt chủ cơ sở ngay cả khi ứng dụng đang ở nền hoặc đã đóng.

**Independent Test**: Kiểm tra luồng đăng ký thiết bị trong cả hai trường hợp cấp quyền và từ chối quyền thông báo, kiểm tra việc không gửi đăng ký khi là khách hoặc bị từ chối quyền, đồng thời kiểm tra điều hướng khi có thông báo đến ở trạng thái mở, nền và khởi động nguội.

**Acceptance Scenarios**:

1. **Given** người dùng đã đăng nhập hợp lệ trên thiết bị vật lý được hỗ trợ và đồng ý cấp quyền thông báo, **When** ứng dụng khởi tạo kênh đẩy, **Then** ứng dụng lấy mã thiết bị và gửi đăng ký cho máy chủ kèm nền tảng thiết bị và loại nhà cung cấp `fcm`.
2. **Given** người dùng từ chối cấp quyền thông báo hoặc đang chạy trên trình giả lập không hỗ trợ mã đẩy, **When** ứng dụng kiểm tra quyền thông báo, **Then** ứng dụng bỏ qua nhẹ nhàng không báo lỗi gây gián đoạn, không gửi yêu cầu đăng ký thiết bị lên máy chủ và mọi chức năng khác vẫn hoạt động bình thường.
3. **Given** thiết bị nhận được thông báo đẩy trong lúc ứng dụng đang mở hoặc người dùng nhấn vào thông báo (lúc ứng dụng mở, ở nền hoặc vừa mở từ trạng thái đóng), **When** phiên đang đăng nhập hợp lệ, **Then** dữ liệu thông báo và đơn đặt phòng được làm mới; nếu người dùng nhấn thông báo thì điều hướng tới màn hình phù hợp với ngữ cảnh thông báo (và tới màn hình Thông báo cá nhân khi không có đích cụ thể), không mở sai màn hình vé cho thông báo không phải vé.
4. **Given** người dùng đăng xuất hoặc hết hạn phiên rồi đăng nhập tài khoản khác trên cùng thiết bị, **When** phiên cũ kết thúc và phiên mới bắt đầu, **Then** mã thiết bị lưu cục bộ của phiên cũ được xóa khi đăng xuất và phiên mới đăng ký lại mã thiết bị thuộc về tài khoản hiện tại; không ghi log mã thiết bị hay thông tin nhạy cảm.

---

### Edge Cases

- Thông báo cũ hoặc có loại sự kiện chưa nằm trong danh mục nhãn nhận diện vẫn hiển thị đầy đủ tiêu đề, nội dung, thời gian dưới nhãn mặc định `"Chung"` và đánh dấu đã đọc bình thường.
- Giá trị mã thiết bị sau khi loại bỏ khoảng trắng đầu/cuối nếu rỗng hoặc vượt quá giới hạn `512` ký tự sẽ không được gửi đăng ký lên máy chủ.
- Khi người dùng nhận thông báo đẩy từ trạng thái đã đăng xuất (chưa xác thực), việc nhấn thông báo không mở các màn hình yêu cầu đăng nhập khi chưa có phiên hợp lệ mà chỉ điều hướng tới màn hình Đăng nhập khi ứng dụng sẵn sàng.
- Dữ liệu thông báo đẩy sai định dạng (không phải đối tượng, thiếu hoặc rỗng `bookingCode` khi loại là `PAYMENT_SUCCEEDED`, hoặc `type` không hợp lệ) MUST thoái lui an toàn về màn hình Thông báo cá nhân.
- Khi khởi động lại ứng dụng từ trạng thái đóng hoàn toàn bằng cách nhấn vào một thông báo đẩy, phản hồi thông báo đó chỉ được xử lý điều hướng một lần duy nhất (không lặp lại khi giao diện render lại).
- `UC-02.3` (nhận thông báo thời gian thực qua luồng web SSE) được xác định là ngoài phạm vi (`N/A`) đối với Mobile App vì ứng dụng di động sử dụng cơ chế làm mới danh sách và thông báo đẩy FCM (`UC-02.4`).

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: Hệ thống MUST hiển thị danh sách thông báo riêng của tài khoản đang đăng nhập theo đúng thứ tự mới nhất trước từ máy chủ, kèm tiêu đề, nội dung, nhãn phân loại sự kiện (mặc định `"Chung"` nếu loại chưa được nhận diện), thời gian và trạng thái đã đọc/chưa đọc.
- **FR-002**: Biểu tượng chuông trên Trang chủ MUST chỉ hiển thị huy hiệu số lượng khi người dùng đã đăng nhập và có tổng số thông báo chưa đọc lớn hơn `0` (hiển thị `99+` khi vượt `99`), dựa trên bộ đếm chưa đọc do máy chủ trả về.
- **FR-003**: Hệ thống MUST chặn truy cập dữ liệu thông báo khi chưa đăng nhập: không gọi tải danh sách khi ở trạng thái khách vãng lai; tại Trang chủ, nhấn biểu tượng chuông điều hướng thẳng tới màn hình Đăng nhập; tại màn hình Thông báo cá nhân (bao gồm khi phiên hết hạn lúc đang mở màn hình), hiển thị nhắc nhở cùng nút Đăng nhập.
- **FR-004**: Màn hình Thông báo cá nhân MUST hỗ trợ đầy đủ các trạng thái tải dữ liệu, danh sách trống (`"Chưa có thông báo nào"`), kéo để làm mới và trạng thái lỗi kèm nút thử lại.
- **FR-005**: Hệ thống MUST cô lập dữ liệu thông báo theo tài khoản đang đăng nhập và xóa sạch toàn bộ dữ liệu thông báo cùng bộ đếm chưa đọc khi người dùng đăng xuất, hết hạn phiên hoặc đổi tài khoản.
- **FR-006**: Hệ thống MUST cho phép đánh dấu thông báo chưa đọc thành đã đọc, cập nhật trạng thái đọc và giảm bộ đếm chưa đọc đúng `1` đơn vị sau khi máy chủ xác nhận; các thao tác lặp lại trên thông báo đã đọc hoặc đang xử lý MUST bị bỏ qua để không gửi yêu cầu trùng lặp hay giảm sai bộ đếm.
- **FR-007**: Khi đánh dấu đã đọc thất bại (`403`, `404`, `400` hoặc lỗi mạng), hệ thống MUST hiển thị biểu ngữ thông báo lỗi rõ ràng trên màn hình, giữ nguyên trạng thái chưa đọc và tự động đồng bộ lại danh sách khi gặp mã lỗi `403` hoặc `404`.
- **FR-008**: Khi người dùng đăng nhập hợp lệ trên thiết bị vật lý được hỗ trợ và cấp quyền thông báo, hệ thống MUST lấy mã thiết bị hợp lệ (đã loại bỏ khoảng trắng thừa, tối đa `512` ký tự) và đăng ký với máy chủ theo nền tảng thiết bị (`ios` hoặc `android`) cùng nhà cung cấp `fcm`.
- **FR-009**: Khi người dùng từ chối quyền thông báo hoặc thiết bị không hỗ trợ thông báo đẩy, hệ thống MUST xử lý an toàn không gây lỗi ứng dụng, không gọi đăng ký mã thiết bị lên máy chủ và giữ nguyên các luồng sử dụng khác.
- **FR-010**: Hệ thống MUST làm mới dữ liệu thông báo/đặt phòng khi nhận thông báo trong lúc ứng dụng đang mở, hỗ trợ điều hướng an toàn khi nhấn thông báo ở mọi trạng thái ứng dụng (bao gồm khởi động nguội, không tự ý đánh dấu đã đọc khi chỉ chạm thông báo đẩy), và xóa mã thiết bị lưu cục bộ khi đăng xuất mà không ghi log mã thiết bị hay thông tin xác thực.

### Key Entities *(include if feature involves data)*

- **Thông báo cá nhân**: Bản ghi thông báo gắn với người nhận cụ thể, gồm mã thông báo, mã người nhận, loại sự kiện, tiêu đề, nội dung, trạng thái đã đọc và thời điểm tạo/cập nhật.
- **Hộp thông báo cá nhân**: Tập thông báo thuộc tài khoản đang đăng nhập cùng tổng số thông báo chưa đọc do máy chủ cung cấp.
- **Đăng ký thiết bị nhận thông báo**: Liên kết giữa phiên người dùng đang hoạt động với mã thiết bị, nền tảng (`ios` hoặc `android`) và nhà cung cấp (`fcm`).

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Trong kịch bản kiểm thử hai tài khoản khách khác nhau, `100%` thông báo và tổng số chưa đọc hiển thị khớp đúng tài khoản đang đăng nhập; sau khi đăng xuất hoặc chuyển tài khoản, số thông báo và bộ đếm của phiên trước còn sót lại là `0`.
- **SC-002**: Nhấn nhiều lần liên tiếp vào cùng một thông báo chưa đọc chỉ phát sinh đúng `1` yêu cầu đánh dấu đã đọc và giảm bộ đếm chưa đọc đúng `1` đơn vị; `100%` kịch bản lỗi `403`/`404`/lỗi mạng hiển thị thông báo lỗi và đồng bộ lại khớp máy chủ với `403`/`404`.
- **SC-003**: `100%` trường hợp từ chối quyền thông báo không phát sinh ngoại lệ chưa bắt và phát sinh `0` yêu cầu đăng ký thiết bị tới máy chủ; `100%` trường hợp cấp quyền trên thiết bị hỗ trợ gửi đăng ký kèm `provider: "fcm"` hợp lệ.
- **SC-004**: Toàn bộ bộ kiểm thử tự động (unit test, mocked E2E, live full-stack HTTP + MySQL E2E) và kiểm tra kiểu tĩnh đạt `0` lỗi trước khi nghiệm thu.

## Assumptions

- Tái sử dụng hệ thống xác thực `aud = "client"` và cơ chế xóa sạch phiên cục bộ đã hoàn thiện ở UC-01 (`useAuthStore` và `secureStorage`).
- Các loại thông báo và hợp đồng giao tiếp tuân theo đặc tả UC-02 đã nghiệm thu ở `be-datn` (`GET /notifications/me?includeUnreadCount=true`, `PATCH /notifications/:id/read`, `POST /notifications/device-token` với `provider: "fcm"`).
- Việc cấu hình tệp bí mật FCM/APNs native (`googleServicesFile` hoặc chứng chỉ iOS trong `app.json`) nằm ngoài phạm vi phiên này do `app.json` là tệp cấu hình được bảo vệ và kho lưu trữ không chứa tệp bí mật Firebase; ứng dụng đã khai báo plugin `expo-notifications` và xử lý an toàn khi thiếu cấu hình native.
- Máy chủ backend hiện không có endpoint hủy đăng ký device token khi đăng xuất; việc thu hồi cục bộ tại thiết bị và ghi đè sở hữu khi tài khoản khác đăng ký lại cùng token đảm bảo đúng quyền riêng tư.

## Decision log

| ID | Type | Content | Decision / Assumption | Status | Source | Impact |
|---|---|---|---|---|---|---|
| C-01 | CONFLICT | `docs/gap-analysis.md` (`MOB-24`) từng đề xuất bổ sung `googleServicesFile` vào `app.json`, nhưng `app.json` là tệp bảo vệ và chưa có tệp bí mật Firebase trong repo | Không sửa `app.json` trong phiên này; giữ nguyên plugin `expo-notifications` có sẵn và đảm bảo fallback an toàn khi thiếu cấu hình Firebase/simulator | CONFIRMED | User prompt & `constitution.md` | FR-008, FR-009 |
| C-02 | GAP | `MOB-19` nêu vấn đề hủy đăng ký device token khi logout nhưng backend UC-02 không cung cấp endpoint `DELETE /notifications/device-token` | Khi đăng xuất, xóa `fcmPushToken` cục bộ qua `secureStorage.clearAllSessionData()`; khi tài khoản khác đăng nhập lại, `POST /notifications/device-token` tự động chuyển quyền sở hữu token sang tài khoản mới theo hợp đồng backend | CONFIRMED | `be-datn` `notifications-api.md` | FR-010 |
| A-01 | GAP | Danh mục nhãn loại thông báo hiển thị trên UI di động cho 8 sự kiện của backend | Áp dụng 8 nhãn tiếng Việt cố định (`Đặt phòng mới`, `Thanh toán thành công`, `Hết hạn giữ chỗ`, `Hủy đặt phòng`, `Yêu cầu hoàn tiền`, `Phản hồi đánh giá`, `Hồ sơ chủ cơ sở`, `Kết quả chủ cơ sở`) và fallback `"Chung"` cho loại không xác định | CONFIRMED | `be-datn` `notification-events.md` | FR-001 |
