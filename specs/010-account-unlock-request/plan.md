# Implementation Plan: Yêu cầu mở khóa tài khoản trên ứng dụng di động

**Branch**: `010-account-unlock-request` | **Date**: 2026-12-24 | **Spec**: [spec.md](spec.md)

## Summary

Khi đăng nhập trả `AUTH_ACCOUNT_BLOCKED` kèm `lock`, hiện lý do và ô gửi `POST /auth/unlock-requests`. Lý do các lựa chọn ở [research.md](research.md).

## Technical Context

**Stack**: Expo 57, React Native 0.86, TanStack Query 5, Zustand 5, Axios. Không thêm dependency.

**Testing**: Jest và React Native Testing Library; E2E giả lập; E2E live qua HTTP với `be-datn` thật

**Constraints**: Không sửa cấu hình, `.env`; cần backend spec 023

**Scale/Scope**: 1 user story, 1 component mới

## Constitution Check

| Nguyên tắc | Kết quả |
|---|---|
| I. Tách module | Đạt. Tất cả trong module `auth` |
| II. Phiên client, lưu token | Đạt. Gửi yêu cầu không tạo phiên; mật khẩu không vào SecureStore |
| III. Vé QR, thông báo | Không chạm tới |
| IV. Trải nghiệm di động | Đạt. Dùng `AuthButton` có sẵn, thêm vai trò và tên; ô lời nhắn nhiều dòng là `TextInput` riêng; `KeyboardAvoidingView` như `SheetModal` |
| V. Đơn giản, kiểm chứng | Đạt. Không thư viện mới |

Kiểm tra lại sau thiết kế: đạt.

## Blast radius

Luồng đăng nhập thường, phiên và làm mới token không đổi. Chạm vào đăng nhập (auth): người dùng đã giao làm hết và merge ngày 2026-12-24.

## Source Code

```text
src/modules/auth/
├── hooks/useAuthMutations.ts                # không giữ mật khẩu trong bộ đệm
├── services/authService.ts                  # gửi yêu cầu
├── components/{AuthButton,BlockedAccount}.tsx
└── screens/SignInScreen.tsx                 # test ở e2e/uc01-account-unlock
src/shared/types/auth.ts
src/shared/utils/apiError.ts                 # đọc lock từ lỗi, kèm test
src/shared/services/mock/mobileMockAdapter.ts
e2e/uc01-account-unlock.e2e.test.tsx, e2e/uc07-customer-api-live.e2e.test.tsx   # thêm một ca
```

## Complexity Tracking

Không có vi phạm.
