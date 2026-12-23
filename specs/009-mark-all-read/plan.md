# Implementation Plan: Nút đánh dấu tất cả thông báo là đã đọc

**Branch**: `009-mark-all-read` | **Date**: 2026-12-24 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `/specs/009-mark-all-read/spec.md`

## Summary

Thêm một nút vào màn hình Thông báo, gọi `PATCH /notifications/read-all` rồi cập nhật bộ nhớ đệm sau khi có xác nhận. Lý do ở [research.md](research.md).

## Technical Context

**Language/Version**: TypeScript 6

**Primary Dependencies**: Expo 57, React Native 0.86, TanStack Query 5, Axios. Không thêm dependency.

**Storage**: Không có; bộ nhớ đệm TanStack Query

**Testing**: Jest, Testing Library (giả lập API và live với `be-datn` thật)

**Project Type**: mobile app, chỉ Android

**Performance Goals**: Một yêu cầu cho mỗi lần bấm

**Constraints**: Không sửa `package.json`, `.env`, cấu hình; cần backend spec 020

**Scale/Scope**: 2 user story, 9 yêu cầu, 1 nút

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Nguyên tắc | Kết quả |
|---|---|
| I. Tách module | Đạt. Chỉ sửa `src/modules/user` và dữ liệu mẫu; không đổi điều hướng |
| II. Phiên client | Đạt. Gọi qua Axios client chung; phía do token quyết định |
| III. Thời gian thực | Đạt. SSE và push giữ nguyên |
| IV. Trải nghiệm di động | Đạt. Nút cao ít nhất 44, có vai trò và trạng thái cho trình đọc màn hình; dữ liệu server ở TanStack Query |
| V. Đơn giản, kiểm chứng | Đạt. Thành phần có sẵn của React Native; chạy typecheck và test |

Kiểm tra lại sau thiết kế: đạt.

## Blast radius

Chỉ thêm hàm mới và một nút. `useMarkNotificationRead` không đổi.

## Project Structure

### Documentation (this feature)

```text
specs/009-mark-all-read/
├── spec.md, plan.md, research.md, data-model.md, quickstart.md, tasks.md
├── contracts/mark-all-read.md
└── checklists/{requirements,ux}.md
```

### Source Code (repository root)

```text
src/modules/user/services/userService.ts  # gọi API
src/modules/user/hooks/useUserQueries.ts  # useMarkAllNotificationsRead
src/modules/user/screens/NotificationsScreen.tsx  # nút
src/shared/services/mock/mobileMockAdapter.ts  # API dữ liệu mẫu
```

**Structure Decision**: Sửa tại chỗ, không thêm module.

## Complexity Tracking

Không có vi phạm.
