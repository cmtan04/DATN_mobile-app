# Session Handoff Task Checklist — `mobile-app`

- **Updated**: `2026-12-16`
- **Branch**: `feat/phase-5-booking-payment`
- **HEAD Commit**: `43c77bd`
- **Working Tree Note**: Contains pre-existing uncommitted local changes across booking/payment/ticket/notifications + untracked `docs/usecase-audit.md`.
- **Audit Doc**: [usecase-audit.md](file:///d:/DATN/CODE/mobile-app/docs/usecase-audit.md) (`4 PASS / 13 PARTIAL / 2 MISMATCH / 5 MISSING / 22 N/A`; 24 Mobile-applicable)
- **Gap Doc**: [gap-analysis.md](file:///d:/DATN/CODE/mobile-app/docs/gap-analysis.md)
- **Constitution**: [constitution.md](file:///d:/DATN/CODE/mobile-app/.specify/memory/constitution.md) (`v1.0.0`)

## Project Rules & Backend Alignment

1. **Test Setup Approved (`d:\DATN`)**: User explicitly approved installing a unit/E2E test framework in `mobile-app` (e.g., Jest + React Native Testing Library / Maestro or E2E harness) and committing all new test files.
2. **Backend UC-01 Contract Ready**: Align mobile auth/account screens with [uc01-auth-user-otp.md](file:///d:/DATN/CODE/be-datn/specs/001-uc01-account-management/contracts/uc01-auth-user-otp.md) (`audience: 'client'` / omitted default, `POST /auth/verify-email` on sign-up, `PATCH /users/me` with `fullName` + `phoneNumber` + `avatarUrl` and no bio field, `POST /users/me/owner-request` + `POST /auth/owner-register` with `OWN` OTP).
3. **PASS Definition**: Run `speckit-flow-full` per UC group; a UC is `[PASS]` ONLY when both internal unit tests AND mobile E2E tests pass. Never auto-`git push`.

## Roadmap & Task Checklist (`mobile-app`)

- [x] Bootstrap Spec Kit, `constitution.md` (`v1.0.0`), `docs/gap-analysis.md`, `docs/usecase-audit.md`
- [ ] **NEXT -> UC-01 (`UC-01.1`–`UC-01.7`)** (`PARTIAL`: `1.1`, `1.2`, `1.7`; `MISSING`: `1.6`; `1.3`–`1.5` code works -> verify with new test suite + E2E) — Install test framework + run `speckit-flow-full` + unit & E2E tests
- [ ] **UC-02 (`UC-02.1`, `UC-02.2`, `UC-02.4`; `2.3` N/A)** (`PARTIAL`: `2.1`, `2.2`, `2.4`)
- [ ] **UC-03 (`UC-03.1`–`UC-03.5`)** (`PARTIAL`: `3.1`, `3.2`; `MISSING`: `3.3`; `MISMATCH`: `3.4`; `3.5` code works -> needs unit + E2E)
- [ ] **UC-04 (`UC-04.1`–`UC-04.5`)** (`PARTIAL`: `4.1`–`4.5`)
- [ ] **UC-05 (`UC-05.1`; `5.2`, `5.3` N/A)** (`MISMATCH`: `5.1` Digital QR Ticket)
- [ ] **UC-06 (`UC-06.1`–`UC-06.3`; `6.4` N/A)** (`MISSING`: `6.1`–`6.3`)
