import { describe, it, expect, jest } from "@jest/globals";
import React from "react";
import { fireEvent, render, screen } from "@testing-library/react-native";
import { LocationFilterModal } from "./LocationFilterModal";
import { LocationType, ServiceCatalogItem } from "@/shared/types/location";

const CATEGORIES: LocationType[] = [
  { id: 1, name: "Homestay", code: "HOMESTAY", typeUnit: "căn" },
  { id: 2, name: "Villa", code: "VILLA", typeUnit: "căn" },
];

const SERVICES: ServiceCatalogItem[] = [
  { id: 10, name: "Wifi", isActive: true },
  { id: 20, name: "Hồ bơi", isActive: true },
];

describe("LocationFilterModal", () => {
  it("removes dead rating filter and applies guestCount, area range, and multi-select serviceIds", () => {
    const onApply = jest.fn();
    const onClose = jest.fn();

    render(
      <LocationFilterModal
        visible={true}
        onClose={onClose}
        onApply={onApply}
        categories={CATEGORIES}
        services={SERVICES}
        initialFilters={{}}
      />
    );

    expect(screen.queryByText("Đánh Giá Của Khách")).toBeNull();
    expect(screen.queryByText("⭐ 4.5+")).toBeNull();

    // Select Villa, area 50-100m2, Wifi + Hồ bơi, 3 guests, sort Giá tăng dần
    fireEvent.press(screen.getByText("Villa"));
    fireEvent.press(screen.getByText("50 - 100 m²"));
    fireEvent.press(screen.getByText("Wifi"));
    fireEvent.press(screen.getByText("Hồ bơi"));
    fireEvent.press(screen.getByTestId("guest-plus-btn"));
    fireEvent.press(screen.getByTestId("guest-plus-btn"));
    fireEvent.press(screen.getByTestId("guest-plus-btn"));
    fireEvent.press(screen.getByText("Giá tăng dần"));

    fireEvent.press(screen.getByText("Áp Dụng Bộ Lọc"));

    expect(onApply).toHaveBeenCalledWith(
      expect.objectContaining({
        locationTypeId: 2,
        minArea: 50,
        maxArea: 100,
        guestCount: 3,
        serviceIds: [10, 20],
        sortBy: "price",
        sortOrder: "ASC",
      })
    );
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("syncs internal state when visible re-opens with updated initialFilters", () => {
    const onApply = jest.fn();
    const { rerender } = render(
      <LocationFilterModal
        visible={true}
        onClose={jest.fn()}
        onApply={onApply}
        categories={CATEGORIES}
        services={SERVICES}
        initialFilters={{ locationTypeId: 1, serviceIds: [10] }}
      />
    );

    // Toggle Wifi off and switch type, then close without applying
    fireEvent.press(screen.getByText("Wifi"));
    fireEvent.press(screen.getByText("Villa"));

    rerender(
      <LocationFilterModal
        visible={false}
        onClose={jest.fn()}
        onApply={onApply}
        categories={CATEGORIES}
        services={SERVICES}
        initialFilters={{ locationTypeId: 1, serviceIds: [20], guestCount: 2 }}
      />
    );

    rerender(
      <LocationFilterModal
        visible={true}
        onClose={jest.fn()}
        onApply={onApply}
        categories={CATEGORIES}
        services={SERVICES}
        initialFilters={{ locationTypeId: 1, serviceIds: [20], guestCount: 2 }}
      />
    );

    expect(screen.getByTestId("guest-count-value").props.children).toBe(2);
    fireEvent.press(screen.getByText("Áp Dụng Bộ Lọc"));

    expect(onApply).toHaveBeenCalledWith(
      expect.objectContaining({
        locationTypeId: 1,
        serviceIds: [20],
        guestCount: 2,
      })
    );
  });
});
