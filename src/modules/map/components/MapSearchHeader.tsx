import React from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
  StyleSheet,
  Keyboard,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { theme } from "@/app/theme";
import { RADIUS_OPTIONS_KM } from "../constants";
import { LocationSearchResult } from "../types";

export interface MapSearchHeaderProps {
  searchQuery: string;
  onChangeSearch: (value: string) => void;
  onFocusSearch: () => void;
  onClearSearch: () => void;
  searchResults: LocationSearchResult[];
  isSearching: boolean;
  isDropdownOpen: boolean;
  onSelectResult: (result: LocationSearchResult) => void;
  onCloseDropdown: () => void;
  isLocatingGps: boolean;
  onPressGps: () => void;
  radiusKm: number;
  onSelectRadius: (km: number) => void;
  totalCount: number;
  isFetchingLocations: boolean;
  onPressFilter?: () => void;
  hasActiveFilters?: boolean;
}

export const MapSearchHeader: React.FC<MapSearchHeaderProps> = ({
  searchQuery,
  onChangeSearch,
  onFocusSearch,
  onClearSearch,
  searchResults,
  isSearching,
  isDropdownOpen,
  onSelectResult,
  onCloseDropdown,
  isLocatingGps,
  onPressGps,
  radiusKm,
  onSelectRadius,
  totalCount,
  isFetchingLocations,
  onPressFilter,
  hasActiveFilters,
}) => {
  const handleSelectSuggestion = (item: LocationSearchResult) => {
    Keyboard.dismiss();
    onSelectResult(item);
  };

  return (
    <View style={styles.wrapper} pointerEvents="box-none">
      {/* 1. Thanh Tìm Kiếm & Nút GPS */}
      <View style={styles.searchRow}>
        <View style={styles.searchBox}>
          <Ionicons
            name="search-outline"
            size={18}
            color={theme.colors.primary}
            style={styles.searchIcon}
          />
          <TextInput
            style={styles.input}
            placeholder="Tìm địa chỉ, khu vực, thành phố..."
            placeholderTextColor={theme.colors.mutedForeground}
            value={searchQuery}
            onChangeText={onChangeSearch}
            onFocus={onFocusSearch}
            returnKeyType="search"
            onSubmitEditing={() => {
              Keyboard.dismiss();
              onCloseDropdown();
            }}
          />
          {isSearching ? (
            <ActivityIndicator
              size="small"
              color={theme.colors.primary}
              style={styles.clearBtn}
            />
          ) : searchQuery.length > 0 ? (
            <TouchableOpacity
              accessibilityRole="button"
              accessibilityLabel="Xóa từ khóa"
              onPress={onClearSearch}
              style={styles.clearBtn}
              hitSlop={12}
            >
              <Ionicons
                name="close-circle"
                size={18}
                color={theme.colors.mutedForeground}
              />
            </TouchableOpacity>
          ) : null}
        </View>

        <TouchableOpacity
          accessibilityRole="button"
          accessibilityLabel="Vị trí của tôi"
          testID="map-gps-btn"
          activeOpacity={0.85}
          onPress={() => {
            Keyboard.dismiss();
            onPressGps();
          }}
          style={styles.gpsButton}
          disabled={isLocatingGps}
        >
          {isLocatingGps ? (
            <ActivityIndicator size="small" color={theme.colors.primary} />
          ) : (
            <Ionicons
              name="locate"
              size={20}
              color={theme.colors.primary}
            />
          )}
        </TouchableOpacity>

        {onPressFilter ? (
          <TouchableOpacity
            accessibilityRole="button"
            accessibilityLabel="Bộ lọc"
            testID="map-open-filter-btn"
            activeOpacity={0.85}
            onPress={() => {
              Keyboard.dismiss();
              onPressFilter();
            }}
            style={[
              styles.gpsButton,
              hasActiveFilters && styles.filterBtnActive,
            ]}
          >
            <Ionicons
              name="options-outline"
              size={20}
              color={hasActiveFilters ? "#ffffff" : theme.colors.foreground}
            />
          </TouchableOpacity>
        ) : null}
      </View>

      {/* 2. Dropdown Gợi Ý Địa Điểm */}
      {isDropdownOpen && searchResults.length > 0 && (
        <View style={styles.dropdownCard}>
          <View style={styles.dropdownHeader}>
            <Text style={styles.dropdownHeaderText}>
              {searchQuery.trim().length < 2
                ? "Điểm đến phổ biến"
                : "Địa điểm gợi ý"}
            </Text>
            <TouchableOpacity onPress={onCloseDropdown}>
              <Text style={styles.closeDropdownText}>Đóng</Text>
            </TouchableOpacity>
          </View>
          {searchResults.map((item) => (
            <TouchableOpacity
              key={item.id}
              activeOpacity={0.75}
              style={styles.suggestionItem}
              onPress={() => handleSelectSuggestion(item)}
            >
              <View style={styles.pinIconWrap}>
                <Ionicons
                  name="location-outline"
                  size={16}
                  color={theme.colors.primary}
                />
              </View>
              <Text style={styles.suggestionText} numberOfLines={2}>
                {item.displayName}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      )}

      {/* 3. Thanh Chọn Bán Kính & Số Lượng Kết Quả */}
      <View style={styles.filterBarRow}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.radiusScrollContent}
          keyboardShouldPersistTaps="handled"
        >
          <View style={styles.countBadge}>
            {isFetchingLocations ? (
              <ActivityIndicator size="small" color="#ffffff" />
            ) : (
              <>
                <Ionicons name="home" size={12} color={theme.colors.accent} />
                <Text style={styles.countBadgeText}>{totalCount} chỗ ở</Text>
              </>
            )}
          </View>

          {RADIUS_OPTIONS_KM.map((km) => {
            const isSelected = radiusKm === km;
            return (
              <TouchableOpacity
                key={km}
                activeOpacity={0.85}
                onPress={() => onSelectRadius(km)}
                style={[
                  styles.radiusPill,
                  isSelected && styles.radiusPillActive,
                ]}
              >
                <Text
                  style={[
                    styles.radiusPillText,
                    isSelected && styles.radiusPillTextActive,
                  ]}
                >
                  Bán kính {km} km
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  wrapper: {
    position: "absolute",
    top: 12,
    left: 0,
    right: 0,
    zIndex: 20,
  },
  searchRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: theme.spacing.lg,
    gap: theme.spacing.sm,
  },
  searchBox: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radius.lg,
    paddingHorizontal: theme.spacing.md,
    height: 48,
    borderWidth: 1,
    borderColor: theme.colors.border,
    ...theme.shadows.hover,
  },
  searchIcon: {
    marginRight: 8,
  },
  input: {
    flex: 1,
    fontSize: 14,
    color: theme.colors.foreground,
    paddingVertical: 0,
  },
  clearBtn: {
    paddingLeft: 6,
  },
  gpsButton: {
    width: 48,
    height: 48,
    borderRadius: theme.radius.lg,
    backgroundColor: theme.colors.surface,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: theme.colors.border,
    ...theme.shadows.hover,
  },
  filterBtnActive: {
    backgroundColor: theme.colors.primary,
    borderColor: theme.colors.primary,
  },
  dropdownCard: {
    marginHorizontal: theme.spacing.lg,
    marginTop: 8,
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radius.lg,
    paddingVertical: 8,
    borderWidth: 1,
    borderColor: theme.colors.border,
    ...theme.shadows.modal,
  },
  dropdownHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: theme.spacing.md,
    paddingBottom: 6,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
  },
  dropdownHeaderText: {
    fontSize: 11,
    fontWeight: "700",
    color: theme.colors.mutedForeground,
    textTransform: "uppercase",
  },
  closeDropdownText: {
    fontSize: 12,
    fontWeight: "600",
    color: theme.colors.primary,
  },
  suggestionItem: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: theme.spacing.md,
    paddingVertical: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: theme.colors.border,
  },
  pinIconWrap: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: theme.colors.secondary,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 10,
  },
  suggestionText: {
    flex: 1,
    fontSize: 13,
    color: theme.colors.foreground,
    lineHeight: 18,
  },
  filterBarRow: {
    marginTop: 10,
  },
  radiusScrollContent: {
    paddingHorizontal: theme.spacing.lg,
    gap: 8,
    alignItems: "center",
  },
  countBadge: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: theme.colors.foreground,
    paddingHorizontal: 12,
    height: 40,
    borderRadius: theme.radius.full,
    gap: 5,
    ...theme.shadows.card,
  },
  countBadgeText: {
    color: "#ffffff",
    fontSize: 12,
    fontWeight: "700",
  },
  radiusPill: {
    backgroundColor: theme.colors.surface,
    paddingHorizontal: 12,
    height: 40,
    borderRadius: theme.radius.full,
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 1,
    borderColor: theme.colors.border,
    ...theme.shadows.card,
  },
  radiusPillActive: {
    backgroundColor: theme.colors.primary,
    borderColor: theme.colors.primary,
  },
  radiusPillText: {
    fontSize: 12,
    fontWeight: "600",
    color: theme.colors.foreground,
  },
  radiusPillTextActive: {
    color: "#ffffff",
  },
});
