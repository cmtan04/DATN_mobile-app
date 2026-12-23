# Quickstart: kiểm tra lịch số phòng trống

## Tự động
```powershell
npm run typecheck
npm test
npm run test:e2e
```
Kỳ vọng: 0 lỗi kiểu, mọi test qua. Test live chạy khi backend sửa xong.

## Trên máy ảo Android (chỉ xem, không tạo đơn)
1. Mở một chỗ theo đêm: thấy 14 ngày kèm số phòng, chưa chọn ngày nào.
2. Chạm ngày nhận rồi ngày trả: giá và "Còn N phòng" tự hiện.
3. Chạm ngày hết phòng khi chưa chọn gì: không có gì xảy ra.
4. "Xem cả tháng" → tháng sau → chọn 2 đêm → xác nhận: dải ngày nhảy tới kỳ đó.
5. Mở một chỗ theo giờ: chạm giờ bắt đầu, chạm giờ cuối, xem số giờ và giá.
6. Tắt mạng, mở chỗ khác đã xem: ngày không tải được hiện "–".
