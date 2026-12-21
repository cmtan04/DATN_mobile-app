# Rà soát giao diện UC-01 trên Mobile

**Trạng thái Spec Kit** [SẴN SÀNG]

- **Đăng nhập** dẫn đến **Đăng ký**, **Quên mật khẩu**, **Xác thực OTP**, **Đặt lại mật khẩu** và **Đăng ký làm Chủ cơ sở** (UC-01.1, UC-01.5–.7). [Điều hướng xác thực](../src/app/navigation/AuthNavigator.tsx)
- Tab **Cá nhân** có nút đăng xuất, thông tin cá nhân, đổi mật khẩu và đăng ký làm Chủ cơ sở. Khách vãng lai và khách đã đăng nhập có điểm vào riêng cho luồng Chủ cơ sở (UC-01.2–.4, UC-01.7). [Màn hình Cá nhân](../src/modules/user/screens/ProfileScreen.tsx) · [Điều hướng chính](../src/app/navigation/RootNavigator.tsx)

## Phát hiện

1. **UC-01.5 và UC-01.6 — Hàng OTP rộng hơn vùng nội dung ở màn hình 320 dp.** Sáu ô cố định 48 dp cần 288 dp, trong khi màn hình chỉ còn 280 dp sau lề ngang 20 dp mỗi bên. Cho các ô co theo chiều rộng khả dụng. [OtpInput](../src/modules/auth/components/OtpInput.tsx#L101) · [OtpVerifyScreen](../src/modules/auth/screens/OtpVerifyScreen.tsx#L265)
2. **Thao tác với trình đọc màn hình thiếu nhãn.** Nhãn hiển thị của `AuthInput` chưa được gắn vào trường nhập. Nút hiện/ẩn mật khẩu và từng ô OTP cũng chưa có nhãn mô tả tác vụ. Gắn tên truy cập cho các điều khiển này. [AuthInput](../src/modules/auth/components/AuthInput.tsx#L55) · [OtpInput](../src/modules/auth/components/OtpInput.tsx#L66)

**Kiểm chứng.** Jest đạt 6/6 kịch bản điều hướng với API giả lập. Hai phát hiện trên được xác định qua mã nguồn giao diện.
