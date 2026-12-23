import React, { useState } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  FlatList,
  ScrollView,
  ActivityIndicator,
  StyleSheet,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { NativeStackScreenProps } from "@react-navigation/native-stack";
import { RootStackParamList } from "@/app/navigation/types";
import { theme } from "@/app/theme";
import { extractApiErrorMessage } from "@/shared/utils/apiError";
import { useFavoriteAction } from "@/shared/hooks/useFavoriteAction";
import { LocationFilterModal } from "@/shared/components/LocationFilterModal";
import {
  useInfiniteLocationsQuery,
  useLocationTypesQuery,
  useServicesQuery,
} from "../hooks/useLocationQueries";
import { LocationCard } from "../components/LocationCard";
import { LocationFilterParams } from "../types";

type Props = NativeStackScreenProps<RootStackParamList, "LocationList">;

export const LocationListScreen: React.FC<Props> = ({
  navigation,
  route,
}) => {
  const initialKeyword = route.params?.keyword || "";
  const initialLocationTypeId = route.params?.locationTypeId;

  const [keyword, setKeyword] = useState<string>(initialKeyword);
  const [filterParams, setFilterParams] = useState<LocationFilterParams>({
    keyword: initialKeyword || undefined,
    locationTypeId: initialLocationTypeId,
    limit: 10,
  });

  const [filterModalVisible, setFilterModalVisible] = useState(false);

  const { data: categories = [] } = useLocationTypesQuery();
  const { data: services = [] } = useServicesQuery();
  const { toggleFavorite } = useFavoriteAction();

  const {
    data,
    isLoading,
    isError,
    error,
    isFetchingNextPage,
    hasNextPage,
    fetchNextPage,
    refetch,
    isRefetching,
  } = useInfiniteLocationsQuery(filterParams);

  const handleSearchSubmit = () => {
    setFilterParams((prev) => ({
      ...prev,
      keyword: keyword.trim() || undefined,
    }));
  };

  const handleClearSearch = () => {
    setKeyword("");
    setFilterParams((prev) => ({
      ...prev,
      keyword: undefined,
    }));
  };

  const handleApplyFilters = (newFilters: LocationFilterParams) => {
    setFilterParams((prev) => ({
      ...prev,
      ...newFilters,
      keyword: keyword.trim() || undefined,
    }));
  };

  const handleClearFilter = (key: keyof LocationFilterParams) => {
    setFilterParams((prev) => ({
      ...prev,
      [key]: undefined,
    }));
  };

  const handleToggleRemoveService = (serviceId: number) => {
    setFilterParams((prev) => {
      const next = (prev.serviceIds ?? []).filter((id) => id !== serviceId);
      return {
        ...prev,
        serviceIds: next.length > 0 ? next : undefined,
      };
    });
  };

  const hasActiveFilters = Boolean(
    filterParams.locationTypeId ||
      filterParams.minPrice ||
      filterParams.maxPrice ||
      filterParams.minArea ||
      filterParams.maxArea ||
      filterParams.guestCount ||
      (filterParams.serviceIds && filterParams.serviceIds.length > 0) ||
      filterParams.sortBy
  );

  const allLocations = data?.pages.flatMap((page) => page.data) || [];
  const totalCount = data?.pages[0]?.meta.total ?? allLocations.length;

  return (
    <SafeAreaView style={styles.safeArea} edges={["top"]}>
      {/* 1. Header Bar with Search & Filter */}
      <View style={styles.headerBar}>
        <TouchableOpacity
          accessibilityRole="button"
          accessibilityLabel="Quay lại"
          hitSlop={4}
          activeOpacity={0.8}
          onPress={() => navigation.goBack()}
          style={styles.backButton}
        >
          <Ionicons
            name="arrow-back"
            size={22}
            color={theme.colors.foreground}
          />
        </TouchableOpacity>

        <View style={styles.searchBarContainer}>
          <Ionicons
            name="search-outline"
            size={18}
            color={theme.colors.mutedForeground}
            style={styles.searchIcon}
          />
          <TextInput
            style={styles.searchInput}
            placeholder="Tìm theo tên hoặc địa điểm..."
            placeholderTextColor={theme.colors.mutedForeground}
            value={keyword}
            onChangeText={setKeyword}
            onSubmitEditing={handleSearchSubmit}
            returnKeyType="search"
          />
          {keyword ? (
            <TouchableOpacity
              onPress={handleClearSearch}
              style={styles.clearIcon}
              accessibilityRole="button"
              accessibilityLabel="Xóa từ khóa"
              hitSlop={9}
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
          accessibilityLabel="Bộ lọc"
          hitSlop={4}
          testID="open-filter-modal-btn"
          activeOpacity={0.8}
          onPress={() => setFilterModalVisible(true)}
          style={[
            styles.filterButton,
            hasActiveFilters && styles.filterButtonActive,
          ]}
        >
          <Ionicons
            name="options-outline"
            size={20}
            color={hasActiveFilters ? "#ffffff" : theme.colors.foreground}
          />
          {hasActiveFilters && <View style={styles.filterDot} />}
        </TouchableOpacity>
      </View>

      {/* 2. Quick Active Filter Pills */}
      {hasActiveFilters && (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.activeFiltersRow}
          style={styles.activeFiltersScroll}
        >
          {filterParams.locationTypeId && (
            <TouchableOpacity
              onPress={() => handleClearFilter("locationTypeId")}
              style={styles.activeChip}
            >
              <Text style={styles.activeChipText}>
                {categories.find((c) => c.id === filterParams.locationTypeId)
                  ?.name || "Loại phòng"}
              </Text>
              <Ionicons name="close" size={14} color="#ffffff" />
            </TouchableOpacity>
          )}

          {(filterParams.minPrice || filterParams.maxPrice) && (
            <TouchableOpacity
              onPress={() => {
                handleClearFilter("minPrice");
                handleClearFilter("maxPrice");
              }}
              style={styles.activeChip}
            >
              <Text style={styles.activeChipText}>Khoảng giá</Text>
              <Ionicons name="close" size={14} color="#ffffff" />
            </TouchableOpacity>
          )}

          {(filterParams.minArea || filterParams.maxArea) && (
            <TouchableOpacity
              onPress={() => {
                handleClearFilter("minArea");
                handleClearFilter("maxArea");
              }}
              style={styles.activeChip}
            >
              <Text style={styles.activeChipText}>Diện tích</Text>
              <Ionicons name="close" size={14} color="#ffffff" />
            </TouchableOpacity>
          )}

          {filterParams.guestCount ? (
            <TouchableOpacity
              onPress={() => handleClearFilter("guestCount")}
              style={styles.activeChip}
            >
              <Text style={styles.activeChipText}>
                {filterParams.guestCount} khách
              </Text>
              <Ionicons name="close" size={14} color="#ffffff" />
            </TouchableOpacity>
          ) : null}

          {(filterParams.serviceIds ?? []).map((serviceId) => {
            const serviceName =
              services.find((s) => s.id === serviceId)?.name ??
              `Tiện ích #${serviceId}`;
            return (
              <TouchableOpacity
                key={serviceId}
                onPress={() => handleToggleRemoveService(serviceId)}
                style={styles.activeChip}
              >
                <Text style={styles.activeChipText}>{serviceName}</Text>
                <Ionicons name="close" size={14} color="#ffffff" />
              </TouchableOpacity>
            );
          })}

          {filterParams.sortBy && (
            <TouchableOpacity
              onPress={() => {
                handleClearFilter("sortBy");
                handleClearFilter("sortOrder");
              }}
              style={styles.activeChip}
            >
              <Text style={styles.activeChipText}>Đang sắp xếp</Text>
              <Ionicons name="close" size={14} color="#ffffff" />
            </TouchableOpacity>
          )}
        </ScrollView>
      )}

      {/* 3. Result Count & Status Bar */}
      <View style={styles.statusBar}>
        <Text style={styles.countText}>
          Tìm thấy <Text style={styles.countHighlight}>{totalCount}</Text> chỗ ở
          {filterParams.keyword ? ` tại "${filterParams.keyword}"` : ""}
        </Text>
      </View>

      {/* 4. List of Locations */}
      {isLoading ? (
        <View style={styles.centerLoading}>
          <ActivityIndicator size="large" color={theme.colors.primary} />
          <Text style={styles.loadingText}>Đang tìm kiếm chỗ ở...</Text>
        </View>
      ) : isError ? (
        <View style={styles.emptyContainer}>
          <Ionicons
            name="alert-circle-outline"
            size={60}
            color={theme.colors.danger}
          />
          <Text style={styles.emptyTitle}>Không thể tải danh sách chỗ ở</Text>
          <Text style={styles.emptySubtitle}>
            {extractApiErrorMessage(error, "Đã có lỗi xảy ra. Vui lòng thử lại.")}
          </Text>
          <TouchableOpacity
            style={styles.resetFiltersButton}
            onPress={() => refetch()}
          >
            <Text style={styles.resetFiltersText}>Thử lại</Text>
          </TouchableOpacity>
        </View>
      ) : allLocations.length === 0 ? (
        <View style={styles.emptyContainer}>
          <Ionicons
            name="search-outline"
            size={64}
            color={theme.colors.mutedForeground}
          />
          <Text style={styles.emptyTitle}>Không tìm thấy chỗ ở phù hợp</Text>
          <Text style={styles.emptySubtitle}>
            Hãy thử thay đổi từ khóa tìm kiếm hoặc đặt lại bộ lọc.
          </Text>
          <TouchableOpacity
            style={styles.resetFiltersButton}
            onPress={() => {
              setKeyword("");
              setFilterParams({ limit: 10 });
            }}
          >
            <Text style={styles.resetFiltersText}>Xóa tất cả bộ lọc</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <FlatList
          data={allLocations}
          keyExtractor={(item) => item.id.toString()}
          renderItem={({ item }) => (
            <LocationCard
              location={item}
              variant="list"
              onPress={() =>
                navigation.navigate("LocationDetail", { locationId: item.id })
              }
              onToggleFavorite={() => toggleFavorite(item.id)}
            />
          )}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          onEndReached={() => {
            if (hasNextPage && !isFetchingNextPage) {
              fetchNextPage();
            }
          }}
          onEndReachedThreshold={0.5}
          refreshing={isRefetching}
          onRefresh={refetch}
          ListFooterComponent={
            isFetchingNextPage ? (
              <View style={styles.footerLoader}>
                <ActivityIndicator size="small" color={theme.colors.primary} />
                <Text style={styles.footerLoaderText}>
                  Đang tải thêm homestay...
                </Text>
              </View>
            ) : null
          }
        />
      )}

      {/* Filter Modal */}
      <LocationFilterModal
        visible={filterModalVisible}
        onClose={() => setFilterModalVisible(false)}
        onApply={handleApplyFilters}
        categories={categories}
        services={services}
        initialFilters={filterParams}
      />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },
  headerBar: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: theme.spacing.lg,
    paddingVertical: theme.spacing.sm,
    gap: theme.spacing.sm,
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: theme.colors.surface,
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 1,
    borderColor: theme.colors.border,
    ...theme.shadows.card,
  },
  searchBarContainer: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radius.full,
    paddingHorizontal: theme.spacing.md,
    height: 42,
    borderWidth: 1,
    borderColor: theme.colors.border,
    ...theme.shadows.card,
  },
  searchIcon: {
    marginRight: 6,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    color: theme.colors.foreground,
    paddingVertical: 0,
  },
  clearIcon: {
    padding: 4,
  },
  filterButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: theme.colors.surface,
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 1,
    borderColor: theme.colors.border,
    position: "relative",
    ...theme.shadows.card,
  },
  filterButtonActive: {
    backgroundColor: theme.colors.primary,
    borderColor: theme.colors.primary,
  },
  filterDot: {
    position: "absolute",
    top: 8,
    right: 8,
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: theme.colors.danger,
    borderWidth: 1,
    borderColor: "#ffffff",
  },
  activeFiltersScroll: {
    flexGrow: 0,
  },
  activeFiltersRow: {
    flexDirection: "row",
    paddingHorizontal: theme.spacing.lg,
    paddingVertical: theme.spacing.xs,
    gap: theme.spacing.sm,
  },
  activeChip: {
    minHeight: 40,
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: theme.colors.primary,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: theme.radius.full,
    gap: 4,
  },
  activeChipText: {
    color: "#ffffff",
    fontSize: 12,
    fontWeight: "600",
  },
  statusBar: {
    paddingHorizontal: theme.spacing.lg,
    paddingVertical: theme.spacing.sm,
  },
  countText: {
    fontSize: 14,
    color: theme.colors.mutedForeground,
  },
  countHighlight: {
    fontWeight: "700",
    color: theme.colors.foreground,
  },
  listContent: {
    paddingHorizontal: theme.spacing.lg,
    paddingBottom: theme.spacing.xxxl,
  },
  centerLoading: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  loadingText: {
    marginTop: 12,
    fontSize: 14,
    color: theme.colors.mutedForeground,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: theme.spacing.xxl,
  },
  emptyTitle: {
    fontSize: 17,
    fontWeight: "700",
    color: theme.colors.foreground,
    marginTop: 16,
    textAlign: "center",
  },
  emptySubtitle: {
    fontSize: 13,
    color: theme.colors.mutedForeground,
    marginTop: 6,
    textAlign: "center",
    lineHeight: 18,
  },
  resetFiltersButton: {
    marginTop: 20,
    backgroundColor: theme.colors.primary,
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: theme.radius.full,
  },
  resetFiltersText: {
    color: "#ffffff",
    fontSize: 14,
    fontWeight: "600",
  },
  footerLoader: {
    paddingVertical: theme.spacing.md,
    alignItems: "center",
  },
  footerLoaderText: {
    marginTop: 6,
    fontSize: 12,
    color: theme.colors.mutedForeground,
  },
});
