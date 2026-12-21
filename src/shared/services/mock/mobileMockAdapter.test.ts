import { describe, it, expect, beforeEach } from "@jest/globals";
import type { InternalAxiosRequestConfig } from "axios";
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
});
