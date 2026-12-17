# Data Model: `UC-01` Account Management (`mobile-app`)

**Feature**: `001-uc01-account-management` | **Date**: `2026-12-17`

---

## 1. Enumerations & Constants (`src/shared/types/auth.ts`)

| Constant | Values | Portal / Security Rules |
|---|---|---|
| `USER_ROLE` | `ADMIN = 0`, `OWNER = 1`, `USER = 2` | `mobile-app` (`aud = "client"`) permits ONLY `OWNER (1)` and `USER (2)`. `ADMIN (0)` MUST be rejected on login and `initializeAuth`. |
| `OWNER_REQUEST_STATUS` | `NONE = 0`, `PENDING = 1`, `APPROVED = 2`, `REJECTED = 3` | Controls `OwnerRequestScreen` eligibility and status badge. |
| `OtpPurpose` | `"REG" \| "RESET" \| "OWN"` | `REG`: customer registration email activation; `RESET`: forgot password reset; `OWN`: owner upgrade & guest owner registration. |

---

## 2. Entities & Constrained Fields

### 2.1 `User` (`src/shared/types/auth.ts`)
| Field | Type | Constraints / Rules |
|---|---|---|
| `User.id` | `number` | Positive integer user ID (`GET /users/me`, `PATCH /users/me`, `POST /users/me/owner-request`). |
| `User.email` | `string` | Valid email; strictly read-only (`editable={false}`) in `EditProfileScreen` & `ProfileScreen`. |
| `User.userRole` | `number` | `0` (`ADMIN` - blocked), `1` (`OWNER` - `"Chủ nhà / Đối tác"`), `2` (`USER` - `"Thành viên"`). Never display `"Quản trị viên"`. |
| `User.ownerRequestStatus` | `number` | `0` (`NONE`), `1` (`PENDING`), `2` (`APPROVED`), `3` (`REJECTED`). |
| `User.status` | `string` | `"ACTIVE"`, `"INACTIVE"`, or `"BLOCKED"`. |
| `User.profile` | `{ fullName: string; phoneNumber: string; avatarUrl?: string } \| null` | Strict Tuần 5 ERD profile — NO `bio` field (`Q-03`). |

### 2.2 `LoginRequest` (`src/shared/types/auth.ts`)
| Field | Type | Constraints / Rules |
|---|---|---|
| `LoginRequest.email` | `string` | Required, trimmed, valid email format, max `255` chars. |
| `LoginRequest.password` | `string` | Required, non-empty string, `6..255` chars. |
| `LoginRequest.rememberMe` | `boolean \| undefined` | Optional boolean forwarded to `POST /auth/sign-in` (`true` default on UI toggle; tokens always persisted via `expo-secure-store`). |
| `LoginRequest.audience` | `"client"` | Always injected as `"client"` by `authService.login` (`UC-01.1`, `Q-01`). |

### 2.3 `RegisterRequest` & `VerifyEmailRequest` (`src/shared/types/auth.ts`)
| Field | Type | Constraints / Rules |
|---|---|---|
| `RegisterRequest.fullName` | `string` | Required, non-empty after trim, `1..255` chars. |
| `RegisterRequest.email` | `string` | Required, trimmed, valid email format, max `255` chars. |
| `RegisterRequest.phoneNumber` | `string` | Required, trimmed, matches `PHONE_REGEX = /^(\+84\|0)[0-9]{8,10}$/`, max `50` chars. |
| `RegisterRequest.password` | `string` | Required, `6..255` chars, matches `PASSWORD_REGEX = /^(?=.*[A-Za-z])(?=.*\d).+$/` (>= 1 letter & >= 1 digit). UI requires matching `confirmPassword`. |
| `VerifyEmailRequest.email` | `string` | Required, trimmed, valid email matching pending registration. |
| `VerifyEmailRequest.otp` | `string` | Required, trimmed, exact 6 digits (`OTP_REGEX = /^\d{6}$/`). |
| `AuthMessageResponse.success` | `boolean \| undefined` | Standardized backend OTP/verification flag (`true` on success). |
| `AuthMessageResponse.message` | `string` | Human-readable status message returned by OTP/verification endpoints. |
| `AuthMessageResponse.resetToken` | `string \| undefined` | Returned on `POST /otp/verify` (`RESET` \| `OWN`). |

### 2.4 `GetOtpRequest`, `VerifyOtpRequest` & `ResetPasswordRequest` (`src/shared/types/auth.ts`)
| Field | Type | Constraints / Rules |
|---|---|---|
| `GetOtpRequest.email` | `string` | Required, trimmed, valid email format, max `255` chars. |
| `GetOtpRequest.purpose` | `"REG" \| "RESET" \| "OWN"` | Explicitly supplied by every caller (`"REG"`, `"RESET"`, or `"OWN"`). |
| `VerifyOtpRequest.email` | `string` | Required, trimmed, valid email format. |
| `VerifyOtpRequest.otp` | `string` | Required, trimmed, exact 6 digits (`/^\d{6}$/`). |
| `VerifyOtpRequest.purpose` | `"REG" \| "RESET" \| "OWN"` | Explicitly supplied; `"RESET"` and `"OWN"` MUST return non-empty `resetToken` (no fallback placeholder). |
| `ResetPasswordRequest.resetToken` | `string` | Required non-empty token returned by `POST /otp/verify`. |
| `ResetPasswordRequest.password` | `string` | Required, `6..255` chars, matches `PASSWORD_REGEX`. UI requires matching `confirmPassword`. |

### 2.5 `UpdateCurrentUserPayload` & `ChangePasswordPayload` (`src/shared/types/auth.ts`)
| Field | Type | Constraints / Rules |
|---|---|---|
| `UpdateCurrentUserPayload.fullName` | `string \| undefined` | Optional, non-empty after trim, `1..255` chars when supplied. |
| `UpdateCurrentUserPayload.phoneNumber` | `string \| undefined` | Optional, trimmed, matches `PHONE_REGEX`, max `50` chars when supplied. |
| `UpdateCurrentUserPayload.avatarUrl` | `string \| undefined` | Optional valid HTTP(S) URL (`http(s)://...`, checked by `isValidHttpUrl` to match BE `@IsUrl`), max `500` chars; omit when unchanged or blank (`trimmed \|\| undefined`). |
| `ChangePasswordPayload.currentPassword` | `string` | Required, `1..255` chars. |
| `ChangePasswordPayload.newPassword` | `string` | Required, `6..255` chars, matches `PASSWORD_REGEX`. |
| `ChangePasswordPayload.confirmPassword` | `string` | Required, exact match with `newPassword`. |

### 2.6 `OwnerRequestPayload`, `OwnerRegisterRequest` & `OwnerRegisterResponse` (`src/shared/types/auth.ts`)
| Field | Type | Constraints / Rules |
|---|---|---|
| `OwnerRegisterRequest.fullName` | `string` | Required (guest Path B only), non-empty after trim, `1..255` chars. |
| `OwnerRegisterRequest.email` | `string` | Required (guest Path B only), trimmed, valid email format, max `255` chars. |
| `OwnerRegisterRequest.phoneNumber` | `string` | Required (guest Path B only), trimmed, matches `PHONE_REGEX`, max `50` chars. |
| `OwnerRegisterRequest.password` | `string` | Required (guest Path B only), `6..255` chars, matches `PASSWORD_REGEX`. UI requires matching `confirmPassword`. |
| `OwnerRequestPayload.businessName` / `OwnerRegisterRequest.businessName` | `string` | Required in BOTH flows, non-empty after trim, `1..255` chars. |
| `OwnerRequestPayload.businessAddress` / `OwnerRegisterRequest.businessAddress` | `string` | Required in BOTH flows, non-empty after trim, `1..500` chars. |
| `OwnerRequestPayload.identityDocUrl` / `OwnerRegisterRequest.identityDocUrl` | `string \| undefined` | Optional, trimmed valid `http(s)://` URL (`trimmed \|\| undefined`, never send `""`), max `500` chars. Path A supports gallery upload (`<= 5 MB`, `JPEG`/`PNG`/`WEBP`) or URL input; Path B is URL-only. |
| `OwnerRequestPayload.description` / `OwnerRegisterRequest.description` | `string \| undefined` | Optional, `trimmed \|\| undefined`, max `2000` chars (aligned with backend DTOs). |
| `OwnerRequestPayload.verificationToken` / `OwnerRegisterRequest.verificationToken` | `string` | Required in BOTH flows (resolved from `POST /otp/verify` with `purpose: "OWN"`, invalidated if email changes). |
| `OwnerRegisterResponse.message` | `string` | Backend confirmation message returned by `POST /auth/owner-register`. |
| `OwnerRegisterResponse.applicationId` | `number` | Backend application ID confirmation returned by `POST /auth/owner-register`. |
| `OwnerRegisterResponse.ownerRequestStatus` | `number` | Backend status (`1` Pending) returned by `POST /auth/owner-register`. |

### 2.7 `UploadSignature` & `UploadAsset` (`src/shared/services/mediaUpload.ts`)
| Field | Type | Constraints / Rules |
|---|---|---|
| `UploadSignatureRequest.resourceType` | `"image"` | Always `"image"` for avatar and Path A identity document uploads. |
| `UploadSignatureRequest.purpose` | `"general"` | Always `"general"` for UC-01 uploads. |
| `UploadSignatureResponse.cloudName` | `string` | Cloudinary cloud name returned by `POST /upload/signature`. |
| `UploadSignatureResponse.apiKey` | `string` | Cloudinary API key. |
| `UploadSignatureResponse.timestamp` | `number` | Signature timestamp. |
| `UploadSignatureResponse.signature` | `string` | HMAC signature. |
| `UploadSignatureResponse.folder` | `string` | Target Cloudinary folder. |
| `UploadSignatureResponse.resourceType` | `string` | Signed resource type (`"image"`). |
| `UploadSignatureResponse.uploadUrl` | `string` | Cloudinary direct upload URL. |
| `UploadSignatureResponse.maxFileSize` | `number` | Server max byte limit (`<= 10 MB`); mobile client still caps at `5 MB` pre-signature. |
| `UploadSignatureResponse.allowedMimeTypes` | `string[]` | Server allowlist (`["image/jpeg", "image/png", "image/webp"]`). |
| `UploadAsset.mimeType` | `string` | Pre-checked BEFORE `POST /upload/signature`: must match `["image/jpeg", "image/png", "image/webp"]` (or inferred from filename extension when picker omits MIME, rejecting unsupported types). |
| `UploadAsset.size` | `number \| undefined` | When provided by picker (`asset.fileSize`), pre-checked BEFORE `POST /upload/signature`: `size > 0 && size <= Math.min(5 * 1024 * 1024, maxFileSize ?? 5 * 1024 * 1024)`. |
