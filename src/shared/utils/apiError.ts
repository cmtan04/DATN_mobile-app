import type { AccountLock } from "../types";

const GENERIC_HTTP_PHRASES = new Set([
  "network error",
  "bad request",
  "unauthorized",
  "forbidden",
  "not found",
  "conflict",
  "internal server error",
]);

const isGenericHttpMessage = (msg: string): boolean => {
  const normalized = msg.trim().toLowerCase();
  if (!normalized) return true;
  if (/^request failed with status code \d+$/i.test(normalized)) {
    return true;
  }
  return GENERIC_HTTP_PHRASES.has(normalized);
};

/** Only the server can end a session: no answer, a 5xx or a closed tunnel says nothing about it. */
export const isSessionRefused = (error: unknown): boolean => {
  const status = (error as { response?: { status?: number } } | null)?.response
    ?.status;
  return status === 401 || status === 403;
};

/** No answer or a crash: the server may still have done what was asked. */
export const isOutcomeUnknown = (error: unknown): boolean => {
  const status = (error as { response?: { status?: number } } | null)?.response
    ?.status;
  return status === undefined || status >= 500;
};

/** The lock that refused a sign-in, if that was the reason. */
export const getAccountLock = (error: unknown): AccountLock | undefined => {
  const data = (
    error as { response?: { data?: { code?: string; lock?: AccountLock } } } | null
  )?.response?.data;
  return data?.code === "AUTH_ACCOUNT_BLOCKED" ? data.lock : undefined;
};

interface ApiErrorLike {
  code?: string;
  message?: string;
  response?: {
    data?: {
      message?: string | string[];
      error?: string;
    };
  };
}

export const extractApiErrorMessage = (
  error: unknown,
  fallback: string
): string => {
  if (!error || typeof error !== "object") {
    return fallback;
  }

  const err = error as ApiErrorLike;

  if (
    err.code === "ECONNABORTED" ||
    (typeof err.message === "string" && /timeout/i.test(err.message))
  ) {
    return "Hết thời gian kết nối tới máy chủ. Vui lòng thử lại.";
  }

  const apiMessage = err.response?.data?.message;
  if (Array.isArray(apiMessage)) {
    const joined = apiMessage
      .filter((item): item is string => typeof item === "string" && item.trim().length > 0)
      .map((item) => item.trim())
      .join("\n");
    if (joined && !isGenericHttpMessage(joined)) {
      return joined;
    }
  } else if (typeof apiMessage === "string" && !isGenericHttpMessage(apiMessage)) {
    return apiMessage.trim();
  }

  const apiErrorText = err.response?.data?.error;
  if (typeof apiErrorText === "string" && !isGenericHttpMessage(apiErrorText)) {
    return apiErrorText.trim();
  }

  if (typeof err.message === "string") {
    if (err.message.trim().toLowerCase() === "network error") {
      return `${fallback} (Không thể kết nối tới máy chủ)`.trim();
    }
    if (!isGenericHttpMessage(err.message)) {
      return err.message.trim();
    }
  }

  return fallback;
};
