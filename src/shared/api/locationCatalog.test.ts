import { afterEach, describe, expect, it, jest } from "@jest/globals";
import { axiosClient } from "./axiosClient";
import { locationCatalog } from "./locationCatalog";

it("hides location types the admin turned off", async () => {
  jest.spyOn(axiosClient, "get").mockResolvedValue({
    data: [
      { id: 1, name: "Villa", code: "VILLA", isActive: true },
      { id: 2, name: "Cũ", code: "OLD", isActive: false },
      { id: 3, name: "Homestay", code: "HOMESTAY" },
    ],
  });
  const types = await locationCatalog.getLocationTypes();
  expect(types.map((t) => t.id)).toEqual([1, 3]);
  jest.restoreAllMocks();
});

describe("locationCatalog.getLocations", () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  const paramsSentFor = async (params?: Parameters<typeof locationCatalog.getLocations>[0]) => {
    const get = jest.spyOn(axiosClient, "get").mockResolvedValue({ data: {} } as never);
    await locationCatalog.getLocations(params);
    return get.mock.calls[0][1]?.params;
  };

  it("always sends page and limit, which the server requires", async () => {
    expect(await paramsSentFor()).toEqual({ page: 1, limit: 10 });
    jest.restoreAllMocks();
    expect(await paramsSentFor({ limit: 6, page: undefined, sortBy: "averageRating" })).toEqual({
      page: 1,
      limit: 6,
      sortBy: "averageRating",
    });
  });

  it("keeps the page that was asked for", async () => {
    expect(await paramsSentFor({ page: 3, limit: 50 })).toEqual({ page: 3, limit: 50 });
  });
});
