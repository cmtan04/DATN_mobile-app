# Feature Specification: Quản Lý Tài Khoản Ứng Dụng Di Động (UC-01)

**Feature Branch**: `001-uc01-account-management`

**Created**: 2026-12-17

**Status**: Draft

**Input**: Hoàn thiện toàn bộ nhóm chức năng `UC-01` (`UC-01.1` đến `UC-01.7`) cho StayHub Mobile App (`mobile-app`), bao gồm đăng nhập phạm vi khách hàng, đăng xuất an toàn kèm dọn sạch bộ nhớ đệm thiết bị, đổi mật khẩu, xem/chỉnh sửa hồ sơ cá nhân kèm ảnh đại diện, quên mật khẩu qua OTP, đăng ký khách hàng xác thực Email OTP 6 chữ số, và đăng ký trở thành Chủ nhà (cả nâng cấp từ tài khoản khách hàng đang đăng nhập và đăng ký mới từ khách vãng lai), đồng bộ đầy đủ với đặc tả backend `UC-01` và các quyết định nghiệp vụ `Q-01`–`Q-03`.

## Clarifications

### Session 2026-12-17

- Q: Phạm vi tài khoản được phép sử dụng ứng dụng di động là gì? (`Q-01`) → A: Chỉ `Customer` và `Owner` trong phạm vi khách hàng; `Admin` bị chặn ở cả đăng nhập mới lẫn bước khôi phục phiên khi khởi động ứng dụng kèm xóa sạch dữ liệu phiên khỏi kho bảo mật.
- Q: Ứng dụng di động có hỗ trợ cả hai luồng đăng ký Chủ nhà không? (`Q-02`) → A: Có — hỗ trợ đầy đủ cả (a) nâng cấp tài khoản Khách hàng đang đăng nhập và (b) đăng ký mới công khai cho Khách vãng lai, cùng yêu cầu tên cơ sở, địa chỉ kinh doanh và xác thực Email OTP 6 chữ số mục đích `OWN`.
- Q: Hồ sơ cá nhân trên di động có trường tiểu sử (`bio`) không? (`Q-03`) → A: Không — chỉ giữ các trường thuộc hợp đồng (`fullName`, `phoneNumber`, `avatarUrl`, `email` chỉ đọc, vai trò và trạng thái Chủ nhà).
- Q: Phạm vi xóa dữ liệu cục bộ khi đăng xuất di động gồm những gì? → A: Xóa toàn bộ cặp mã phiên, mã thông báo đẩy thiết bị, toàn bộ vé điện tử check-in lưu ngoại tuyến và bộ nhớ đệm truy vấn máy chủ ngay cả khi mất kết nối mạng.
- Q: Tùy chọn "Ghi nhớ đăng nhập" trên di động ảnh hưởng thế nào đến lưu trữ thiết bị? → A: Cờ `rememberMe` được truyền sang máy chủ khi đăng nhập, trong khi các mã phiên luôn được lưu an toàn qua kho bảo mật thiết bị cho tới khi người dùng đăng xuất hoặc phiên hết hạn.
- Q: Việc đính kèm giấy tờ định danh cho khách vãng lai chưa đăng nhập xử lý thế nào? → A: Vì cơ chế ký tải ảnh yêu cầu phiên đã đăng nhập, luồng Khách hàng nâng cấp hỗ trợ cả chọn ảnh từ thư viện lẫn nhập URL, còn luồng Khách vãng lai chỉ nhập URL HTTP(S) tùy chọn.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Đăng Nhập Ứng Dụng Di Động & Bảo Vệ Phạm Vi Khách Hàng (Priority: P1)

Người dùng cuối (`Customer` hoặc `Owner` sử dụng ứng dụng di động để đặt chỗ) đăng nhập bằng email và mật khẩu trong phạm vi ứng dụng khách hàng. Khi máy chủ chỉ trả về cặp mã phiên, ứng dụng phải tải tiếp hồ sơ hiện tại trước khi kích hoạt phiên; mọi tài khoản Quản trị viên (`Admin`) phải bị từ chối ở cả lúc đăng nhập lẫn khi khôi phục phiên lúc mở ứng dụng, đồng thời xóa sạch thông tin phiên lưu an toàn trên thiết bị và hiển thị rõ lý do lỗi từ máy chủ.

**Why this priority**: Xác thực đúng phạm vi vai trò là nền tảng cho toàn bộ luồng đặt chỗ, vé điện tử check-in và thông báo cá nhân trên thiết bị di động.

**Independent Test**: Có thể kiểm thử độc lập trên màn hình đăng nhập với tài khoản `Customer`/`Owner`, tài khoản `Admin`, trường hợp sai mật khẩu/email chưa xác thực/bị khóa và quá trình tự động làm mới phiên khi mã truy cập tạm thời hết hạn.

**Acceptance Scenarios**:

1. **Given** người dùng mở màn hình đăng nhập, **When** nhập email hợp lệ (tự động cắt khoảng trắng đầu/cuối), mật khẩu đúng thuộc vai trò Khách hàng hoặc Chủ nhà và tùy chọn "Ghi nhớ đăng nhập", **Then** ứng dụng xác thực trong phạm vi khách hàng, tải thông tin người dùng hiện tại, lưu cặp mã phiên vào kho lưu trữ bảo mật và đưa người dùng vào phiên hoạt động.
2. **Given** quản trị viên thử đăng nhập trên ứng dụng di động hoặc mở lại ứng dụng khi đang giữ phiên quản trị trên thiết bị, **When** ứng dụng phát hiện vai trò là Quản trị viên, **Then** ứng dụng từ chối truy cập ngay, xóa sạch mã phiên khỏi kho bảo mật và hiển thị thông báo rõ ràng rằng tài khoản Quản trị viên không được phép dùng ứng dụng di động.
3. **Given** người dùng nhập sai mật khẩu, email chưa xác thực hoặc tài khoản đang bị khóa/vô hiệu hóa, **When** nhấn đăng nhập, **Then** ứng dụng giữ nguyên màn hình và hiển thị nguyên nhân lỗi cụ thể tương ứng thay vì thông báo chung chung; trường hợp email chưa xác thực cung cấp nút xác thực ngay để chuyển sang màn hình `OtpVerify` (`purpose: "REG"`, `autoSend: true`) tự động gửi lại mã OTP `REG` mới cho email đó.
4. **Given** người dùng đang sử dụng ứng dụng với mã làm mới còn hạn khi mã truy cập vừa hết hạn, **When** hệ thống tự động làm mới phiên thành công, **Then** thao tác tiếp tục trơn tru; nếu làm mới thất bại hoặc không áp dụng cho thao tác xác thực/OTP, toàn bộ phiên và bộ nhớ đệm bảo mật trên thiết bị được dọn sạch.

---

### User Story 2 - Đăng Xuất An Toàn & Xóa Sạch Bộ Nhớ Đệm Thiết Bị (Priority: P1)

Người dùng đang đăng nhập nhấn "Đăng xuất" trên tab cá nhân và xác nhận hành động. Ứng dụng gửi yêu cầu thu hồi mã phiên tới máy chủ và luôn xóa sạch hoàn toàn mã truy cập, mã làm mới, mã thông báo đẩy thiết bị, bộ nhớ đệm vé check-in ngoại tuyến và bộ nhớ đệm dữ liệu máy chủ trên thiết bị ngay cả khi yêu cầu đăng xuất gặp lỗi mạng hoặc hết hạn phiên.

**Why this priority**: Ngăn rò rỉ dữ liệu vé đặt phòng, thông báo đẩy và phiên đăng nhập khi đổi tài khoản hoặc giao thiết bị cho người khác.

**Independent Test**: Có thể kiểm thử độc lập bằng cách xác nhận đăng xuất ở cả hai kịch bản máy chủ phản hồi thành công và máy chủ báo lỗi/ngoại tuyến, sau đó kiểm tra toàn bộ khóa phiên, khóa thông báo đẩy, bộ nhớ đệm vé ngoại tuyến và bộ nhớ đệm dữ liệu đều đã sạch.

**Acceptance Scenarios**:

1. **Given** người dùng đang đăng nhập trên ứng dụng và thiết bị có lưu mã phiên, mã thông báo đẩy cùng vé đặt phòng ngoại tuyến, **When** chọn "Đăng xuất" và xác nhận, **Then** ứng dụng gửi yêu cầu thu hồi phiên kèm mã làm mới, xóa toàn bộ mã phiên, mã thông báo đẩy, dữ liệu vé ngoại tuyến và bộ nhớ đệm truy vấn, rồi đưa giao diện về trạng thái khách vãng lai.
2. **Given** thiết bị mất kết nối mạng hoặc máy chủ trả lỗi từ chối phiên khi đăng xuất, **When** người dùng xác nhận đăng xuất, **Then** quá trình dọn sạch toàn bộ kho bảo mật và bộ nhớ đệm cục bộ vẫn thực thi đầy đủ mà không bị kẹt hoặc giữ lại trạng thái đăng nhập cũ.

---

### User Story 6 - Đăng Ký Khách Hàng & Xác Thực Email OTP 6 Chữ Số (Priority: P1)

Khách vãng lai tạo tài khoản mới bằng họ tên, email, số điện thoại Việt Nam và mật khẩu đủ độ mạnh; sau khi gửi đăng ký thành công, ứng dụng không kích hoạt phiên đăng nhập sớm mà chuyển ngay sang màn hình nhập mã Email OTP 6 chữ số để kích hoạt tài khoản trước khi quay về đăng nhập.

**Why this priority**: Theo hợp đồng hệ thống, tài khoản mới chưa xác thực email sẽ không thể đăng nhập; luồng di động phải hoàn tất bước xác thực OTP ngay sau đăng ký.

**Independent Test**: Có thể kiểm thử độc lập từ màn hình đăng ký: kiểm tra ràng buộc mật khẩu và số điện thoại, xác nhận không lưu phiên sớm khi tạo tài khoản, xác thực thành công mã OTP 6 chữ số (kèm gửi lại mã sau 60 giây), và quay về màn hình đăng nhập với email được điền sẵn.

**Acceptance Scenarios**:

1. **Given** người dùng điền đầy đủ họ tên, email, số điện thoại hợp lệ, mật khẩu mạnh (6–255 ký tự, gồm ít nhất 1 chữ cái và 1 chữ số), xác nhận khớp mật khẩu và đồng ý điều khoản, **When** nhấn "Đăng ký tài khoản", **Then** ứng dụng gửi yêu cầu tạo tài khoản (không lưu phiên đăng nhập) và điều hướng sang màn hình xác thực Email OTP mục đích đăng ký (`REG`) cho đúng email vừa tạo.
2. **Given** người dùng đang ở màn hình xác thực Email OTP mục đích đăng ký, **When** nhập đủ 6 chữ số OTP hợp lệ và xác nhận, **Then** ứng dụng kích hoạt xác thực email thành công, hiển thị thông báo rõ ràng và đưa người dùng về màn hình đăng nhập với địa chỉ email đã xác thực.
3. **Given** người dùng chưa nhận được mã OTP đăng ký, **When** hết đồng hồ chờ 60 giây và nhấn "Gửi lại mã OTP", **Then** ứng dụng yêu cầu gửi lại OTP mục đích đăng ký cho email đó và đặt lại bộ đếm 60 giây; người dùng cũng có thể quay lại sửa email nếu nhập nhầm.
4. **Given** mật khẩu thiếu chữ cái/chữ số, số điện thoại không đúng chuẩn Việt Nam, email bị trùng hoặc OTP sai/hết hạn, **When** thực hiện bước tương ứng, **Then** ứng dụng hiển thị lỗi rõ ràng tại trường nhập liệu hoặc khung thông báo lỗi mà không làm mất dữ liệu đang nhập.

---

### User Story 3 - Đổi Mật Khẩu Khi Đã Đăng Nhập (Priority: P2)

Người dùng đang đăng nhập mở màn hình "Đổi mật khẩu" từ tab cá nhân để cập nhật mật khẩu bằng mật khẩu hiện tại, mật khẩu mới đạt chuẩn độ mạnh (chữ cái + chữ số) và xác nhận trùng khớp.

**Why this priority**: Bảo vệ an toàn tài khoản trực tiếp ngay trên thiết bị di động.

**Independent Test**: Có thể kiểm thử độc lập tại màn hình đổi mật khẩu với các ca thiếu chữ/số, không khớp xác nhận, sai mật khẩu hiện tại từ máy chủ và đổi thành công.

**Acceptance Scenarios**:

1. **Given** người dùng mở màn hình đổi mật khẩu, **When** nhập mật khẩu hiện tại, mật khẩu mới 6–255 ký tự gồm ít nhất 1 chữ cái và 1 chữ số cùng xác nhận trùng khớp, **Then** ứng dụng gửi kèm xác nhận mật khẩu, cập nhật thành công, xóa trắng dữ liệu nhạy cảm trên màn hình và quay lại màn hình cá nhân.
2. **Given** mật khẩu mới thiếu chữ cái hoặc chữ số hoặc xác nhận không khớp, **When** nhấn cập nhật, **Then** ứng dụng chặn gửi yêu cầu và báo quy chuẩn ngay trên giao diện; nếu máy chủ báo sai mật khẩu hiện tại, ứng dụng hiển thị đúng nội dung lỗi từ máy chủ.

---

### User Story 4 - Xem, Cập Nhật Hồ Sơ Cá Nhân & Ảnh Đại Diện (Priority: P2)

Người dùng xem hồ sơ trên tab cá nhân (họ tên, email chỉ đọc, vai trò hợp lệ không hiển thị nhãn Quản trị viên, ảnh đại diện) và chỉnh sửa họ tên, số điện thoại Việt Nam, ảnh đại diện mà không thêm trường tiểu sử (`bio`). Ứng dụng kiểm tra định dạng ảnh hợp lệ và dung lượng tối đa 5 MB trước khi xin chữ ký tải ảnh, bỏ qua gửi cập nhật thừa khi không có thay đổi và xử lý nhã nhặn khi người dùng từ chối quyền thư viện ảnh.

**Why this priority**: Giữ thông tin liên hệ và ảnh nhận diện nhất quán giữa ứng dụng di động và cổng web.

**Independent Test**: Có thể kiểm thử độc lập trên tab cá nhân và màn hình chỉnh sửa hồ sơ: kiểm tra khóa sửa email, kiểm tra xác thực số điện thoại và chặn no-op khi không đổi, chọn ảnh sai định dạng/quá 5 MB/từ chối quyền thư viện, và cập nhật ảnh/họ tên thành công.

**Acceptance Scenarios**:

1. **Given** người dùng xem tab cá nhân hoặc mở màn hình chỉnh sửa hồ sơ, **When** quan sát thông tin tài khoản, **Then** trường email luôn bị khóa chỉ đọc, không có trường tiểu sử (`bio`), không hiển thị nhãn vai trò Quản trị viên, và các giá trị `Customer` / `Owner` hiển thị chính xác.
2. **Given** người dùng giữ nguyên thông tin không sửa gì hoặc nhập số điện thoại Việt Nam sai định dạng, **When** nhấn lưu thay đổi, **Then** ứng dụng không gọi cập nhật thừa nếu không có thay đổi nào và chặn ngay nếu số điện thoại sai chuẩn.
3. **Given** người dùng chọn ảnh đại diện mới từ thư viện ảnh của thiết bị, **When** tệp là ảnh `JPEG`/`PNG`/`WEBP` tối đa 5 MB, **Then** ảnh được tải lên và cập nhật vào hồ sơ; nếu từ chối quyền thư viện ảnh hoặc chọn tệp quá 5 MB / sai định dạng, ứng dụng thông báo rõ ràng mà không xin chữ ký tải ảnh hay làm sập màn hình.

---

### User Story 5 - Khôi Phục Mật Khẩu Quên Qua Email OTP `RESET` (Priority: P2)

Người dùng chưa đăng nhập thực hiện đủ 3 bước quên mật khẩu: nhập email nhận mã OTP mục đích `RESET`, xác thực OTP 6 chữ số (chỉ chuyển sang bước đặt lại mật khẩu khi nhận được mã xác thực tạm hợp lệ từ máy chủ, không dùng giá trị giữ chỗ giả), và đặt mật khẩu mới đủ độ mạnh.

**Why this priority**: Cho phép người dùng tự khôi phục tài khoản an toàn mà không cần hỗ trợ ngoài ứng dụng.

**Independent Test**: Có thể kiểm thử độc lập qua chuỗi 3 màn hình Quên mật khẩu -> Xác thực OTP -> Đặt lại mật khẩu, bao gồm kiểm tra chặn chuyển màn nếu thiếu mã đặt lại mật khẩu từ máy chủ và kiểm tra độ mạnh mật khẩu mới.

**Acceptance Scenarios**:

1. **Given** người dùng mở màn hình quên mật khẩu và nhập email hợp lệ, **When** gửi yêu cầu OTP, **Then** ứng dụng gọi gửi OTP với mục đích `RESET` và chuyển sang màn xác thực OTP với bộ đếm 60 giây gửi lại.
2. **Given** người dùng nhập đủ 6 chữ số OTP ở luồng `RESET`, **When** máy chủ xác thực thành công và trả về mã đặt lại mật khẩu hợp lệ, **Then** ứng dụng chuyển sang màn hình đặt mật khẩu mới; nếu phản hồi thiếu mã đặt lại mật khẩu hợp lệ, ứng dụng báo lỗi và giữ người dùng tại màn OTP (tuyệt đối không tạo chuỗi giả).
3. **Given** người dùng ở màn đặt lại mật khẩu nhập mật khẩu mới 6–255 ký tự gồm ít nhất 1 chữ cái và 1 chữ số trùng khớp xác nhận, **When** lưu thành công, **Then** ứng dụng thông báo và quay về màn hình đăng nhập.

---

### User Story 7 - Đăng Ký Trở Thành Chủ Nhà (Nâng Cấp Nội Bộ & Đăng Ký Khách Vãng Lai) (Priority: P2)

Ứng dụng hỗ trợ đầy đủ cả hai luồng đăng ký Chủ nhà trên thiết bị di động (`Q-02`):
1. **Luồng nâng cấp tài khoản Khách hàng đang đăng nhập**: chỉ hiển thị lối vào cho tài khoản Khách hàng (ẩn đối với tài khoản đã là Chủ nhà hoặc hiển thị rõ trạng thái hiện tại), thu thập tên cơ sở kinh doanh, địa chỉ kinh doanh, tùy chọn tải ảnh từ thiết bị hoặc nhập URL giấy tờ định danh, tùy chọn mô tả, bắt buộc xác thực Email OTP 6 chữ số mục đích `OWN` cho email của tài khoản, gửi hồ sơ và đồng bộ ngay trạng thái hồ sơ sang "Đang chờ duyệt".
2. **Luồng đăng ký mới cho Khách vãng lai chưa có tài khoản**: truy cập từ màn hình Đăng nhập, Đăng ký hoặc tab Cá nhân khách vãng lai; thu thập thông tin tài khoản, thông tin kinh doanh, tùy chọn nhập URL giấy tờ định danh (không gọi luồng tải tệp yêu cầu phiên đăng nhập), tùy chọn mô tả, bắt buộc xác thực Email OTP 6 chữ số mục đích `OWN`, gửi hồ sơ và hiển thị xác nhận mã đơn cùng trạng thái chờ duyệt và nút quay về đăng nhập.

**Why this priority**: Hoàn thiện đầy đủ nghiệp vụ đăng ký Chủ nhà trên nền tảng di động thay thế luồng gửi rỗng chưa hoàn chỉnh trước đây.

**Independent Test**: Có thể kiểm thử độc lập từng luồng trên thiết bị di động: (a) Khách hàng nâng cấp với `OWN` OTP + tên/địa chỉ cơ sở + ảnh/URL giấy tờ và thấy trạng thái chuyển thành "Đang chờ duyệt"; (b) Khách vãng lai đăng ký Chủ nhà từ màn đăng nhập với `OWN` OTP, đổi email tự động xóa mã OTP đã xác thực trước đó, nhập URL giấy tờ và hoàn tất gửi đơn chờ duyệt.

**Acceptance Scenarios**:

1. **Given** khách hàng (`Customer`) đang đăng nhập mở mục đăng ký Chủ nhà từ tab cá nhân ở trạng thái chưa đăng ký hoặc bị từ chối, **When** nhập tên cơ sở kinh doanh, địa chỉ kinh doanh, tùy chọn tải ảnh hoặc nhập URL giấy tờ định danh, tùy chọn mô tả, lấy và xác thực mã OTP 6 chữ số mục đích `OWN` gửi tới email tài khoản rồi nhấn gửi, **Then** ứng dụng gửi hồ sơ đầy đủ và cập nhật ngay trạng thái người dùng hiện tại sang "Đang chờ duyệt".
2. **Given** người dùng đã là Chủ nhà (`Owner`) hoặc đang có hồ sơ ở trạng thái "Đang chờ duyệt", **When** kiểm tra tab cá nhân hoặc màn hình nâng cấp Chủ nhà, **Then** tài khoản đã là Chủ nhà không còn bị hiển thị nhầm nút gửi nâng cấp như Khách hàng và trạng thái chờ duyệt chặn gửi đơn trùng lặp.
3. **Given** khách vãng lai mở màn hình đăng ký Chủ nhà từ màn hình Đăng nhập, Đăng ký hoặc tab Cá nhân, **When** nhập thông tin cá nhân, thông tin cơ sở kinh doanh, tùy chọn URL giấy tờ định danh và mô tả, xác thực Email OTP mục đích `OWN` cho email đăng ký rồi nhấn hoàn tất, **Then** ứng dụng gửi hồ sơ Chủ nhà mới và hiển thị xác nhận mã đơn ở trạng thái chờ phê duyệt kèm nút chuyển tới màn đăng nhập.
4. **Given** khách vãng lai thay đổi địa chỉ email sau khi đã gửi hoặc xác thực mã OTP `OWN`, **When** giá trị email khác với email đã xác thực, **Then** mã xác thực OTP cũ lập tức bị hủy hiệu lực để buộc xác thực lại cho đúng email mới.

---

### Edge Cases

- Khi phản hồi đăng nhập chỉ chứa cặp mã phiên mà chưa kèm đối tượng hồ sơ người dùng: ứng dụng phải tải tiếp thông tin người dùng hiện tại để kiểm tra vai trò trước khi hoàn tất đăng nhập; nếu tải hồ sơ thất bại hoặc trả về Quản trị viên, toàn bộ mã phiên vừa nhận phải bị xóa ngay.
- Khi có lỗi mạng hoặc hết phiên khi đang mở đồng thời nhiều màn hình: chỉ làm mới phiên một lần cho các lời gọi đồng thời, bỏ qua làm mới đối với các thao tác xác thực và OTP để tránh vòng lặp vô hạn, và chạy dọn sạch hoàn chỉnh kho lưu trữ khi hết phiên.
- Khi người dùng nhập khoảng trắng ở đầu/cuối email, số điện thoại, họ tên, tên cơ sở, địa chỉ, mô tả hoặc URL: chuỗi được cắt khoảng trắng thừa hợp lý mà không nuốt dấu cách giữa các từ trong khi đang gõ tên/địa chỉ.
- Khi người dùng từ chối quyền thư viện ảnh khi đổi ảnh đại diện hoặc tải ảnh giấy tờ nâng cấp Chủ nhà: hiển thị cảnh báo hướng dẫn cấp quyền, giữ nguyên trạng thái biểu mẫu hiện tại và không phát sinh lỗi ngoài tầm kiểm soát.
- Khi tệp ảnh chọn từ thư viện có dung lượng vượt quá 5 MB hoặc không phải định dạng ảnh cho phép (`JPEG`, `PNG`, `WEBP`): chặn ngay trước khi gửi yêu cầu xin chữ ký tải lên.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: Ứng dụng PHẢI gắn phạm vi khách hàng cho mọi yêu cầu đăng nhập mật khẩu trên thiết bị di động, tải hồ sơ người dùng nếu phản hồi đăng nhập chưa kèm dữ liệu người dùng, và PHẢI từ chối mọi tài khoản Quản trị viên ở cả đăng nhập mới lẫn lúc khởi động ứng dụng kèm xóa sạch dữ liệu phiên lưu trữ bảo mật.
- **FR-002**: Ứng dụng PHẢI chuẩn hóa trích xuất thông điệp lỗi từ máy chủ (kể cả mảng thông báo lỗi, lỗi mạng, quá thời gian chờ) cho toàn bộ các màn hình thuộc `UC-01`, thay thế hoàn toàn thông điệp lỗi kỹ thuật thô hoặc thông báo chung thiếu ngữ cảnh.
- **FR-003**: Bộ điều phối phiên của ứng dụng PHẢI loại trừ mọi yêu cầu xác thực và OTP khỏi cơ chế tự làm mới khi nhận mã lỗi chưa xác thực, đồng thời bảo đảm dọn sạch toàn bộ dữ liệu phiên cục bộ khi không thể làm mới phiên.
- **FR-004**: Chức năng đăng xuất (và xử lý hết hạn phiên bắt buộc) PHẢI gửi kèm mã làm mới khi gọi đăng xuất phía máy chủ và PHẢI xóa dứt điểm mã truy cập, mã làm mới, mã thông báo đẩy thiết bị, toàn bộ vé đặt phòng lưu ngoại tuyến cùng bộ nhớ đệm truy vấn máy chủ ngay cả khi yêu cầu đăng xuất gặp lỗi mạng hoặc máy chủ từ chối.
- **FR-005**: Màn hình đổi mật khẩu PHẢI yêu cầu mật khẩu hiện tại, mật khẩu mới tuân thủ chuẩn độ mạnh mật khẩu tại `FR-008`, và xác nhận khớp mật khẩu mới, đồng thời gửi kèm trường xác nhận mật khẩu và báo lỗi cụ thể khi thất bại.
- **FR-006**: Giao diện hồ sơ và chỉnh sửa hồ sơ PHẢI giữ email ở trạng thái chỉ đọc không thể chỉnh sửa, chỉ cho phép cập nhật họ tên (`1–255`), số điện thoại hợp lệ theo `FR-008` và ảnh đại diện (`http(s)://...`, `<= 500`), KHÔNG hiển thị trường tiểu sử (`bio`) và KHÔNG gán nhãn "Quản trị viên" trên ứng dụng di động.
- **FR-007**: Ứng dụng PHẢI kiểm tra định dạng (`JPEG`, `PNG`, `WEBP`) và dung lượng tệp ảnh (`> 0` và `<= 5 MB`) trước khi xin chữ ký tải ảnh đại diện hoặc giấy tờ nâng cấp Chủ nhà, xử lý an toàn khi người dùng từ chối quyền thư viện ảnh, và bỏ qua yêu cầu cập nhật hồ sơ nếu dữ liệu không thay đổi.
- **FR-008**: Ứng dụng PHẢI áp dụng thống nhất chuẩn số điện thoại Việt Nam (bắt đầu bằng `0` hoặc `+84`, theo sau từ 8 đến 10 chữ số, tối đa 50 ký tự) và độ mạnh mật khẩu (`6–255` ký tự, ít nhất 1 chữ cái và 1 chữ số) trên mọi biểu mẫu tạo/đổi/đặt lại mật khẩu và đăng ký.
- **FR-009**: Luồng quên mật khẩu PHẢI truyền rõ mục đích `RESET` khi gửi/gửi lại/xác thực OTP 6 chữ số, chỉ cho phép chuyển sang màn hình đặt lại mật khẩu khi nhận được mã xác thực đặt lại mật khẩu thực tế hợp lệ (loại bỏ hoàn toàn giá trị giữ chỗ giả), và xác thực độ mạnh mật khẩu mới trước khi hoàn tất.
- **FR-010**: Luồng đăng ký tài khoản Khách hàng PHẢI không lưu phiên đăng nhập sau khi tạo tài khoản, mà PHẢI điều hướng sang bước xác thực Email OTP 6 chữ số kích hoạt tài khoản kèm đếm ngược 60 giây gửi lại OTP mục đích `REG`, cho phép quay lại sửa email và điều hướng về màn hình đăng nhập với email điền sẵn khi hoàn tất.
- **FR-011**: Ứng dụng PHẢI cung cấp đầy đủ hai đường dẫn đăng ký Chủ nhà: (a) nâng cấp từ tài khoản Khách hàng đang đăng nhập tại màn hình nâng cấp trong tab Cá nhân (chỉ hiển thị cho Khách hàng, không hiển thị lối vào cho Chủ nhà hiện hữu) và (b) đăng ký mới công khai cho Khách vãng lai tại màn hình đăng ký Chủ nhà liên kết từ Đăng nhập, Đăng ký và tab Cá nhân khách vãng lai.
- **FR-012**: Cả hai đường dẫn đăng ký Chủ nhà PHẢI thu thập tên cơ sở kinh doanh (`1–255`), địa chỉ kinh doanh (`1–500`), tùy chọn đường dẫn giấy tờ định danh (`<= 500`), tùy chọn mô tả (`<= 2000`) và PHẢI xác thực Email OTP 6 chữ số mục đích `OWN` trước khi nộp đơn; riêng luồng khách vãng lai PHẢI thu thập thêm thông tin tài khoản (họ tên `1–255`, email hợp lệ, số điện thoại chuẩn theo `FR-008`, mật khẩu mạnh + xác nhận theo `FR-005`) và chỉ nhận đường dẫn URL HTTP(S) cho giấy tờ định danh (không gọi luồng tải tệp yêu cầu đăng nhập), đồng thời hủy hiệu lực mã OTP đã xác thực nếu email bị chỉnh sửa.
- **FR-013**: Màn hình nâng cấp Chủ nhà của Khách hàng đã đăng nhập PHẢI hiển thị đúng trạng thái xét duyệt hiện tại (Chưa đăng ký, Đang chờ duyệt, Đã phê duyệt, Bị từ chối), chặn gửi trùng đơn khi đang chờ duyệt hoặc đã được duyệt, cho phép nộp lại khi bị từ chối và cập nhật ngay trạng thái người dùng cục bộ sau khi nộp thành công.

### Key Entities

- **Hồ sơ tài khoản di động (`User`)**: Lưu trữ thông tin định danh (`id`, `email` chỉ đọc), vai trò (`Customer` hoặc `Owner`; `Admin` bị chặn), trạng thái hoạt động, trạng thái hồ sơ Chủ nhà (`NONE`, `PENDING`, `APPROVED`, `REJECTED`) và hồ sơ cá nhân (`fullName`, `phoneNumber`, `avatarUrl`).
- **Kho bảo mật thiết bị (`DeviceSessionStorage`)**: Đại diện các khóa nhạy cảm lưu an toàn trên thiết bị gồm mã truy cập, mã làm mới, mã thông báo đẩy thiết bị và các vé điện tử check-in lưu ngoại tuyến.
- **Phiên xác thực Email OTP (`OtpChallenge`)**: Đại diện mã OTP 6 chữ số gắn với địa chỉ email, mục đích nghiệp vụ (`REG`, `RESET`, `OWN`), thời gian đếm ngược gửi lại 60 giây và mã xác nhận tạm thời cho các thao tác đặt lại mật khẩu / đăng ký Chủ nhà.
- **Hồ sơ đăng ký Chủ nhà (`OwnerApplicationSubmission`)**: Dữ liệu đề nghị mở quyền Chủ nhà gồm tên cơ sở kinh doanh, địa chỉ kinh doanh, đường dẫn giấy tờ định danh (tùy chọn), mô tả hoạt động (tùy chọn) và mã xác thực OTP `OWN`.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: 100% các luồng thuộc `UC-01` (`UC-01.1` đến `UC-01.7`) hoạt động đầy đủ trên các màn hình di động tương ứng và vượt qua toàn bộ kiểm thử đơn vị lẫn kiểm thử tích hợp luồng di động đầu-cuối cùng kiểm tra kiểu tĩnh không lỗi.
- **SC-002**: 100% lần đăng nhập hoặc khôi phục phiên lúc khởi động bằng tài khoản Quản trị viên bị từ chối và xóa sạch khóa phiên bảo mật ngay lập tức, không cho phép truy cập dữ liệu người dùng.
- **SC-003**: 100% thao tác đăng xuất hoặc hết hạn phiên bắt buộc xóa sạch cả khóa phiên, mã thông báo đẩy thiết bị, vé check-in ngoại tuyến và bộ nhớ đệm truy vấn ngay cả khi thiết bị mất kết nối mạng.
- **SC-004**: 100% biểu mẫu đầu vào (số điện thoại, mật khẩu, OTP 6 chữ số, URL giấy tờ, kích thước/định dạng ảnh tải lên) phát hiện và chặn dữ liệu không hợp lệ ngay trên thiết bị trước khi phát sinh yêu cầu mạng thừa.
- **SC-005**: Khách hàng đăng ký mới luôn đi qua quy trình xác thực Email OTP 6 chữ số để kích hoạt tài khoản trước khi đăng nhập, không bao giờ bị lưu phiên chưa kích hoạt.
- **SC-006**: Cả Khách hàng đang đăng nhập lẫn Khách vãng lai hoàn tất nộp hồ sơ đăng ký Chủ nhà kèm xác thực Email OTP `OWN` và nhìn thấy ngay trạng thái "Đang chờ duyệt" hoặc xác nhận hồ sơ thành công sau 1 lượt gửi.

## Assumptions

- Máy chủ backend `be-datn` đã hoàn tất hợp đồng `UC-01` (`audience: "client"`, `POST /auth/verify-email`, `POST /otp/send` & `POST /otp/verify` hỗ trợ `REG`/`RESET`/`OWN`, `PATCH /users/me` không có `bio`, `POST /upload/signature`, `POST /users/me/owner-request`, `POST /auth/owner-register`).
- Các quyết định nghiệp vụ `Q-01` (scope khách hàng chặn Admin), `Q-02` (hỗ trợ cả hai đường dẫn nâng cấp nội bộ và đăng ký khách vãng lai kèm OTP `OWN`), và `Q-03` (hồ sơ cá nhân theo ERD Tuần 5 không có `bio`) tiếp tục áp dụng đồng bộ trên `mobile-app`.
- Do ứng dụng di động sử dụng Expo / React Native không chạy trình duyệt web cho người dùng cuối, kiểm thử E2E tự động ở mức tích hợp điều hướng đa màn hình kết hợp giả lập mạng và kho lưu trữ bảo mật đại diện cho tiêu chuẩn E2E trên repo này.
