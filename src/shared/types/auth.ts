// ==========================================
// AUTH & USER REQUEST & RESPONSE TYPES
// ==========================================

export const USER_ROLE = {
  ADMIN: 0,
  OWNER: 1,
  USER: 2,
} as const;

export const OWNER_REQUEST_STATUS = {
  NONE: 0,
  PENDING: 1,
  APPROVED: 2,
  REJECTED: 3,
} as const;

export type OtpPurpose = "REG" | "RESET" | "OWN";

export interface UserProfile {
  fullName: string;
  phoneNumber: string;
  avatarUrl?: string;
}

export interface User {
  id: number;
  email: string;
  userRole?: number; // 0: Admin, 1: Owner, 2: Customer
  ownerRequestStatus?: number; // 0: None, 1: Pending, 2: Approved, 3: Rejected
  status?: string; // "ACTIVE" | "INACTIVE" | "BLOCKED"
  profile?: UserProfile | null;
}

export interface LoginRequest {
  email: string;
  password: string;
  rememberMe?: boolean;
  audience?: "client" | "cms";
}

export interface UnlockRequest {
  id: number;
  message: string;
  status: "PENDING" | "APPROVED" | "REJECTED";
  rejectReason: string | null;
  createdAt: string;
  decidedAt: string | null;
}

/** Why a sign-in was refused, with the newest request since the lock. */
export interface AccountLock {
  reason: string | null;
  lockedAt: string | null;
  unlockRequest: UnlockRequest | null;
}

export interface AskUnlockInput {
  email: string;
  password: string;
  message: string;
}

export interface RegisterRequest {
  fullName: string;
  email: string;
  phoneNumber: string;
  password: string;
}

export interface LogoutRequest {
  refreshToken?: string;
}

export interface GetOtpRequest {
  email: string;
  purpose?: OtpPurpose;
}

export interface VerifyOtpRequest {
  email: string;
  otp: string;
  purpose?: OtpPurpose;
}

export interface VerifyEmailRequest {
  email: string;
  otp: string;
}

export interface ResetPasswordRequest {
  resetToken: string;
  password: string;
}

export interface AuthMessageResponse {
  status?: boolean;
  success?: boolean;
  message?: string;
  resetToken?: string;
}

export interface AuthResponse {
  accessToken?: string;
  refreshToken?: string;
  user?: User;
  message?: string;
}

export interface SignUpFormValues extends RegisterRequest {
  confirmPassword: string;
  termsAccepted: boolean;
}

export interface AuthRedirectLocation {
  pathname?: string;
  search?: string;
  hash?: string;
}

export type LoginRequiredSource = "intercept" | "protected-route";

export interface SignInLocationState {
  from?: AuthRedirectLocation;
  email?: string;
}

export interface UpdateCurrentUserPayload {
  fullName?: string;
  phoneNumber?: string;
  avatarUrl?: string;
}

export interface ChangePasswordPayload {
  currentPassword: string;
  newPassword: string;
  confirmPassword: string;
}

export interface OwnerRequestPayload {
  businessName: string;
  businessAddress: string;
  identityDocUrl?: string;
  description?: string;
  verificationToken: string;
}

export interface OwnerRegisterRequest extends OwnerRequestPayload {
  fullName: string;
  email: string;
  phoneNumber: string;
  password: string;
}

export interface OwnerRegisterResponse {
  message: string;
  applicationId: number;
  ownerRequestStatus: number;
}

export type NotificationType =
  | "BOOKING_CREATED"
  | "PAYMENT_SUCCEEDED"
  | "HOLD_EXPIRED"
  | "BOOKING_CANCELLED"
  | "REFUND_REQUESTED"
  | "REVIEW_REPLIED"
  | "OWNER_APPLICATION_SUBMITTED"
  | "OWNER_APPLICATION_DECIDED"
  | "BOOKING_CHECKED_IN"
  | "BOOKING_COMPLETED"
  | "REFUND_DECIDED"
  | "REFUND_BANK_INFO_REQUIRED"
  | "BOOKING_NO_SHOW"
  | "NO_SHOW_DECIDED"
  | "QUESTION_CREATED"
  | "QUESTION_ANSWERED"
  | "REVIEW_CREATED"
  | "OWNER_PAYOUT"
  | "BANK_ACCOUNT_CHANGED"
  | "GENERAL";

export interface NotificationItem {
  id: number;
  title: string;
  message: string;
  userId: number;
  type?: NotificationType | (string & {});
  bookingCode?: string | null;
  locationId?: number | null;
  isRead: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface NotificationListResponse {
  items: NotificationItem[];
  unreadCount: number;
  /** Pages of 100 loaded so far; only kept in the cache. */
  pages?: number;
  /** The last page came back full, so there may be older ones. */
  hasOlder?: boolean;
}

export type DeviceTokenPlatform = "android" | "ios";

export interface RegisterDeviceTokenRequest {
  token: string;
  platform: DeviceTokenPlatform;
  provider: "fcm";
}

export interface RegisterDeviceTokenResponse {
  id: number;
  userId: number;
  platform: DeviceTokenPlatform | "web";
  provider: "fcm" | "legacy";
  createdAt: string;
  updatedAt: string;
}
