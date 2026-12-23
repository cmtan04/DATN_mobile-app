import { describe, expect, it } from "@jest/globals";
import {
  describeFormError,
  filterBanks,
  getRefundStatusLabel,
  toRefundAccount,
  validateRefundAccount,
  zaloLink,
} from "./refundUtils";

const VCB = { bin: "970436", name: "Vietcombank" };
const DONG_A = { bin: "970406", name: "Đông Á" };

describe("getRefundStatusLabel", () => {
  it.each([
    ["PENDING", "Chờ duyệt hoàn tiền"],
    ["PROCESSING", "Đang chuyển tiền hoàn"],
    ["MANUAL", "Đang chuyển tiền hoàn"],
    ["FAILED", "Đang chuyển tiền hoàn"],
    ["NEEDS_BANK_INFO", "Cần cập nhật tài khoản nhận tiền"],
    ["COMPLETED", "Đã hoàn tiền"],
    ["REJECTED", "Đã từ chối hoàn tiền"],
    ["CANCELLED", "Đã hủy yêu cầu hoàn tiền"],
    ["SOMETHING_NEW", "Đang xử lý hoàn tiền"],
  ])("maps %s to %s", (status, label) => {
    expect(getRefundStatusLabel(status)).toBe(label);
  });
});

describe("filterBanks", () => {
  it("ignores case, accents and surrounding spaces", () => {
    expect(filterBanks([VCB, DONG_A], " dong a ")).toEqual([DONG_A]);
    expect(filterBanks([VCB, DONG_A], "VIETCOM")).toEqual([VCB]);
    expect(filterBanks([VCB, DONG_A], "")).toEqual([VCB, DONG_A]);
  });
});

describe("refund account", () => {
  const form = { bank: VCB, accountNumber: "0123 456 789", accountHolder: " Nguyen Van A " };

  it("accepts a valid account and normalises what is sent", () => {
    expect(validateRefundAccount(form)).toBeNull();
    expect(toRefundAccount(form)).toEqual({
      bankBin: "970436",
      accountNumber: "0123456789",
      accountHolder: "NGUYEN VAN A",
    });
  });

  it.each([
    [{ bank: null }, /ngân hàng/],
    [{ accountNumber: "12345" }, /6–19/],
    [{ accountNumber: "1".repeat(20) }, /6–19/],
    [{ accountNumber: "123-456-789" }, /6–19/],
    [{ accountHolder: "  " }, /chủ tài khoản/],
    [{ accountHolder: "A".repeat(101) }, /100/],
  ])("rejects %p", (change, message) => {
    expect(validateRefundAccount({ ...form, ...change })).toMatch(message);
  });
});

describe("zaloLink", () => {
  it.each([
    ["https://zalo.me/0912345678", "https://zalo.me/0912345678"],
    ["0912 345 678", "https://zalo.me/0912345678"],
    ["+84912345678", "https://zalo.me/84912345678"],
    ["StayHub hỗ trợ", null],
    ["javascript:alert(1)", null],
  ])("turns %p into %p", (contact, link) => {
    expect(zaloLink(contact)).toBe(link);
  });
});

describe("describeFormError", () => {
  it("replaces the 429 text and marks 404 and 409 as stale", () => {
    const at = (status: number, message: string) =>
      describeFormError({ response: { status, data: { message } } }, "Lỗi");
    expect(at(429, "ThrottlerException: Too Many Requests")).toEqual({
      message: "Bạn thao tác quá nhanh. Vui lòng thử lại sau một phút.",
      isStale: false,
    });
    expect(at(409, "Đơn đã đổi")).toEqual({ message: "Đơn đã đổi", isStale: true });
    expect(at(404, "Không thấy đơn").isStale).toBe(true);
    expect(at(400, "Sai số").isStale).toBe(false);
  });
});
