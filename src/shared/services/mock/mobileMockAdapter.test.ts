import { describe, it, expect, beforeEach } from "@jest/globals";
import type { InternalAxiosRequestConfig } from "axios";
import { hostContactOf, isEligibleSignedTicket } from "@/modules/booking/utils/ticketUtils";
import { mobileMockAdapter, resetMobileMockData } from "./mobileMockAdapter";

const callMock = (method: string, url: string, data?: unknown) =>
  mobileMockAdapter({
    method,
    url,
    data,
    headers: {},
  } as InternalAxiosRequestConfig);

describe("mobileMockAdapter", () => {
  beforeEach(() => {
    resetMobileMockData();
  });

  it("marks every notification as read", async () => {
    const { unreadCount } = (await callMock("get", "/notifications/me")).data;
    expect(unreadCount).toBeGreaterThan(0);
    const { data } = await callMock("patch", "/notifications/read-all");
    expect(data).toEqual({ updated: unreadCount });
    expect((await callMock("get", "/notifications/me")).data.unreadCount).toBe(0);
  });

  it("lets the locked sample account ask for unlocking once", async () => {
    const account = { email: "locked@stayhub.vn", password: "Pass1234" };
    const lock = () => callMock("post", "/auth/sign-in", account).catch((e) => e.response.data.lock);
    expect(await lock()).toMatchObject({ unlockRequest: null });
    const ask = () => callMock("post", "/auth/unlock-requests", { ...account, message: "Xin mở" });
    expect((await ask()).status).toBe(201);
    expect(await lock()).toMatchObject({ unlockRequest: { status: "PENDING", message: "Xin mở" } });
    await expect(ask()).rejects.toMatchObject({ response: { status: 409 } });
  });

  it("returns locations, toggles favourite, creates booking, and submits review", async () => {
    const locs = await callMock("get", "/locations");
    expect(locs.status).toBe(200);
    expect(locs.data.data.length).toBeGreaterThan(0);

    const fav = await callMock("post", "/locations/2/toggle-favourite");
    expect(fav.data.isFavourite).toBe(true);

    const booking = await callMock("post", "/booking", {
      locationId: 1,
      bookingType: "HOURLY",
      quantity: 1,
    });
    expect(booking.status).toBe(201);
    expect(booking.data.bookingCode).toMatch(/^SHB-/);

    const review = await callMock("post", "/location-reviews", {
      locationId: 1,
      rating: 5,
      comment: "Tuyệt vời",
    });
    expect(review.status).toBe(201);
  });

  it("serves shapes the booking screens accept and applies guest actions", async () => {
    const codeOf = async (status: number) =>
      (await callMock("get", "/booking/me")).data.data.find(
        (b: { status: number }) => b.status === status
      );

    expect((await callMock("get", "/booking/me")).data.meta.totalPages).toBe(1);
    const { bookingCode } = await codeOf(2);
    const ticket = (await callMock("get", `/booking/${bookingCode}/ticket`)).data;
    expect(isEligibleSignedTicket(ticket)).toBe(true);
    expect(hostContactOf(ticket, false).kind).toBe("phone");

    const banks = (await callMock("get", "/banks")).data;
    const cancelled = await codeOf(3);
    const account = { bookingCode: cancelled.bookingCode, bankBin: banks[0].bin };
    await callMock("put", "/transactions/refund-account", account);
    expect((await codeOf(3)).refundStatus).toBe("PENDING");
    await expect(
      callMock("put", "/transactions/refund-account", account)
    ).rejects.toMatchObject({ response: { status: 409 } });

    const noShow = await codeOf(6);
    await callMock("post", `/booking/${noShow.bookingCode}/arrival-claim`, { note: "Đã đến" });
    expect(await codeOf(6)).toMatchObject({ noShowState: "DISPUTED", canClaimArrival: false });

    await callMock("post", "/location-questions", { locationId: 1, content: "Có bếp không?" });
    const questions = await callMock("get", "/location-questions/location/1");
    expect(questions.data.data[0]).toMatchObject({ content: "Có bếp không?", answer: null });
  });
});
