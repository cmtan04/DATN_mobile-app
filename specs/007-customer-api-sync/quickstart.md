# Quickstart: kiểm chứng

## Chuẩn bị
- MySQL local cổng 3306.
- `be-datn` ở bản có spec 015, đã `npm run build`.

## Lệnh (chạy trong `CODE/mobile-app`, PowerShell)

```powershell
npm run typecheck
```
```powershell
npm test
```
```powershell
npm run test:e2e
```
```powershell
$env:LIVE_E2E='1'; npx jest e2e/uc07-customer-api-live.e2e.test.tsx --runInBand
```

Các bài live cũ: đặt `LIVE_E2E=1` rồi chạy từng tệp `e2e/uc01`–`uc06-live-fullstack.e2e.test.tsx` với `--runInBand`. Bài `uc04`–`uc06` dùng tệp hỗ trợ ở `fe-datn` hoặc `cms-datn`, nên cần có hai repo đó cạnh `mobile-app`.

Kỳ vọng: 0 lỗi, mọi test đạt; sau bài live không còn schema `uc07_mobile_e2e_*`.

## Kịch bản live
1. Lấy ngân hàng, hủy đơn đã cọc còn hơn 72 giờ bằng `bankBin`; đơn hiện "Chờ duyệt hoàn tiền".
2. Đơn cần cập nhật tài khoản: gửi tài khoản mới, trạng thái về chờ duyệt; gửi lần nữa nhận 409.
3. Đơn chờ khách phản hồi: gửi "Tôi đã đến", đơn sang đang xem xét; gửi lần nữa nhận 409.
4. Gửi câu hỏi; khách vãng lai chưa thấy, người hỏi thấy; câu có số điện thoại bị từ chối.
5. Vé của đơn còn hơn 72 giờ không có số; đơn còn dưới 72 giờ có số.

## Kiểm tay trên máy
Nút gọi, liên kết Zalo, bàn phím không che form, chạm thông báo đẩy. Thông báo đẩy cần Firebase thật.
