# Research: Yêu cầu mở khóa tài khoản trên ứng dụng di động

## R1. Trạng thái khóa

- **Decision**: Lấy từ lỗi gốc mà lời gọi đăng nhập ném ra; giữ `{ credentials, lock }` bằng `useState` của màn đăng nhập.
- **Rationale**: Không đưa mật khẩu và lý do vào store dùng chung.

## R2. "Kiểm tra lại"

- **Decision**: Đăng nhập lại bằng thông tin đang giữ. Có `lock`: cập nhật. Có trả lời `4xx` khác `429`, hoặc lỗi không đến từ lời gọi API: về ô đăng nhập. Còn lại: giữ nguyên kèm câu lỗi.
- **Rationale**: Máy chủ không có API đọc trạng thái khóa riêng.

## R3. Gửi yêu cầu

- **Decision**: Hàm `async` thường, có chốt chặn bấm hai lần; không dùng mutation.
- **Rationale**: Bộ đệm mutation giữ tham số và lỗi, trong đó có mật khẩu, thêm một lúc sau khi rời màn hình.
- Lời gọi đăng nhập có sẵn vẫn là mutation, nhưng bộ đệm của nó được xóa ngay sau khi có kết quả (`reset`, `gcTime: 0`).

## R4. `401` khi gửi

- **Decision**: Không cần đổi: Axios client đã bỏ qua làm mới phiên cho mọi đường dẫn `/auth/`.
- **Rationale**: Sai mật khẩu ở lời gọi này không có nghĩa là phiên hết hạn.
