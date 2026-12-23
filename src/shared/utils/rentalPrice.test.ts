import { expect, it } from "@jest/globals";
import { listPriceUnit, nightlyPriceOf } from "./rentalPrice";

it("never reads an hourly price as a nightly one", () => {
  expect(nightlyPriceOf({ price: 150000, hourlyPrice: 150000 })).toBeNull();
  expect(
    nightlyPriceOf({ price: 900000, hourlyPrice: 150000, nightlyPrice: 900000 })
  ).toBe(900000);
  // Places from before the two price columns only have the one price.
  expect(nightlyPriceOf({ price: 800000 })).toBe(800000);
});

it("tells the unit of the list price", () => {
  expect(listPriceUnit("VND/giờ")).toBe("giờ");
  expect(listPriceUnit("VND")).toBe("đêm");
  expect(listPriceUnit(undefined)).toBe("đêm");
});
