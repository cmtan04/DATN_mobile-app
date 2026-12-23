# Research: Đồng bộ API khách hàng mới

## Chọn ngân hàng
- **Quyết định**: danh sách có ô tìm kiếm mở ngay trong form.
- **Lý do**: form đã nằm trong `Modal`; mở `Modal` thứ hai dễ lỗi trên iOS.
- **Đã loại**: thư viện picker (thêm phụ thuộc); gõ tay (`bankBin` rỗng khiến quản trị viên phải tự chọn ngân hàng).

## Giờ Việt Nam
- **Quyết định**: hàm `formatVnDateTime` cộng cố định 7 giờ rồi đọc bằng `getUTC*`.
- **Lý do**: Việt Nam không có giờ mùa hè; không phụ thuộc dữ liệu múi giờ của máy.

## Vé ngoại tuyến
- **Quyết định**: vẫn lưu cả vé. Khi hiện từ bộ nhớ, ẩn số sau giờ trả phòng: `endTime` nếu có, không thì 05:00 UTC của `endDate`.
- **Lý do**: khớp `stayEndOf` của backend. Khi có mạng thì dùng nguyên dữ liệu máy chủ.
- Xóa vé đã lưu khi khách hủy đơn hoặc máy chủ trả 400, 403, 404.

- Thứ tự trạng thái liên hệ, dừng ở điều kiện đúng đầu tiên:
  1. Vé không có `contactOpensAt` (vé cũ): ẩn mục.
  2. Có mạng và máy chủ trả số: hiện số. Không xét giờ của máy.
  3. Chưa tới `contactOpensAt`: hiện thời điểm mở.
  4. Đã qua giờ trả phòng, và vé ngoại tuyến hoặc đơn còn `CONFIRMED`: đã kết thúc.
  5. Có số (ngoại tuyến): hiện số.
  6. Ngoại tuyến: cần có mạng để xem số.
  7. Còn lại: chủ phòng chưa cung cấp số.

## Làm mới lịch sử đơn
- `MyBookingsScreen` giữ bản sao ở `detailBooking` và `extraBookings`, nên làm mới query là chưa đủ.
- **Quyết định**: một hàm `refreshBookings` đưa về trang 1, xóa `extraBookings`, đóng chi tiết rồi làm mới query. Gọi hàm này sau khi hủy, cập nhật tài khoản hoặc phản hồi thành công; khi hai form mới gặp 404/409; khi hủy gặp 400/404/409, vì đơn đã hủy hoặc đã bị ghi nhận không đến trả 400.
- Component form không tự làm mới: chúng gọi `onChanged` do màn truyền vào. Hai form mới đóng lại khi thành công hoặc gặp 404/409, và giữ nguyên khi gặp lỗi khác. Form hủy giữ nguyên khi gặp 400 vì có thể do tài khoản sai; đóng khi gặp 404/409.
- Bấm nút trong chi tiết: đóng chi tiết trước rồi mới mở form, không để hai `Modal` chồng nhau.
- `staleTime` mặc định là 5 phút, nên chạm thông báo phải làm mới `bookingKeys.myBookingsRoot()`.
- `MyBookings` có thể đang mở sẵn khi chạm thông báo đẩy. Cả hai đường chạm truyền tham số `refreshedAt`; màn thấy giá trị mới thì gọi `refreshBookings`.

## Xóa vé khi đăng xuất
- **Phát hiện**: `ticketUtils` ghi khóa `ticket_cache_v2_*`, còn `secureStore` đọc chỉ mục `ticket_cache_index`. Test cũ dùng khóa cũ nên không bắt được.
- **Quyết định**: xóa theo cả hai chỉ mục; thêm test ghi vé bằng `ticketCache.save` thật rồi xóa.

## Màn đích của thông báo
- Backend chỉ gửi `{ notificationId, type }`, nên màn đích chỉ dựa vào loại. Dùng chung `resolveNotificationNavigationTarget` cho đẩy và trong app.
- Câu hỏi được trả lời, đánh giá được phản hồi: chưa có mã địa điểm nên ở lại danh sách thông báo.

## Hỏi đáp
- `useInfiniteQuery`, khóa gồm mã địa điểm và mã người dùng vì kết quả khác nhau theo người gọi. Đăng xuất đã xóa toàn bộ cache.

## Kiểm thử với máy chủ thật
- Theo mẫu `uc05-live-backend.cjs`: tạo schema tạm, chạy migration, gieo dữ liệu, xóa schema khi xong. Tệp hỗ trợ đặt trong repo này để không sửa repo khác.
