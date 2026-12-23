# Data Model: Đồng bộ API khách hàng mới

Trường mới từ máy chủ khai báo tùy chọn (`?`) để vé cũ và dữ liệu cũ vẫn dùng được.

## Bank
| Trường | Kiểu | Ràng buộc |
|---|---|---|
| `bin` | string | mã gửi lên máy chủ |
| `name` | string | nhãn hiển thị |

## RefundAccount (chỉ trong form, không lưu)
| Trường | Ràng buộc |
|---|---|
| `bankBin` | bắt buộc, lấy từ `Bank.bin` |
| `accountNumber` | bắt buộc, bỏ khoảng trắng, `^[0-9A-Za-z]{6,19}$` |
| `accountHolder` | bắt buộc, bỏ khoảng trắng hai đầu, viết hoa, ≤ 100 |

## UserBookingItem (thêm)
| Trường | Kiểu |
|---|---|
| `status` | thêm `6` = `NO_SHOW` |
| `refundStatus` | `RefundStatus` hoặc null |
| `refundRejectReason`, `refundBankUpdateReason`, `supportZalo`, `cancelReason` | string hoặc null |
| `cancelledByAdmin`, `canClaimArrival` | boolean |
| `noShowState` | `WAITING_GUEST`, `DISPUTED`, `CLOSED` hoặc null |
| `guestDeadline` | ISO hoặc null |

`summary` thêm `noShowCount`.

### Nhãn `RefundStatus`
| Giá trị | Nhãn |
|---|---|
| `PENDING` | Chờ duyệt hoàn tiền |
| `PROCESSING`, `MANUAL`, `FAILED` | Đang chuyển tiền hoàn |
| `NEEDS_BANK_INFO` | Cần cập nhật tài khoản nhận tiền |
| `COMPLETED` | Đã hoàn tiền |
| `REJECTED` | Đã từ chối hoàn tiền |
| `CANCELLED` | Đã hủy yêu cầu hoàn tiền |
| khác | Đang xử lý hoàn tiền |

`NEEDS_BANK_INFO` → (khách gửi tài khoản) → `PENDING`.

### Nhãn `noShowState`
| Giá trị | Nhãn |
|---|---|
| `WAITING_GUEST` | Đang chờ bạn phản hồi |
| `DISPUTED` | Đang chờ quản trị viên xem xét |
| `CLOSED`, null | Đã chốt là khách không đến |

`WAITING_GUEST` → (Tôi đã đến) → `DISPUTED`.

## ArrivalClaim
`note`: bắt buộc, bỏ khoảng trắng hai đầu, 1–500 ký tự.

## LocationQuestion
| Trường | Kiểu |
|---|---|
| `id` | number |
| `content` | string, 1–500 khi gửi |
| `answer`, `answeredAt` | string hoặc null |
| `createdAt` | ISO |
| `isMine` | boolean |
| `asker` | `{ fullName, avatarUrl }`, mỗi trường có thể null |

## BookingTicketResponse (thêm)
| Trường | Kiểu |
|---|---|
| `owner` | `{ fullName, phoneNumber }` hoặc null, mỗi trường có thể null |
| `contactOpensAt` | ISO |

## LocationType, LocationOwner
`LocationType.isActive?: boolean`, `false` thì ẩn. Bỏ `LocationOwner.phoneNumber`.

## Màn đích và nhãn thông báo
Nhãn đang có mà không nằm trong bảng, như `OWNER_APPLICATION_SUBMITTED`, giữ nguyên.

| Loại | Nhãn | Màn đích |
|---|---|---|
| `GENERAL` | Chung | không |
| `BOOKING_CREATED`, `BOOKING_CANCELLED`, `HOLD_EXPIRED`, `REFUND_REQUESTED` | giữ nhãn cũ | Lịch sử đặt phòng |
| `PAYMENT_SUCCEEDED` | giữ nhãn cũ | Vé nếu có mã đơn, không thì Lịch sử đặt phòng |
| `BOOKING_CHECKED_IN` | Đã nhận phòng | Lịch sử đặt phòng |
| `BOOKING_COMPLETED` | Hoàn tất chuyến đi | Lịch sử đặt phòng |
| `REFUND_DECIDED` | Kết quả hoàn tiền | Lịch sử đặt phòng |
| `REFUND_BANK_INFO_REQUIRED` | Cần tài khoản nhận tiền | Lịch sử đặt phòng |
| `BOOKING_NO_SHOW` | Khách không đến | Lịch sử đặt phòng |
| `NO_SHOW_DECIDED` | Kết luận khách không đến | Lịch sử đặt phòng |
| `QUESTION_ANSWERED` | Câu hỏi được trả lời | không |
| `REVIEW_REPLIED` | giữ nhãn cũ | không |
| `OWNER_APPLICATION_DECIDED` | giữ nhãn cũ | Đăng ký chủ cơ sở |
| `QUESTION_CREATED` | Câu hỏi mới | không (xử lý ở CMS) |
| `REVIEW_CREATED` | Đánh giá mới | không (xử lý ở CMS) |
| `OWNER_PAYOUT` | Tiền chuyển cho chủ cơ sở | không (xử lý ở CMS) |
| `BANK_ACCOUNT_CHANGED` | Tài khoản ngân hàng | không (xử lý ở CMS) |
