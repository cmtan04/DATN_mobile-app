import type { LocationDetail } from "@/shared/types/location";

/**
 * The nightly price, or null when the place is rented by the hour only:
 * such a place keeps its hourly price in `price`.
 */
export const nightlyPriceOf = ({
  price,
  hourlyPrice,
  nightlyPrice,
}: Pick<LocationDetail, "price" | "hourlyPrice" | "nightlyPrice">):
  | number
  | null => nightlyPrice ?? (hourlyPrice ? null : price);

/** What the list price (`price`) of a place is for. */
export const listPriceUnit = (priceUnit?: string | null): "giờ" | "đêm" =>
  /giờ/i.test(priceUnit ?? "") ? "giờ" : "đêm";
