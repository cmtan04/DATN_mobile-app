import { Bank, UpdateRefundAccountRequest } from "@/shared/types";
import { extractApiErrorMessage } from "@/shared/utils/apiError";

const REFUND_STATUS_LABELS: Record<string, string> = {
  PENDING: "Chờ duyệt hoàn tiền",
  PROCESSING: "Đang chuyển tiền hoàn",
  MANUAL: "Đang chuyển tiền hoàn",
  FAILED: "Đang chuyển tiền hoàn",
  NEEDS_BANK_INFO: "Cần cập nhật tài khoản nhận tiền",
  COMPLETED: "Đã hoàn tiền",
  REJECTED: "Đã từ chối hoàn tiền",
  CANCELLED: "Đã hủy yêu cầu hoàn tiền",
};

export const getRefundStatusLabel = (status: string): string =>
  REFUND_STATUS_LABELS[status] ?? "Đang xử lý hoàn tiền";

export interface RefundAccountForm {
  bank: Bank | null;
  accountNumber: string;
  accountHolder: string;
}

export const EMPTY_REFUND_ACCOUNT: RefundAccountForm = {
  bank: null,
  accountNumber: "",
  accountHolder: "",
};

const searchable = (text: string) =>
  text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/đ/g, "d")
    .trim();

export const filterBanks = (banks: Bank[], query: string): Bank[] =>
  banks.filter((bank) => searchable(bank.name).includes(searchable(query)));

const compactNumber = (value: string) => value.replace(/\s/g, "");

/** Returns the first problem to show the guest, or null when the account can be sent. */
export const validateRefundAccount = (form: RefundAccountForm): string | null => {
  if (!form.bank) return "Vui lòng chọn ngân hàng nhận tiền.";
  if (!/^[0-9A-Za-z]{6,19}$/.test(compactNumber(form.accountNumber))) {
    return "Số tài khoản phải có 6–19 chữ số hoặc chữ cái.";
  }
  const holder = form.accountHolder.trim();
  if (!holder) return "Vui lòng nhập tên chủ tài khoản.";
  if (holder.length > 100) return "Tên chủ tài khoản tối đa 100 ký tự.";
  return null;
};

export const toRefundAccount = (
  form: RefundAccountForm
): Omit<UpdateRefundAccountRequest, "bookingCode"> => ({
  bankBin: form.bank?.bin ?? "",
  accountNumber: compactNumber(form.accountNumber),
  accountHolder: form.accountHolder.trim().toUpperCase(),
});

/** The operator may enter a link, a phone number or plain text; only the first two open. */
export const zaloLink = (contact: string): string | null => {
  const text = contact.trim();
  if (/^https?:\/\/\S+$/i.test(text)) return text;
  const digits = text.replace(/[\s.+-]/g, "");
  return /^\d{9,12}$/.test(digits) ? `https://zalo.me/${digits}` : null;
};

/** `isStale` means the booking changed elsewhere, so the form no longer applies. */
export const describeFormError = (
  error: unknown,
  fallback: string
): { message: string; isStale: boolean } => {
  const status = (error as { response?: { status?: number } })?.response?.status;
  return {
    message:
      status === 429
        ? "Bạn thao tác quá nhanh. Vui lòng thử lại sau một phút."
        : extractApiErrorMessage(error, fallback),
    isStale: status === 404 || status === 409,
  };
};
