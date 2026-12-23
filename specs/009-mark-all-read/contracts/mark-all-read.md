# Contract: đánh dấu tất cả là đã đọc

Nguồn: `be-datn` nhánh `020-mark-all-read`, tệp `specs/020-mark-all-read/contracts/mark-all-read.md`.

`PATCH /notifications/read-all`, không body, trả `200 { "updated": number }`; `401` khi không có phiên hợp lệ. Backend cũ chưa có API này trả `404`, và client báo lỗi như FR-004.

Client coi phản hồi là hợp lệ khi `updated` là số nguyên không âm.
