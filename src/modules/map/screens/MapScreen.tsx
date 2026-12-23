import React, { useState } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Keyboard,
  Linking,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useNavigation, useRoute, RouteProp } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { MainTabParamList, RootStackParamList } from "@/app/navigation/types";
import { theme } from "@/app/theme";
import { LocationFilterModal } from "@/shared/components/LocationFilterModal";
import { useFavoriteAction } from "@/shared/hooks/useFavoriteAction";
import { LocationFilterParams } from "@/shared/types/location";
import { useLocationMap } from "../hooks/useLocationMap";
import {
  useMapLocationTypesQuery,
  useMapServicesQuery,
} from "../hooks/useMapQueries";
import { LeafletMapView } from "../components/LeafletMapView";
import { MapSearchHeader } from "../components/MapSearchHeader";
import { MapPreviewCard } from "../components/MapPreviewCard";

export const MapScreen: React.FC = () => {
  const navigation =
    useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const route = useRoute<RouteProp<MainTabParamList, "MapTab">>();
  const [filterModalVisible, setFilterModalVisible] = useState(false);

  const {
    center,
    addressLabel,
    radiusKm,
    setRadiusKm,
    filterParams,
    setFilterParams,
    locations,
    markers,
    totalCount,
    selectedLocationId,
    setSelectedLocationId,
    selectedLocation,
    isLoading,
    isFetching,
    searchQuery,
    setSearchQuery,
    searchResults,
    isSearching,
    isDropdownOpen,
    setIsDropdownOpen,
    isLocatingGps,
    locationPermissionDenied,
    handleSelectSearchResult,
    handleFocusSearch,
    handleClearSearch,
    requestCurrentLocation,
    resolveCoordinateAddress,
    handleCycleLocation,
  } = useLocationMap({
    initialLat: route.params?.lat,
    initialLng: route.params?.lng,
    initialTitle: route.params?.title,
    initialLocationId: route.params?.locationId,
  });

  const { data: categories = [] } = useMapLocationTypesQuery();
  const { data: services = [] } = useMapServicesQuery();
  const { toggleFavorite } = useFavoriteAction();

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

  const handleApplyFilters = (nextFilters: LocationFilterParams) => {
    setFilterParams(nextFilters);
    setSelectedLocationId(null);
  };

  const handleOpenDetail = (locationId: number) => {
    navigation.navigate("LocationDetail", { locationId });
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={["top"]}>
      <View style={styles.mapContainer}>
        {/* 1. Thanh Tìm Kiếm Địa Chỉ, Bộ Lọc & Chọn Bán Kính Nổi */}
        <MapSearchHeader
          searchQuery={searchQuery}
          onChangeSearch={setSearchQuery}
          onFocusSearch={handleFocusSearch}
          onClearSearch={handleClearSearch}
          searchResults={searchResults}
          isSearching={isSearching}
          isDropdownOpen={isDropdownOpen}
          onSelectResult={handleSelectSearchResult}
          onCloseDropdown={() => setIsDropdownOpen(false)}
          isLocatingGps={isLocatingGps}
          onPressGps={requestCurrentLocation}
          radiusKm={radiusKm}
          onSelectRadius={(km) => {
            setRadiusKm(km);
            setSelectedLocationId(null);
          }}
          totalCount={totalCount}
          isFetchingLocations={isLoading || isFetching}
          onPressFilter={() => setFilterModalVisible(true)}
          hasActiveFilters={hasActiveFilters}
        />

        {/* Banner cảnh báo không chặn khi người dùng từ chối quyền GPS */}
        {locationPermissionDenied && (
          <View style={styles.gpsBanner}>
            <Text style={styles.gpsBannerText}>
              Bạn đã từ chối quyền vị trí. Đang hiển thị khu vực mặc định.
            </Text>
            <TouchableOpacity
              onPress={() => {
                void Linking.openSettings();
              }}
              style={styles.gpsSettingsBtn}
            >
              <Text style={styles.gpsSettingsBtnText}>Mở Cài đặt</Text>
            </TouchableOpacity>
          </View>
        )}

        {/* 2. Bản Đồ Tương Tác Leaflet */}
        <LeafletMapView
          center={center}
          radiusKm={radiusKm}
          markers={markers}
          selectedLocationId={selectedLocationId}
          onSelectMarker={(id) => {
            Keyboard.dismiss();
            setIsDropdownOpen(false);
            setSelectedLocationId(id);
          }}
          onPressMapCoordinate={(coords) => {
            Keyboard.dismiss();
            setIsDropdownOpen(false);
            void resolveCoordinateAddress(coords);
          }}
        />

        {/* 3. Thanh Địa Chỉ Tâm Hiện Tại & Nút Mở Khám Phá Nhanh */}
        {!selectedLocation && (
          <View style={styles.bottomStatusWrap} pointerEvents="box-none">
            <View style={styles.centerInfoCard}>
              <View style={styles.centerInfoLeft}>
                <Ionicons
                  name="compass"
                  size={18}
                  color={theme.colors.primary}
                />
                <View style={styles.centerTextCol}>
                  <Text style={styles.centerLabelTitle}>
                    Tâm tìm kiếm ({radiusKm} km)
                  </Text>
                  <Text style={styles.centerAddressText} numberOfLines={1}>
                    {addressLabel}
                  </Text>
                </View>
              </View>

              {locations.length > 0 ? (
                <TouchableOpacity
                  activeOpacity={0.85}
                  onPress={() => setSelectedLocationId(locations[0].id)}
                  style={styles.showFirstBtn}
                >
                  <Text style={styles.showFirstBtnText}>
                    Xem ({locations.length})
                  </Text>
                </TouchableOpacity>
              ) : !isLoading && !isFetching ? (
                <TouchableOpacity
                  activeOpacity={0.85}
                  onPress={() => setRadiusKm(50)}
                  style={styles.expandRadiusBtn}
                >
                  <Text style={styles.expandRadiusText}>Mở rộng 50km</Text>
                </TouchableOpacity>
              ) : null}
            </View>
          </View>
        )}

        {/* 4. Thẻ Preview Homestay Khi Chọn Marker */}
        {selectedLocation && (
          <MapPreviewCard
            location={selectedLocation}
            center={center}
            totalLocations={locations.length}
            onPressDetail={handleOpenDetail}
            onToggleFavorite={(id) => toggleFavorite(id)}
            onClose={() => setSelectedLocationId(null)}
            onCycle={handleCycleLocation}
          />
        )}

        {/* 5. Bộ Lọc Chung Trên Bản Đồ */}
        <LocationFilterModal
          visible={filterModalVisible}
          onClose={() => setFilterModalVisible(false)}
          onApply={handleApplyFilters}
          categories={categories}
          services={services}
          initialFilters={filterParams}
        />
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },
  mapContainer: {
    flex: 1,
    position: "relative",
  },
  gpsBanner: {
    position: "absolute",
    top: 118,
    left: theme.spacing.lg,
    right: theme.spacing.lg,
    zIndex: 18,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: theme.radius.md,
    paddingHorizontal: 12,
    paddingVertical: 10,
    gap: 10,
    ...theme.shadows.card,
  },
  gpsBannerText: {
    flex: 1,
    fontSize: 12,
    color: theme.colors.foreground,
    lineHeight: 17,
  },
  gpsSettingsBtn: {
    minHeight: 40,
    justifyContent: "center",
    backgroundColor: theme.colors.primary,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: theme.radius.full,
  },
  gpsSettingsBtnText: {
    color: "#ffffff",
    fontSize: 12,
    fontWeight: "700",
  },
  bottomStatusWrap: {
    position: "absolute",
    bottom: 14,
    left: theme.spacing.lg,
    right: theme.spacing.lg,
    zIndex: 15,
  },
  centerInfoCard: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: theme.colors.surface,
    paddingHorizontal: 14,
    paddingVertical: 11,
    borderRadius: theme.radius.lg,
    borderWidth: 1,
    borderColor: theme.colors.border,
    ...theme.shadows.modal,
  },
  centerInfoLeft: {
    flexDirection: "row",
    alignItems: "center",
    flex: 1,
    marginRight: 10,
  },
  centerTextCol: {
    marginLeft: 8,
    flex: 1,
  },
  centerLabelTitle: {
    fontSize: 11,
    fontWeight: "700",
    color: theme.colors.primary,
  },
  centerAddressText: {
    fontSize: 12,
    color: theme.colors.mutedForeground,
    marginTop: 1,
  },
  showFirstBtn: {
    minHeight: 40,
    justifyContent: "center",
    backgroundColor: theme.colors.primary,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: theme.radius.full,
  },
  showFirstBtnText: {
    color: "#ffffff",
    fontSize: 12,
    fontWeight: "700",
  },
  expandRadiusBtn: {
    minHeight: 40,
    justifyContent: "center",
    backgroundColor: theme.colors.secondary,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: theme.radius.full,
  },
  expandRadiusText: {
    color: theme.colors.primary,
    fontSize: 11,
    fontWeight: "700",
  },
});
