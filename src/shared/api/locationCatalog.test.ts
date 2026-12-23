import { expect, it, jest } from "@jest/globals";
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
});
