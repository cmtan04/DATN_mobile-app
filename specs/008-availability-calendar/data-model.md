# Data Model: Lịch số phòng trống

Không có dữ liệu lưu lại. Các kiểu dưới đây chỉ sống trong màn hình.

## RoomCounts
Bảng tra từ ngày (`YYYY-MM-DD`) hoặc giờ (`7`–`22`) sang số phòng.

- `count`: số nguyên >= 0, hoặc `undefined` khi đang tải hay lỗi. `0` là hết phòng.

## NightSelection
- `start`: `YYYY-MM-DD`, hoặc rỗng khi chưa chọn.
- `end`: `YYYY-MM-DD`, sau `start`; rỗng khi còn chờ ngày trả, lúc đó tính 1 đêm.
- Các đêm từ `start` đến trước `end` không được có `count` bằng 0.

Chuyển trạng thái: chưa chọn → chờ ngày trả → đủ kỳ → (chạm ngày khác) chờ ngày trả.

## HourSelection
- `start`: giờ bắt đầu, `7`–`22`.
- `end`: giờ kết thúc, tối đa `23`; `end - start` không nhỏ hơn số giờ tối thiểu.
- `isOpen`: đang chờ chạm giờ cuối.
- Mọi giờ trong khoảng không được có `count` bằng 0.
