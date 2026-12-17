export const PASSWORD_REGEX = /^(?=.*[A-Za-z])(?=.*\d).+$/;
export const PHONE_REGEX = /^(\+84|0)[0-9]{8,10}$/;
export const OTP_REGEX = /^\d{6}$/;
export const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const IMAGE_ALLOWED_MIME_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
] as const;

export const MAX_UPLOAD_IMAGE_BYTES = 5 * 1024 * 1024;

export const ADMIN_PORTAL_BLOCKED_MESSAGE =
  "Tài khoản Quản trị viên không được phép truy cập ứng dụng di động. Vui lòng sử dụng cổng CMS.";

export const isValidPassword = (password: string): boolean => {
  return (
    typeof password === "string" &&
    password.length >= 6 &&
    password.length <= 255 &&
    PASSWORD_REGEX.test(password)
  );
};

export const isValidPhoneNumber = (phone: string): boolean => {
  const trimmed = phone.trim();
  return (
    trimmed.length > 0 &&
    trimmed.length <= 50 &&
    PHONE_REGEX.test(trimmed)
  );
};

export const isValidEmail = (email: string): boolean => {
  const trimmed = email.trim();
  return (
    trimmed.length > 0 &&
    trimmed.length <= 255 &&
    EMAIL_REGEX.test(trimmed)
  );
};

export const isValidHttpUrl = (value: string): boolean => {
  const trimmed = value.trim();
  if (!trimmed || trimmed.length > 500) {
    return false;
  }
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === "http:" || parsed.protocol === "https:";
  } catch {
    return false;
  }
};

export const isClientPortalUser = (
  user: { userRole?: number | null } | null | undefined
): boolean => {
  if (!user) return false;
  return user.userRole === 1 || user.userRole === 2;
};
