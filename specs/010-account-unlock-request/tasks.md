# Tasks: Yêu cầu mở khóa tài khoản trên ứng dụng di động

**Input**: [plan.md](plan.md), [spec.md](spec.md), [quickstart.md](quickstart.md). Viết test trước, thấy thất bại, rồi mới viết code.

- [ ] T001 Chạy typecheck, unit, E2E giả lập làm mốc
- [ ] T002 Thêm ca thất bại cho kịch bản 1 đến 10 vào `e2e/uc01-account-unlock.e2e.test.tsx`, ca đọc `lock` vào `src/shared/utils/apiError.test.ts` (FR-001 đến FR-007)
- [ ] T003 Thêm API, kiểu, `BlockedAccount`; nối vào `SignInScreen` (FR-001 đến FR-008)
- [ ] T004 Thêm tài khoản bị khóa vào `src/shared/services/mock/mobileMockAdapter.ts` kèm test (FR-009)
- [ ] T005 Viết một ca trong `e2e/uc07-customer-api-live.e2e.test.tsx`, dùng lại backend tạm có sẵn (kịch bản 11); chạy toàn bộ quickstart (SC-001 đến SC-003)
- [ ] T006 Cập nhật `docs/task.md`, `docs/usecase-audit.md` (UC-01.1)

Thứ tự: T001 → T002 → T003 → T004 → T005 → T006.
