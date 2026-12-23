# Research: 009-mark-all-read

## R1. Mutation riêng cạnh mutation đọc từng cái

- **Decision**: Thêm `useMarkAllNotificationsRead` vào `src/modules/user/hooks/useUserQueries.ts`, bỏ kết quả và lỗi khi truy vấn danh sách trong bộ nhớ đệm không còn là truy vấn lúc bấm.
- **Rationale**: Hai thao tác có dữ liệu gửi và cách cập nhật khác nhau, nên tách riêng. Đăng xuất xóa bộ nhớ đệm, nên so truy vấn phân biệt được cả khi đăng nhập lại cùng tài khoản; so mã người dùng thì không.
- **Alternatives considered**: Gọi API đọc từng cái theo vòng lặp (nhiều yêu cầu, sót thông báo chưa tải).

## R2. Cập nhật sau khi có xác nhận

- **Decision**: Khi thành công: hủy lần tải đang chạy, đặt những mục có trong danh sách lúc bấm thành đã đọc, số chưa đọc bằng số mục chưa đọc đến sau đó, rồi tải lại.
- **Rationale**: Hủy lần tải cũ để nó không ghi đè bằng dữ liệu trước thao tác. Thông báo đến qua SSE trong lúc chờ không bị hiện nhầm là đã đọc, kể cả khi lần tải lại lỗi. Trang cũ tải xong đúng lúc đang chờ cũng được coi là đến sau: còn dấu chưa đọc cho tới lần tải lại. Nếu trang cũ đang tải dở thì lần tải lại sẽ tải cả trang đó; khi lần tải lại này lỗi, trang cũ thiếu mà không có câu báo, và kéo để làm mới sẽ tải lại.
- **Alternatives considered**: Đổi giao diện trước rồi hoàn lại khi lỗi (trái FR-003); chỉ tải lại (dấu chưa đọc còn thêm một nhịp).

## R3. Điều kiện hiện nút

- **Decision**: Theo `unreadCount` của hệ thống, không đếm trên danh sách đang hiện.
- **Rationale**: Thông báo chưa đọc có thể nằm ngoài phần đã tải.

## R4. Giao diện

- **Decision**: Hàng riêng phía trên danh sách, không cuộn theo danh sách; vùng chạm cao ít nhất 44. Dùng nút dạng chữ và màu có sẵn.
- **Rationale**: Thêm một nút vào màn đã có, không cần hệ thống thiết kế mới. Dùng một biến ref để chặn bấm lặp ngay lập tức, và `AccessibilityInfo.announceForAccessibility` khi xong. Khi đổi phiên, trạng thái chờ được đặt lại và yêu cầu cũ không được xóa trạng thái của phiên mới.
