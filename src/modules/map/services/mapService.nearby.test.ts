import { beforeEach, describe, expect, it, jest } from "@jest/globals";
import { locationCatalog } from "@/shared/api/locationCatalog";
import { GetLocationsResponse } from "@/shared/types/location";
import { mapService } from "./mapService";

/** A server holding `total` places, 100 per page. */
const serve = (total: number) =>
  jest.spyOn(locationCatalog, "getLocations").mockImplementation(async (params) => {
    const page = params?.page ?? 1;
    const count = Math.min(100, total - (page - 1) * 100);
    return {
      data: Array.from({ length: count }, (_, i) => ({ id: (page - 1) * 100 + i + 1 })),
      meta: { page, limit: 100, total, totalPages: Math.ceil(total / 100) },
    } as GetLocationsResponse;
  });

const load = () => mapService.getNearbyLocations({ lat: 21, lng: 105, radiusKm: 10 });

describe("mapService.getNearbyLocations", () => {
  beforeEach(() => {
    jest.restoreAllMocks();
  });

  it("asks once when everything fits on one page", async () => {
    const spy = serve(100);
    expect((await load()).data).toHaveLength(100);
    expect(spy).toHaveBeenCalledTimes(1);
  });

  it("loads the places after the first 100", async () => {
    serve(230);
    const { data, meta } = await load();
    expect(data.map(({ id }) => id)).toEqual(Array.from({ length: 230 }, (_, i) => i + 1));
    expect(meta.total).toBe(230);
  });

  it("stops at 500 places and still tells the real total", async () => {
    const spy = serve(1200);
    const { data, meta } = await load();
    expect(data).toHaveLength(500);
    expect(meta.total).toBe(1200);
    expect(spy).toHaveBeenCalledTimes(5);
  });

  it("keeps the places it got when a later page fails", async () => {
    const spy = serve(230);
    const answer = spy.getMockImplementation()!;
    spy.mockImplementation(async (params) => {
      if (params?.page === 2) throw new Error("Network Error");
      return answer(params);
    });
    expect((await load()).data).toHaveLength(130);
  });
});
