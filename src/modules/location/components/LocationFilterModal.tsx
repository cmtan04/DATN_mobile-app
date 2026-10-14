import React, { useState } from "react";
import {
  Modal,
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  Pressable,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { theme } from "@/app/theme";
import { LocationFilterParams, LocationType } from "../types";

interface LocationFilterModalProps {
  visible: boolean;
  onClose: () => void;
  onApply: (filters: LocationFilterParams) => void;
  categories: LocationType[];
  initialFilters?: LocationFilterParams;
}

const PRICE_RANGES = [
  { label: "Tất cả mức giá", min: undefined, max: undefined },
  { label: "Dưới 500.000 đ", min: undefined, max: 500000 },
  { label: "500k - 1.000.000 đ", min: 500000, max: 1000000 },
  { label: "1.000.000 - 2.000.000 đ", min: 1000000, max: 2000000 },
  { label: "Trên 2.000.000 đ", min: 2000000, max: undefined },
];

const RATINGS = [
  { label: "Tất cả", value: undefined },
  { label: "⭐ 3+", value: 3 },
  { label: "⭐ 4+", value: 4 },
  { label: "⭐ 4.5+", value: 4.5 },
];

const SORT_OPTIONS: {
  label: string;
  sortBy?: "price" | "averageRating" | "createdAt";
  sortOrder?: "ASC" | "DESC";
}[] = [
  { label: "Mới nhất", sortBy: "createdAt", sortOrder: "DESC" },
  { label: "Giá tăng dần", sortBy: "price", sortOrder: "ASC" },
  { label: "Giá giảm dần", sortBy: "price", sortOrder: "DESC" },
  { label: "Đánh giá cao nhất", sortBy: "averageRating", sortOrder: "DESC" },
];

export const LocationFilterModal: React.FC<LocationFilterModalProps> = ({
  visible,
  onClose,
  onApply,
  categories,
  initialFilters = {},
}) => {
  const [selectedType, setSelectedType] = useState<number | undefined>(
    initialFilters.locationTypeId
  );
  const [selectedPriceIndex, setSelectedPriceIndex] = useState<number>(0);
  const [selectedRating, setSelectedRating] = useState<number | undefined>(
    undefined
  );
  const [selectedSortIndex, setSelectedSortIndex] = useState<number>(0);

  const handleReset = () => {
    setSelectedType(undefined);
    setSelectedPriceIndex(0);
    setSelectedRating(undefined);
    setSelectedSortIndex(0);
  };

  const handleApply = () => {
    const priceRange = PRICE_RANGES[selectedPriceIndex];
    const sort = SORT_OPTIONS[selectedSortIndex];

    onApply({
      ...initialFilters,
      locationTypeId: selectedType,
      minPrice: priceRange.min,
      maxPrice: priceRange.max,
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
        <Pressable style={styles.dismissArea} onPress={onClose} />

        <View style={styles.sheetContainer}>
          {/* Top Handle Bar */}
          <View style={styles.handleBar} />

          {/* Header */}
          <View style={styles.header}>
            <TouchableOpacity onPress={handleReset} style={styles.resetButton}>
              <Text style={styles.resetText}>Thiết lập lại</Text>
            </TouchableOpacity>
            <Text style={styles.headerTitle}>Bộ Lọc Tìm Kiếm</Text>
            <TouchableOpacity onPress={onClose} style={styles.closeButton}>
              <Ionicons name="close" size={22} color={theme.colors.foreground} />
            </TouchableOpacity>
          </View>

          {/* Scrollable Filter Content */}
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
                      style={[
                        styles.chip,
                        isActive && styles.chipActive,
                      ]}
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

            {/* 2. Loại hình chỗ ở */}
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Loại Hình Chỗ Ở</Text>
              <View style={styles.chipGrid}>
                <TouchableOpacity
                  onPress={() => setSelectedType(undefined)}
                  style={[
                    styles.chip,
                    !selectedType && styles.chipActive,
                  ]}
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
                      style={[
                        styles.chip,
                        isActive && styles.chipActive,
                      ]}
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

            {/* 3. Đánh giá của khách */}
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Đánh Giá Của Khách</Text>
              <View style={styles.chipRow}>
                {RATINGS.map((rating) => {
                  const isActive = selectedRating === rating.value;
                  return (
                    <TouchableOpacity
                      key={rating.label}
                      onPress={() => setSelectedRating(rating.value)}
                      style={[
                        styles.ratingChip,
                        isActive && styles.chipActive,
                      ]}
                    >
                      <Text
                        style={[
                          styles.chipText,
                          isActive && styles.chipTextActive,
                        ]}
                      >
                        {rating.label}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>

            {/* 4. Sắp xếp theo */}
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Sắp Xếp Theo</Text>
              {SORT_OPTIONS.map((opt, index) => {
                const isSelected = selectedSortIndex === index;
                return (
                  <TouchableOpacity
                    key={opt.label}
                    onPress={() => setSelectedSortIndex(index)}
                    style={styles.radioRow}
                  >
                    <Ionicons
                      name={
                        isSelected ? "radio-button-on" : "radio-button-off"
                      }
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

          {/* Sticky Bottom Actions */}
          <View style={styles.footer}>
            <TouchableOpacity
              activeOpacity={0.85}
              onPress={handleApply}
              style={styles.applyButton}
            >
              <Text style={styles.applyText}>Áp Dụng Bộ Lọc</Text>
            </TouchableOpacity>
          </View>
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
    maxHeight: "85%",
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
  chipGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: theme.spacing.sm,
  },
  chipRow: {
    flexDirection: "row",
    gap: theme.spacing.sm,
  },
  chip: {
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
  ratingChip: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: theme.radius.full,
    backgroundColor: theme.colors.secondary,
    alignItems: "center",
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
