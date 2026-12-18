import { BASE_URL } from "@/shared/api/axiosClient";

const ABSOLUTE_URL_PATTERN = /^(https?:|data:|file:|blob:)/i;

/**
 * Chuẩn hóa đường dẫn media tương đối (vd `/uploads/...`) theo `BASE_URL`.
 */
export const resolveMediaUrl = (
  url?: string | null
): string | undefined => {
  if (typeof url !== "string") {
    return undefined;
  }

  const trimmed = url.trim();
  if (!trimmed) {
    return undefined;
  }

  if (ABSOLUTE_URL_PATTERN.test(trimmed)) {
    return trimmed;
  }

  const cleanBase = BASE_URL.replace(/\/+$/, "");
  const cleanPath = trimmed.replace(/^\/+/, "");
  return `${cleanBase}/${cleanPath}`;
};
