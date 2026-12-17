import { describe, it, expect } from "@jest/globals";
import {
  PASSWORD_REGEX,
  PHONE_REGEX,
  OTP_REGEX,
  isValidPassword,
  isValidPhoneNumber,
  isValidHttpUrl,
  isClientPortalUser,
  ADMIN_PORTAL_BLOCKED_MESSAGE,
} from "./authValidation";

describe("authValidation", () => {
  it("validates password strength 6..255 with letter and digit", () => {
    expect(PASSWORD_REGEX.test("abc123")).toBe(true);
    expect(isValidPassword("Pass1234")).toBe(true);
    expect(isValidPassword("123456")).toBe(false);
    expect(isValidPassword("abcdef")).toBe(false);
    expect(isValidPassword("a1b2c")).toBe(false);
    expect(isValidPassword("a1".repeat(130))).toBe(false);
  });

  it("validates Vietnamese phone format and max length 50", () => {
    expect(PHONE_REGEX.test("0912345678")).toBe(true);
    expect(isValidPhoneNumber("+84912345678")).toBe(true);
    expect(isValidPhoneNumber("091234567")).toBe(true);
    expect(isValidPhoneNumber("12345678")).toBe(false);
    expect(isValidPhoneNumber("0912")).toBe(false);
    expect(isValidPhoneNumber("091234567890")).toBe(false);
  });

  it("validates 6-digit OTP and HTTP(S) URLs", () => {
    expect(OTP_REGEX.test("123456")).toBe(true);
    expect(OTP_REGEX.test("12345")).toBe(false);
    expect(isValidHttpUrl("https://cdn.example.com/a.png")).toBe(true);
    expect(isValidHttpUrl("http://localhost:3000/doc.jpg")).toBe(true);
    expect(isValidHttpUrl("/uploads/a.png")).toBe(false);
    expect(isValidHttpUrl("ftp://example.com/a.png")).toBe(false);
  });

  it("permits Owner (1) and User (2) on client portal and rejects Admin (0)", () => {
    expect(isClientPortalUser({ userRole: 1 })).toBe(true);
    expect(isClientPortalUser({ userRole: 2 })).toBe(true);
    expect(isClientPortalUser({ userRole: 0 })).toBe(false);
    expect(isClientPortalUser(null)).toBe(false);
    expect(ADMIN_PORTAL_BLOCKED_MESSAGE).toContain("Quản trị viên");
  });
});
