# Research: Lịch số phòng trống

## Nguồn số phòng
- **Decision**: Gọi `GET /booking/available-rooms` cho từng đêm và từng khung giờ, như web.
- **Rationale**: Endpoint chỉ trả một số cho một khoảng thời gian. Backend cho 300 lần/phút mỗi IP mỗi route; mở trang dùng 14 lần, cả tháng tối đa 31.
- **Alternatives considered**: Thêm endpoint trả cả tháng: ít lần gọi hơn nhưng phải sửa backend, đang do phiên khác làm.

## Tải và nhớ kết quả
- **Decision**: `useQueries` với khóa `bookingKeys.availableRooms`, `staleTime` 60 giây, `retry: false`.
- **Rationale**: Đặt phòng thành công đã làm mới `bookingKeys.all`, nên số phòng tự tải lại (FR-009). Không thử lại để khi bị giới hạn không gọi gấp đôi.
- **Alternatives considered**: Trạng thái cục bộ: phải tự xử lý trùng và tải lại.

## Báo giá
- **Decision**: Dùng `useAvailableRooms` sẵn có, `staleTime` 30 giây.
- **Rationale**: Khóa gồm đủ lựa chọn, nên giá cũ không thể hiện cho lựa chọn mới; bỏ được bộ đếm `latestCheck`.
- **Alternatives considered**: Giữ `runCheck` thủ công.

## Quy tắc chọn
- **Decision**: Hàm thuần dùng chung. Đêm hoặc giờ chưa biết số phòng được coi là chọn được; báo giá quyết định.
- **Rationale**: Mất mạng ở một ngày không khóa cả lịch; máy chủ vẫn là nơi chốt.
- **Alternatives considered**: Khóa ngày sau đêm đã hết như web; bỏ vì trên lịch app hiện có, chạm ngày khác là chọn lại (C-02).

## Khung giờ
- **Decision**: Hỏi khung dài bằng số giờ tối thiểu (làm tròn lên), bắt đầu ở mỗi giờ từ 07 đến khi khung kết thúc lúc 23. Một giờ còn phòng nếu có khung còn phòng chứa nó.
- **Rationale**: Backend từ chối khung ngắn hơn mức tối thiểu và khung bắt đầu trong quá khứ.
- **Alternatives considered**: Hỏi từng giờ một: bị từ chối khi tối thiểu trên 1 giờ.

## Code dùng lại (đồ thị mã)
- `DateRangeModal`: 2 nơi gọi. `useAvailableRooms`: 1 nơi gọi (`LocationBookingScreen`). `AvailabilityCheckerCard`: 1 nơi gọi. Rủi ro thấp; không đụng `auth`, `payment`, `identity`.
