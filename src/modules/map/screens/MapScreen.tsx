import React from "react";
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Keyboard,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useNavigation, useRoute, RouteProp } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { MainTabParamList, RootStackParamList } from "@/app/navigation/types";
import { theme } from "@/app/theme";
import { useToggleFavoriteMutation } from "@/modules/location/hooks/useLocationQueries";
import { useLocationMap } from "../hooks/useLocationMap";
import { LeafletMapView } from "../components/LeafletMapView";
import { MapSearchHeader } from "../components/MapSearchHeader";
import { MapPreviewCard } from "../components/MapPreviewCard";

export const MapScreen: React.FC = () => {
  const navigation =
    useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const route = useRoute<RouteProp<MainTabParamList, "MapTab">>();

  const {
    center,
    addressLabel,
    radiusKm,
    setRadiusKm,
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

  const toggleFavoriteMutation = useToggleFavoriteMutation();

  const handleOpenDetail = (locationId: number) => {
    navigation.navigate("LocationDetail", { locationId });
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={["top"]}>
      <View style={styles.mapContainer}>
        {/* 1. Thanh Tìm Kiếm Địa Chỉ & Chọn Bán Kính Nổi */}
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
        />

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

        {/* 3. Thanh Địa Chỉ Tâm Hiện Tại & Nút Mở Khám Phá Nhanh (Khi chưa chọn Marker) */}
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
            onToggleFavorite={(id) => toggleFavoriteMutation.mutate(id)}
            onClose={() => setSelectedLocationId(null)}
            onCycle={handleCycleLocation}
          />
        )}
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
