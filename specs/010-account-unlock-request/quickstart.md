# Quickstart: account-unlock-request

```powershell
npm run typecheck; npm test; npm run test:e2e
$env:LIVE_E2E = '1'; npx jest e2e/uc07-customer-api-live; Remove-Item Env:LIVE_E2E
```

| # | Kịch bản | Kết quả mong đợi |
|---|---|---|
| 1 | Đăng nhập tài khoản bị khóa có `lock` | Lý do, thời điểm; không còn ô đăng nhập; không lưu token, mật khẩu |
| 2 | `reason`, `lockedAt` rỗng | Câu thay thế |
| 3 | Sai mật khẩu; `AUTH_ACCOUNT_BLOCKED` không có `lock` | Chỉ câu báo lỗi, ô đăng nhập còn nguyên |
| 4 | Gửi lời nhắn có khoảng trắng hai đầu, bấm hai lần | Một `POST` đã cắt; hiện đang chờ |
| 5 | Lời nhắn trống; giới hạn 1000 | Báo tại ô; không gửi |
| 6 | Yêu cầu trước bị từ chối | Lý do từ chối, lời nhắn cũ, ô gửi |
| 7 | Gửi bị `401`, `409`; gửi không có trả lời, `5xx` | Câu của máy chủ; "Chưa rõ kết quả"; lời nhắn còn nguyên, vẫn ở phần này |
| 8 | "Kiểm tra lại": thành công; vẫn khóa; `401` khác; `429`; mất mạng | Vào ứng dụng; cập nhật; về ô đăng nhập; giữ nguyên kèm lỗi (hai ca cuối) |
| 9 | Đang gửi hoặc đang kiểm tra | Mọi nút khác bị khóa |
| 10 | "Dùng tài khoản khác" | Ô đăng nhập, email và mật khẩu trống, không còn lý do |
| 10c | Kiểm tra tiếp cận | Nút có vai trò và tên, kể cả khi đang chờ; ô nhập có tên; trạng thái mới được đọc lên; nút cao 44pt trở lên; bàn phím mở vẫn cuộn tới được nút |
| 11 | Live: khóa, gửi, từ chối, gửi lại, mở khóa, "Kiểm tra lại" | Đúng dữ liệu trong DB; vào được ứng dụng |
