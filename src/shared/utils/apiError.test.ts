import { describe, it, expect } from "@jest/globals";
import { extractApiErrorMessage, getAccountLock } from "./apiError";

describe("extractApiErrorMessage", () => {
  it("extracts array messages from NestJS API errors", () => {
    const err = {
      response: {
        data: {
          message: ["Số điện thoại không đúng định dạng", "Mật khẩu yếu"],
        },
      },
    };
    expect(extractApiErrorMessage(err, "Fallback")).toBe(
      "Số điện thoại không đúng định dạng\nMật khẩu yếu"
    );
  });

  it("extracts concrete single error string and replaces generic HTTP phrases", () => {
    expect(
      extractApiErrorMessage(
        { response: { data: { message: "Email chưa được xác thực" } } },
        "Fallback"
      )
    ).toBe("Email chưa được xác thực");

    expect(extractApiErrorMessage(new Error("Request failed with status code 401"), "Đăng nhập thất bại")).toBe(
      "Đăng nhập thất bại"
    );
    expect(extractApiErrorMessage(new Error("Network Error"), "Lỗi mạng")).toContain(
      "Lỗi mạng"
    );
    expect(extractApiErrorMessage({ message: "Bad Request" }, "Dữ liệu không hợp lệ")).toBe(
      "Dữ liệu không hợp lệ"
    );
  });

  it("maps timeout errors cleanly", () => {
    expect(
      extractApiErrorMessage({ code: "ECONNABORTED", message: "timeout of 15000ms exceeded" }, "Fallback")
    ).toContain("Hết thời gian kết nối");
  });

  it("reads the lock only from a blocked account", () => {
    const lock = { reason: "Spam", lockedAt: null, unlockRequest: null };
    const refusal = (data: object) => ({ response: { status: 401, data } });
    expect(getAccountLock(refusal({ code: "AUTH_ACCOUNT_BLOCKED", lock }))).toEqual(lock);
    expect(getAccountLock(refusal({ code: "AUTH_ACCOUNT_BLOCKED" }))).toBeUndefined();
    expect(getAccountLock(refusal({ code: "AUTH_INVALID_CREDENTIALS", lock }))).toBeUndefined();
    expect(getAccountLock(new Error("Network Error"))).toBeUndefined();
  });
});
