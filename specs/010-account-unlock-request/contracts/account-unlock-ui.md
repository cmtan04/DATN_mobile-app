# UI Contract: account-unlock-request

| Khi | Lời gọi |
|---|---|
| Đăng nhập, "Kiểm tra lại" | `POST /auth/sign-in` như hiện nay; đọc thêm `code`, `lock` trong lỗi `401` |
| Gửi yêu cầu | `POST /auth/unlock-requests` `{ email, password, message }` → `201 UnlockRequest`; `401`, `409`, `429` kèm `message` |

| Nơi | Câu |
|---|---|
| Tiêu đề | "Tài khoản bị khóa từ <thời điểm>" hoặc "Tài khoản đang bị khóa" |
| Thời điểm | `HH:mm DD/MM/YYYY`, giờ Việt Nam |
| Lý do trống | "Không có lý do được lưu" |
| Nút | "Gửi yêu cầu mở khóa", "Kiểm tra lại", "Dùng tài khoản khác" |
| Ghi chú | "Kết quả được gửi qua email và hiện ở đây khi bạn đăng nhập lại." |
