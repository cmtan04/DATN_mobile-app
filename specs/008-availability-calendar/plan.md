# Implementation Plan: Lịch số phòng trống ở trang chi tiết

**Branch**: `008-availability-calendar` | **Date**: 2026-12-23 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `/specs/008-availability-calendar/spec.md`

## Summary

Thay ô ngày, ba mốc giờ và nút kiểm tra trong `AvailabilityCheckerCard` bằng dải ngày và lưới giờ có số phòng. Số phòng lấy từ `GET /booking/available-rooms` sẵn có, mỗi đêm hoặc mỗi khung giờ một lần gọi, qua TanStack Query. Quy tắc chọn nằm trong hàm thuần, dùng chung cho dải ngày và lịch tháng.

## Technical Context

**Language/Version**: TypeScript 6, React 19

**Primary Dependencies**: Expo 57, React Native 0.86, TanStack Query 5 (đều có sẵn)

**Storage**: N/A, chỉ bộ nhớ đệm của TanStack Query

**Testing**: Jest + jest-expo + RNTL; E2E giả lập; E2E với backend thật khi backend sửa xong

**Target Platform**: Android

**Project Type**: mobile-app

**Performance Goals**: mở trang tối đa 15 lần gọi (14 đêm + 1 báo giá); lịch tháng tối đa 31 lần

**Constraints**: backend giới hạn 300 lần/phút cho mỗi IP; vùng chạm tối thiểu 44; WCAG AA; không thêm thư viện

**Scale/Scope**: 1 thẻ và 1 bảng lịch sửa; 1 tệp hàm thuần và 1 component mới

## Constitution Check

| Nguyên tắc | Kết quả |
|---|---|
| I. Cấu trúc module | Đạt. Code nằm trong `booking` và `location` |
| II. Token và lưu trữ an toàn | Không đụng tới |
| III. Vé ngoại tuyến | Không đụng tới |
| IV. UX, quyền, kiểu | Đạt. Dữ liệu máy chủ qua TanStack Query; lỗi hiện tiếng Việt |
| V. Đơn giản | Đạt. Dùng lại hook, dịch vụ và lịch tháng sẵn có |

Kiểm lại sau thiết kế: vẫn đạt. Không sửa tệp được bảo vệ.

## Project Structure

### Documentation (this feature)

```text
specs/008-availability-calendar/
├── spec.md, plan.md, research.md, data-model.md, quickstart.md, tasks.md
└── checklists/requirements.md
```

Không có `contracts/`: tính năng chỉ dùng API sẵn có, không đổi hợp đồng nào.

### Source Code (repository root)

```text
src/modules/booking/
├── utils/availabilitySelection.ts        # mới: quy tắc chọn đêm, chọn giờ
├── utils/availabilitySelection.test.ts   # mới
├── hooks/useBookingQueries.ts            # thêm useRoomCounts, tùy chọn cho useAvailableRooms
└── components/DateRangeModal.tsx         # thêm locationId tùy chọn để hiện số phòng
src/modules/location/components/
├── RoomCountCell.tsx                     # mới: ô ngày/giờ kèm số phòng
└── AvailabilityCheckerCard.tsx           # dải ngày, lưới giờ, báo giá tự động
e2e/
├── uc03-location-discovery.e2e.test.tsx  # đổi thao tác sang chạm ngày
└── uc05-live-fullstack.e2e.test.tsx      # như trên
```

**Structure Decision**: Giữ cấu trúc module hiện có. `LocationBookingScreen` không truyền `locationId` cho lịch nên giữ nguyên hành vi (FR-011).
