# UX Requirements Checklist: Nút đánh dấu tất cả thông báo là đã đọc

**Purpose**: Kiểm tra chất lượng yêu cầu về giao diện và trạng thái trước khi viết code
**Created**: 2026-12-24
**Feature**: [spec.md](../spec.md)

**Review Ownership**: Người duyệt đánh dấu `[x]` khi yêu cầu đã đủ rõ. Dấu này không có nghĩa là code đã xong.

## Requirement Completeness

- [ ] CHK001 Điều kiện hiện và ẩn nút có đủ cho danh sách trống và thông báo chưa tải không? [Completeness, Spec §FR-001, §US1]
- [ ] CHK002 Trạng thái đang xử lý và lỗi có được nêu không? [Completeness, Spec §FR-004, §FR-005]

## Requirement Clarity & Consistency

- [ ] CHK003 Nhãn nút và câu báo lỗi có được ghi nguyên văn không? [Clarity, Spec §FR-001, §FR-004]
- [ ] CHK004 Vị trí nút có rõ không? [Clarity, Spec §A-01]
- [ ] CHK005 Cách báo lỗi có nhất quán với khi đọc từng thông báo không? [Consistency, Spec §US2]

## Scenario & Edge Case Coverage

- [ ] CHK006 Đổi tài khoản khi đang xử lý có hành vi rõ không? [Edge Case, Spec §FR-006]
- [ ] CHK007 Yêu cầu cho trình đọc màn hình có được nêu không? [Coverage, Spec §FR-007]

## Dependencies & Assumptions

- [ ] CHK008 Phụ thuộc vào backend và thứ tự phát hành có được ghi không? [Dependency, Spec §Assumptions]
