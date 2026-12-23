# Data Model: 009-mark-all-read

Không thêm kiểu dữ liệu lưu trữ. Dùng danh sách thông báo đang có trong bộ nhớ đệm của TanStack Query.

| Bước | `items` | `unreadCount` |
|---|---|---|
| Đang gửi, hoặc lỗi | giữ nguyên | giữ nguyên |
| Hệ thống xác nhận | mục có lúc bấm: `isRead: true`; mục đến sau: giữ nguyên | số mục chưa đọc đến sau, thường là `0` |
| Tải lại xong | theo hệ thống | theo hệ thống |

Các trường khác của danh sách giữ nguyên.
