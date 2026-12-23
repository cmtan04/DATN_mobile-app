import React, { useEffect, useState } from "react";
import {
  Modal,
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  Pressable,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { theme } from "@/app/theme";
import {
  LocationFilterParams,
  LocationSortBy,
  LocationSortOrder,
  LocationType,
  ServiceCatalogItem,
} from "@/shared/types/location";

export interface LocationFilterModalProps {
  visible: boolean;
  onClose: () => void;
  onApply: (filters: LocationFilterParams) => void;
  categories: LocationType[];
  services?: ServiceCatalogItem[];
  initialFilters?: LocationFilterParams;
}

const PRICE_RANGES = [
  { label: "Tất cả mức giá", min: undefined, max: undefined },
  { label: "Dưới 500.000 đ", min: undefined, max: 500000 },
  { label: "500k - 1.000.000 đ", min: 500000, max: 1000000 },
  { label: "1.000.000 - 2.000.000 đ", min: 1000000, max: 2000000 },
  { label: "Trên 2.000.000 đ", min: 2000000, max: undefined },
];

const AREA_RANGES = [
  { label: "Tất cả diện tích", min: undefined, max: undefined },
  { label: "Dưới 50 m²", min: undefined, max: 50 },
  { label: "50 - 100 m²", min: 50, max: 100 },
  { label: "100 - 200 m²", min: 100, max: 200 },
  { label: "Trên 200 m²", min: 200, max: undefined },
];

const SORT_OPTIONS: {
  label: string;
  sortBy?: LocationSortBy;
  sortOrder?: LocationSortOrder;
}[] = [
  { label: "Mới nhất", sortBy: "createdAt", sortOrder: "DESC" },
  { label: "Giá tăng dần", sortBy: "price", sortOrder: "ASC" },
  { label: "Giá giảm dần", sortBy: "price", sortOrder: "DESC" },
  { label: "Đánh giá cao nhất", sortBy: "averageRating", sortOrder: "DESC" },
  { label: "Diện tích lớn nhất", sortBy: "area", sortOrder: "DESC" },
];

const findRangeIndex = (
  ranges: Array<{ min?: number; max?: number }>,
  min?: number,
  max?: number
): number => {
  const index = ranges.findIndex((r) => r.min === min && r.max === max);
  return index >= 0 ? index : 0;
};

const findSortIndex = (
  sortBy?: LocationSortBy,
  sortOrder?: LocationSortOrder
): number => {
  if (!sortBy) return 0;
  const index = SORT_OPTIONS.findIndex(
    (opt) => opt.sortBy === sortBy && opt.sortOrder === sortOrder
  );
  return index >= 0 ? index : 0;
};

export const LocationFilterModal: React.FC<LocationFilterModalProps> = ({
  visible,
  onClose,
  onApply,
  categories,
  services = [],
  initialFilters = {},
}) => {
  const activeServices = services.filter((item) => item.isActive !== false);

  const [selectedType, setSelectedType] = useState<number | undefined>(
    initialFilters.locationTypeId
  );
  const [selectedPriceIndex, setSelectedPriceIndex] = useState<number>(() =>
    findRangeIndex(PRICE_RANGES, initialFilters.minPrice, initialFilters.maxPrice)
  );
  const [selectedAreaIndex, setSelectedAreaIndex] = useState<number>(() =>
    findRangeIndex(AREA_RANGES, initialFilters.minArea, initialFilters.maxArea)
  );
  const [guestCount, setGuestCount] = useState<number>(
    initialFilters.guestCount ?? 0
  );
  const [selectedServiceIds, setSelectedServiceIds] = useState<number[]>(
    initialFilters.serviceIds ?? []
  );
  const [selectedSortIndex, setSelectedSortIndex] = useState<number>(() =>
    findSortIndex(initialFilters.sortBy, initialFilters.sortOrder)
  );

  useEffect(() => {
    if (!visible) return;
    setSelectedType(initialFilters.locationTypeId);
    setSelectedPriceIndex(
      findRangeIndex(PRICE_RANGES, initialFilters.minPrice, initialFilters.maxPrice)
    );
    setSelectedAreaIndex(
      findRangeIndex(AREA_RANGES, initialFilters.minArea, initialFilters.maxArea)
    );
    setGuestCount(initialFilters.guestCount ?? 0);
    setSelectedServiceIds(initialFilters.serviceIds ?? []);
    setSelectedSortIndex(
      findSortIndex(initialFilters.sortBy, initialFilters.sortOrder)
    );
  }, [visible, initialFilters]);

  const handleToggleService = (serviceId: number) => {
    setSelectedServiceIds((prev) =>
      prev.includes(serviceId)
        ? prev.filter((id) => id !== serviceId)
        : [...prev, serviceId].sort((a, b) => a - b)
    );
  };

  const handleReset = () => {
    setSelectedType(undefined);
    setSelectedPriceIndex(0);
    setSelectedAreaIndex(0);
    setGuestCount(0);
    setSelectedServiceIds([]);
    setSelectedSortIndex(0);
  };

  const handleApply = () => {
    const priceRange = PRICE_RANGES[selectedPriceIndex] ?? PRICE_RANGES[0];
    const areaRange = AREA_RANGES[selectedAreaIndex] ?? AREA_RANGES[0];
    const sort = SORT_OPTIONS[selectedSortIndex] ?? SORT_OPTIONS[0];

    onApply({
      ...initialFilters,
      locationTypeId: selectedType,
      minPrice: priceRange.min,
      maxPrice: priceRange.max,
      minArea: areaRange.min,
      maxArea: areaRange.max,
      guestCount: guestCount > 0 ? guestCount : undefined,
      serviceIds: selectedServiceIds.length > 0 ? selectedServiceIds : undefined,
      sortBy: sort.sortBy,
      sortOrder: sort.sortOrder,
    });
    onClose();
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent
      onRequestClose={onClose}
    >
      <View style={styles.backdrop}>
        <Pressable
          style={styles.dismissArea}
          onPress={onClose}
          accessibilityRole="button"
          accessibilityLabel="Đóng bộ lọc"
        />

        <View style={styles.sheetContainer}>
          <View style={styles.handleBar} />

          <View style={styles.header}>
            <TouchableOpacity
              onPress={handleReset}
              style={styles.resetButton}
              accessibilityRole="button"
              hitSlop={10}
            >
              <Text style={styles.resetText}>Thiết lập lại</Text>
            </TouchableOpacity>
            <Text style={styles.headerTitle}>Bộ Lọc Tìm Kiếm</Text>
            <TouchableOpacity
              onPress={onClose}
              style={styles.closeButton}
              accessibilityRole="button"
              accessibilityLabel="Đóng"
              hitSlop={7}
            >
              <Ionicons name="close" size={22} color={theme.colors.foreground} />
            </TouchableOpacity>
          </View>

          <ScrollView
            style={styles.scrollArea}
            contentContainerStyle={styles.scrollContent}
            showsVerticalScrollIndicator={false}
          >
            {/* 1. Khoảng giá */}
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Khoảng Giá (VNĐ / đêm)</Text>
              <View style={styles.chipGrid}>
                {PRICE_RANGES.map((range, index) => {
                  const isActive = selectedPriceIndex === index;
                  return (
                    <TouchableOpacity
                      key={range.label}
                      onPress={() => setSelectedPriceIndex(index)}
                      style={[styles.chip, isActive && styles.chipActive]}
                    >
                      <Text
                        style={[
                          styles.chipText,
                          isActive && styles.chipTextActive,
                        ]}
                      >
                        {range.label}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>

            {/* 2. Diện tích */}
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Diện Tích (m²)</Text>
              <View style={styles.chipGrid}>
                {AREA_RANGES.map((range, index) => {
                  const isActive = selectedAreaIndex === index;
                  return (
                    <TouchableOpacity
                      key={range.label}
                      onPress={() => setSelectedAreaIndex(index)}
                      style={[styles.chip, isActive && styles.chipActive]}
                    >
                      <Text
                        style={[
                          styles.chipText,
                          isActive && styles.chipTextActive,
                        ]}
                      >
                        {range.label}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>

            {/* 3. Số khách tối thiểu */}
            <View style={styles.section}>
              <View style={styles.stepperHeader}>
                <Text style={styles.sectionTitle}>Số Khách Tối Thiểu</Text>
                <View style={styles.stepperControls}>
                  <TouchableOpacity
                    accessibilityRole="button"
                    accessibilityLabel="Giảm số khách"
                    hitSlop={5}
                    testID="guest-minus-btn"
                    onPress={() => setGuestCount((prev) => Math.max(0, prev - 1))}
                    style={styles.stepperBtn}
                  >
                    <Ionicons
                      name="remove"
                      size={18}
                      color={theme.colors.foreground}
                    />
                  </TouchableOpacity>
                  <Text testID="guest-count-value" style={styles.stepperValue}>
                    {guestCount}
                  </Text>
                  <TouchableOpacity
                    accessibilityRole="button"
                    accessibilityLabel="Tăng số khách"
                    hitSlop={5}
                    testID="guest-plus-btn"
                    onPress={() => setGuestCount((prev) => prev + 1)}
                    style={styles.stepperBtn}
                  >
                    <Ionicons
                      name="add"
                      size={18}
                      color={theme.colors.foreground}
                    />
                  </TouchableOpacity>
                </View>
              </View>
            </View>

            {/* 4. Loại hình chỗ ở */}
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Loại Hình Chỗ Ở</Text>
              <View style={styles.chipGrid}>
                <TouchableOpacity
                  onPress={() => setSelectedType(undefined)}
                  style={[styles.chip, !selectedType && styles.chipActive]}
                >
                  <Text
                    style={[
                      styles.chipText,
                      !selectedType && styles.chipTextActive,
                    ]}
                  >
                    Tất cả
                  </Text>
                </TouchableOpacity>

                {categories.map((cat) => {
                  const isActive = selectedType === cat.id;
                  return (
                    <TouchableOpacity
                      key={cat.id}
                      onPress={() => setSelectedType(cat.id)}
                      style={[styles.chip, isActive && styles.chipActive]}
                    >
                      <Text
                        style={[
                          styles.chipText,
                          isActive && styles.chipTextActive,
                        ]}
                      >
                        {cat.name}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>

            {/* 5. Tiện ích / Dịch vụ đi kèm */}
            {activeServices.length > 0 && (
              <View style={styles.section}>
                <Text style={styles.sectionTitle}>Tiện Ích</Text>
                <View style={styles.chipGrid}>
                  {activeServices.map((service) => {
                    const isActive = selectedServiceIds.includes(service.id);
                    return (
                      <TouchableOpacity
                        key={service.id}
                        onPress={() => handleToggleService(service.id)}
                        style={[styles.chip, isActive && styles.chipActive]}
                      >
                        <Text
                          style={[
                            styles.chipText,
                            isActive && styles.chipTextActive,
                          ]}
                        >
                          {service.name}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </View>
            )}

            {/* 6. Sắp xếp theo */}
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Sắp Xếp Theo</Text>
              {SORT_OPTIONS.map((opt, index) => {
                const isSelected = selectedSortIndex === index;
                return (
                  <TouchableOpacity
                    accessibilityRole="radio"
                    accessibilityState={{ checked: isSelected }}
                    key={opt.label}
                    onPress={() => setSelectedSortIndex(index)}
                    style={styles.radioRow}
                  >
                    <Ionicons
                      name={isSelected ? "radio-button-on" : "radio-button-off"}
                      size={20}
                      color={
                        isSelected
                          ? theme.colors.primary
                          : theme.colors.mutedForeground
                      }
                    />
                    <Text
                      style={[
                        styles.radioLabel,
                        isSelected && styles.radioLabelActive,
                      ]}
                    >
                      {opt.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </ScrollView>

          <SafeAreaView style={styles.footer} edges={["bottom"]}>
            <TouchableOpacity
              activeOpacity={0.85}
              onPress={handleApply}
              style={styles.applyButton}
            >
              <Text style={styles.applyText}>Áp Dụng Bộ Lọc</Text>
            </TouchableOpacity>
          </SafeAreaView>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: "rgba(15, 25, 35, 0.45)",
    justifyContent: "flex-end",
  },
  dismissArea: {
    flex: 1,
  },
  sheetContainer: {
    backgroundColor: theme.colors.surface,
    borderTopLeftRadius: theme.radius.xl,
    borderTopRightRadius: theme.radius.xl,
    maxHeight: "88%",
    paddingTop: theme.spacing.sm,
    ...theme.shadows.modal,
  },
  handleBar: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: theme.colors.muted,
    alignSelf: "center",
    marginBottom: theme.spacing.sm,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: theme.spacing.lg,
    paddingBottom: theme.spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
  },
  headerTitle: {
    fontSize: 17,
    fontWeight: "700",
    color: theme.colors.foreground,
  },
  resetButton: {
    paddingVertical: 4,
  },
  resetText: {
    fontSize: 13,
    color: theme.colors.primary,
    fontWeight: "600",
  },
  closeButton: {
    padding: 4,
  },
  scrollArea: {
    flexGrow: 0,
  },
  scrollContent: {
    padding: theme.spacing.lg,
  },
  section: {
    marginBottom: theme.spacing.xl,
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: "700",
    color: theme.colors.foreground,
    marginBottom: theme.spacing.sm,
  },
  stepperHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  stepperControls: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  stepperBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: theme.colors.secondary,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  stepperValue: {
    minWidth: 24,
    textAlign: "center",
    fontSize: 15,
    fontWeight: "700",
    color: theme.colors.foreground,
  },
  chipGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: theme.spacing.sm,
  },
  chip: {
    minHeight: 40,
    justifyContent: "center",
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: theme.radius.full,
    backgroundColor: theme.colors.secondary,
    borderWidth: 1,
    borderColor: "transparent",
  },
  chipActive: {
    backgroundColor: theme.colors.primary,
    borderColor: theme.colors.primary,
  },
  chipText: {
    fontSize: 13,
    color: theme.colors.foreground,
    fontWeight: "500",
  },
  chipTextActive: {
    color: "#ffffff",
    fontWeight: "700",
  },
  radioRow: {
    minHeight: 44,
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 10,
  },
  radioLabel: {
    marginLeft: 10,
    fontSize: 14,
    color: theme.colors.foreground,
  },
  radioLabelActive: {
    fontWeight: "700",
    color: theme.colors.primary,
  },
  footer: {
    padding: theme.spacing.lg,
    borderTopWidth: 1,
    borderTopColor: theme.colors.border,
    backgroundColor: theme.colors.surface,
  },
  applyButton: {
    backgroundColor: theme.colors.primary,
    height: 48,
    borderRadius: theme.radius.md,
    justifyContent: "center",
    alignItems: "center",
  },
  applyText: {
    color: "#ffffff",
    fontSize: 15,
    fontWeight: "700",
  },
});
