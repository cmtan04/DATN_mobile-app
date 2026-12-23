# Implementation Plan: Đồng bộ API khách hàng mới

**Branch**: `007-customer-api-sync` | **Date**: 2026-12-23 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `/specs/007-customer-api-sync/spec.md`

## Summary

Nối 5 endpoint chưa dùng và các trường mới của 3 endpoint đang dùng. Mở rộng service, màn hình và theme sẵn có; thêm 6 component nhỏ để `MyBookingsScreen` không phình thêm. Không đổi backend, không thêm thư viện, không sửa tệp cấu hình.

## Technical Context

**Language/Version**: TypeScript 6, React 19

**Primary Dependencies**: Expo 57, React Native 0.86, React Navigation 7, TanStack Query 5, Zustand 5, Axios (đều có sẵn)

**Storage**: `expo-secure-store` cho vé; không lưu số tài khoản

**Testing**: Jest + jest-expo + RNTL; E2E giả lập và E2E với NestJS + MySQL local trong schema tạm

**Target Platform**: Android, iOS

**Project Type**: mobile-app

**Performance Goals**: danh sách ngân hàng tải một lần, giữ 24 giờ; hỏi đáp tải 5 câu mỗi trang

**Constraints**: giờ hiển thị luôn UTC+7; vé xem được khi mất mạng

**Scale/Scope**: 3 màn sửa (đơn, vé, địa điểm) và màn thông báo; 6 component mới

## Constitution Check

| Nguyên tắc | Kết quả |
|---|---|
| I. Cấu trúc module | Đạt. Code mới nằm trong `booking`, `payment`, `location`, `user`, `shared`; giữ 4 tab |
| II. Token và lưu trữ an toàn | Đạt. Sửa lỗi đăng xuất không xóa vé (C-01) |
| III. Vé ngoại tuyến | Đạt. Vé cũ vẫn đọc được; số chủ phòng có hạn hiển thị |
| IV. UX, quyền, kiểu | Đạt. Dữ liệu máy chủ qua TanStack Query; typecheck 0 lỗi |
| V. Đơn giản | Đạt. Không thư viện mới |

Kiểm lại sau thiết kế: vẫn đạt. Không sửa tệp được bảo vệ.

## Project Structure

### Documentation (this feature)

```text
specs/007-customer-api-sync/
├── spec.md, plan.md, research.md, data-model.md, quickstart.md, tasks.md
├── contracts/customer-api.md
└── checklists/
```

### Source Code (repository root)

```text
src/app/navigation/types.ts                       # MyBookings nhận refreshedAt
src/shared/
├── types/{booking,payment,location,auth}.ts      # trường mới
├── hooks/usePushNotifications.ts                 # làm mới đơn khi chạm thông báo
├── api/locationCatalog.ts                        # lọc loại hình đã tắt
├── services/secureStore.ts                       # xóa cả khóa vé v2
└── utils/{vnTime,notificationNavigation}.ts   # vnTime là tệp mới
src/modules/booking/
├── services/bookingService.ts                    # claimArrival
├── hooks/useBookingQueries.ts                    # useClaimArrival
├── components/{RefundAccountFields,RefundAccountModal,ArrivalClaimModal,BookingOutcomeNotice,TicketHostContact}.tsx  # mới
├── screens/BookingTicketScreen.tsx
└── utils/{bookingUtils,ticketUtils,refundUtils}.ts     # refundUtils là tệp mới
src/modules/payment/
├── services/paymentService.ts                    # getBanks, updateRefundAccount
└── hooks/usePaymentQueries.ts                    # mới: useBanks, useUpdateRefundAccount
src/modules/location/
├── services/questionService.ts                   # mới
├── hooks/useQuestionQueries.ts                   # mới
├── components/LocationQuestionsSection.tsx       # mới
└── screens/LocationDetailScreen.tsx
src/modules/user/
├── screens/{MyBookingsScreen,NotificationsScreen}.tsx
└── utils/notificationUtils.ts
src/shared/services/mock/                         # dữ liệu giả cho API mới
e2e/{uc02-notifications,uc03-location-discovery}.e2e.test.tsx   # sửa theo hành vi mới
e2e/uc07-customer-api*.e2e.test.tsx, e2e/helpers/uc07-live-backend.cjs
```

**Structure Decision**: giữ cấu trúc module hiện có. Test đặt cạnh tệp nguồn, E2E ở `e2e/`.

## Vùng ảnh hưởng

- **Thanh toán**: chỉ form hủy đơn (thêm `bankBin`, bỏ `bankName`) và API cập nhật tài khoản mới. Không đụng tạo thanh toán, QR và luồng SSE.
- **Phiên đăng nhập**: `clearAllSessionData` được gọi khi đăng xuất, hết phiên và chặn tài khoản Admin. Chỉ xóa thêm khóa vé.
- `extractApiErrorMessage` có 30 nơi gọi nên giữ nguyên; lỗi 429 xử lý trong `refundUtils`.
- `clearAllSessionData` có 9 nơi gọi trực tiếp và gián tiếp; chữ ký không đổi.

## Complexity Tracking

Không có vi phạm.
