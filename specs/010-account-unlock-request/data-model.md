# Data Model: account-unlock-request

| Kiểu | Trường |
|---|---|
| `UnlockRequest` | `id`, `message`, `status` (`PENDING`, `APPROVED`, `REJECTED`), `rejectReason` hoặc `null`, `createdAt`, `decidedAt` hoặc `null` |
| `AccountLock` | `reason` hoặc `null`, `lockedAt` hoặc `null`, `unlockRequest` hoặc `null` |
| `AskUnlockInput` | `email`, `password`, `message` (1 đến 1000 ký tự sau khi cắt) |

`unlockRequest` là `PENDING`: không có ô gửi. `REJECTED`: hiện lý do từ chối, lời nhắn cũ và ô gửi. Còn lại: ô gửi.
