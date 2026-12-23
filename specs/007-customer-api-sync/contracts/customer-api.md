# API Contract: phần mobile sử dụng

Nguồn gốc: `be-datn/specs/{011,012,013,014,015}/contracts`. Lỗi dạng `{ statusCode, message, error }`.

| Endpoint | Gửi | Nhận | Lỗi cần xử lý |
|---|---|---|---|
| `GET /banks` | — | `Bank[]` | lỗi mạng: thử lại |
| `POST /transactions/cancel-booking` | `{ bookingCode, reason, bankBin?, accountNumber?, accountHolder? }` | như cũ | 400, 404, 409 đã qua giờ trả phòng, 502 đã xử lý sẵn |
| `PUT /transactions/refund-account` | `{ bookingCode, bankBin, accountNumber, accountHolder }` | `{ bookingCode, refundStatus: 'PENDING' }` | 400; 404 và 409: tải lại đơn; 429 |
| `POST /booking/:bookingCode/arrival-claim` | `{ note }` | `{ bookingCode, status: 6, noShowState: 'DISPUTED' }` | 400; 404 và 409: tải lại đơn |
| `GET /booking/me` | `status` nhận thêm `6` | thêm trường ở `UserBookingItem` | như cũ |
| `GET /booking/:bookingCode/ticket` | — | thêm `owner`, `contactOpensAt` | như cũ |
| `GET /location-questions/location/:id` | `page`, `limit` ≤ 50; token nếu có | `{ data: LocationQuestion[], meta: { page, limit, total, totalPages } }` | 404 |
| `POST /location-questions` | `{ locationId, content }` | `LocationQuestion` (201) | 400 có thông tin liên hệ, 403 chủ địa điểm, 404 địa điểm không còn mở, 409 đủ 3 câu chờ |
| `GET /locations/:id` | — | `owner` không còn `phoneNumber` | như cũ |
| `GET /locations/location-types` | — | thêm `isActive` | như cũ |

Form gửi `bankBin`, không gửi `bankName`. Thông điệp nghiệp vụ của máy chủ bằng tiếng Việt và được hiện nguyên văn; riêng 429 thay bằng thông điệp của app. Lỗi kiểm tra dữ liệu mặc định có thể là tiếng Anh, nên app kiểm tra trước khi gửi.
