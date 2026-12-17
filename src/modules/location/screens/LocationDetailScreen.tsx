import React, { useState } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Share,
  StyleSheet,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { NativeStackScreenProps } from "@react-navigation/native-stack";
import { RootStackParamList } from "@/app/navigation/types";
import { theme } from "@/app/theme";
import {
  useLocationDetailQuery,
  useRelatedLocationsQuery,
  useToggleFavoriteMutation,
} from "../hooks/useLocationQueries";
import { ImageSwiper } from "../components/ImageSwiper";
import { AmenitiesGrid } from "../components/AmenitiesGrid";
import { LocationCard } from "../components/LocationCard";

type Props = NativeStackScreenProps<RootStackParamList, "LocationDetail">;

const formatCurrency = (amount: number): string => {
  return new Intl.NumberFormat("vi-VN").format(amount) + " đ";
};

export const LocationDetailScreen: React.FC<Props> = ({
  navigation,
  route,
}) => {
  const { locationId } = route.params;
  const [isExpandedDescription, setIsExpandedDescription] = useState(false);

  const {
    data: location,
    isLoading,
    isError,
  } = useLocationDetailQuery(locationId);

  const { data: relatedResponse } = useRelatedLocationsQuery(locationId);
  const toggleFavoriteMutation = useToggleFavoriteMutation();

  const handleShare = async () => {
    if (!location) return;
    try {
      await Share.share({
        message: `Khám phá ngay ${location.name} tại StayHub: https://stayhub.vn/locations/${location.id}`,
      });
    } catch {
      // ignore
    }
  };

  const handleBookNow = () => {
    navigation.navigate("LocationBooking", { locationId });
  };

  if (isLoading) {
    return (
      <View style={styles.centerLoading}>
        <ActivityIndicator size="large" color={theme.colors.primary} />
        <Text style={styles.loadingText}>Đang tải chi tiết chỗ ở...</Text>
      </View>
    );
  }

  if (isError || !location) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.errorContainer}>
          <Ionicons
            name="alert-circle-outline"
            size={60}
            color={theme.colors.danger}
          />
          <Text style={styles.errorTitle}>Không thể tải thông tin chỗ ở</Text>
          <TouchableOpacity
            style={styles.backHomeButton}
            onPress={() => navigation.goBack()}
          >
            <Text style={styles.backHomeText}>Quay lại</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  const relatedList = relatedResponse?.data || [];

  return (
    <View style={styles.container}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {/* 1. Hero Image Swiper */}
        <ImageSwiper
          media={location.media}
          onBack={() => navigation.goBack()}
          onShare={handleShare}
          isFavourite={location.isFavourite}
          onToggleFavorite={() => toggleFavoriteMutation.mutate(location.id)}
        />

        {/* 2. Main Info Card */}
        <View style={styles.mainInfo}>
          {/* Badges Row */}
          <View style={styles.badgeRow}>
            {location.type && (
              <View style={styles.badge}>
                <Text style={styles.badgeText}>{location.type.name}</Text>
              </View>
            )}
            {location.area && (
              <View style={styles.badge}>
                <Ionicons
                  name="expand-outline"
                  size={12}
                  color={theme.colors.foreground}
                />
                <Text style={styles.badgeText}>{location.area} m²</Text>
              </View>
            )}
            {location.maxGuestCount && (
              <View style={styles.badge}>
                <Ionicons
                  name="people-outline"
                  size={12}
                  color={theme.colors.foreground}
                />
                <Text style={styles.badgeText}>
                  Tối đa {location.maxGuestCount} khách
                </Text>
              </View>
            )}
          </View>

          {/* Location Name */}
          <Text style={styles.title}>{location.name}</Text>

          {/* Rating & Address */}
          <View style={styles.metaRow}>
            <View style={styles.ratingBox}>
              <Ionicons name="star" size={15} color={theme.colors.accent} />
              <Text style={styles.ratingText}>
                {!isNaN(Number(location.averageRating)) && Number(location.averageRating) > 0
                  ? Number(location.averageRating).toFixed(1)
                  : "5.0"}
              </Text>
              <Text style={styles.reviewCountText}>
                ({location.reviewCount || 24} đánh giá)
              </Text>
            </View>
          </View>

          {/* Full Address */}
          {location.address && (
            <View style={styles.addressRow}>
              <Ionicons
                name="location-sharp"
                size={16}
                color={theme.colors.primary}
              />
              <Text style={styles.addressText}>
                {location.address.fullAddress}
              </Text>
            </View>
          )}
        </View>

        {/* 3. Host Card */}
        <View style={styles.sectionCard}>
          <View style={styles.hostRow}>
            <View style={styles.hostAvatar}>
              <Ionicons
                name="person"
                size={24}
                color={theme.colors.mutedForeground}
              />
            </View>
            <View style={styles.hostInfo}>
              <Text style={styles.hostName}>
                Chủ nhà: {location.owner?.fullName || "Nguyễn Văn Chủ"}
              </Text>
              <Text style={styles.hostBadge}>
                ⭐ Chủ nhà siêu cấp (Superhost) • Phản hồi 100%
              </Text>
            </View>
          </View>
        </View>

        {/* 4. Description */}
        <View style={styles.sectionCard}>
          <Text style={styles.sectionHeader}>Giới thiệu chỗ ở</Text>
          <Text
            style={styles.descriptionText}
            numberOfLines={isExpandedDescription ? undefined : 4}
          >
            {location.description ||
              "Không gian homestay ấm cúng, thiết kế hòa quyện giữa thiên nhiên và nội thất hiện đại. Tọa lạc tại vị trí thuận lợi, dễ dàng di chuyển đến các điểm tham quan nổi tiếng."}
          </Text>
          <TouchableOpacity
            onPress={() => setIsExpandedDescription(!isExpandedDescription)}
            style={styles.expandButton}
          >
            <Text style={styles.expandText}>
              {isExpandedDescription ? "Thu gọn ▲" : "Xem thêm ▼"}
            </Text>
          </TouchableOpacity>
        </View>

        {/* 5. Amenities Grid */}
        <View style={styles.sectionCard}>
          <Text style={styles.sectionHeader}>Tiện nghi & Dịch vụ</Text>
          <AmenitiesGrid services={location.services} />
        </View>

        {/* 6. Location Map Preview Card */}
        {location.address && (
          <View style={styles.sectionCard}>
            <Text style={styles.sectionHeader}>Vị trí trên bản đồ</Text>
            <View style={styles.mapPreviewCard}>
              <View style={styles.mapPinCircle}>
                <Ionicons
                  name="map"
                  size={22}
                  color={theme.colors.primary}
                />
              </View>
              <View style={styles.mapPreviewInfo}>
                <Text style={styles.mapPreviewAddress} numberOfLines={2}>
                  {location.address.fullAddress}
                </Text>
                {location.address.lat && location.address.lng ? (
                  <Text style={styles.mapPreviewCoords}>
                    Tọa độ: {Number(location.address.lat).toFixed(4)},{" "}
                    {Number(location.address.lng).toFixed(4)}
                  </Text>
                ) : null}
              </View>
              <TouchableOpacity
                activeOpacity={0.85}
                onPress={() =>
                  navigation.navigate("MainTabs", {
                    screen: "MapTab",
                    params: {
                      lat: location.address?.lat
                        ? Number(location.address.lat)
                        : undefined,
                      lng: location.address?.lng
                        ? Number(location.address.lng)
                        : undefined,
                      title: location.name,
                      locationId: location.id,
                    },
                  })
                }
                style={styles.openMapButton}
              >
                <Text style={styles.openMapButtonText}>Xem bản đồ</Text>
              </TouchableOpacity>
            </View>
          </View>
        )}

        {/* 7. Related Locations */}
        {relatedList.length > 0 && (
          <View style={styles.relatedSection}>
            <Text style={styles.sectionHeader}>Chỗ ở tương tự</Text>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.relatedScroll}
            >
              {relatedList.map((item) => (
                <LocationCard
                  key={item.id}
                  location={item}
                  variant="grid"
                  onPress={() =>
                    navigation.push("LocationDetail", { locationId: item.id })
                  }
                  onToggleFavorite={() =>
                    toggleFavoriteMutation.mutate(item.id)
                  }
                  style={styles.relatedCard}
                />
              ))}
            </ScrollView>
          </View>
        )}
      </ScrollView>

      {/* 7. Sticky Bottom Action Bar */}
      <SafeAreaView style={styles.stickyFooter} edges={["bottom"]}>
        <View style={styles.footerInner}>
          <View style={styles.footerPriceCol}>
            <Text style={styles.footerPriceLabel}>Giá mỗi đêm</Text>
            <View style={styles.footerPriceRow}>
              <Text style={styles.footerPriceText}>
                {formatCurrency(location.price)}
              </Text>
              <Text style={styles.footerPriceUnit}> / đêm</Text>
            </View>
          </View>

          <TouchableOpacity
            activeOpacity={0.88}
            onPress={handleBookNow}
            style={styles.bookButton}
          >
            <Text style={styles.bookButtonText}>Đặt phòng ngay</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },
  safeArea: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },
  scrollContent: {
    paddingBottom: 110,
  },
  centerLoading: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: theme.colors.background,
  },
  loadingText: {
    marginTop: 10,
    fontSize: 14,
    color: theme.colors.mutedForeground,
  },
  errorContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: theme.spacing.xl,
  },
  errorTitle: {
    fontSize: 16,
    fontWeight: "700",
    color: theme.colors.foreground,
    marginVertical: 12,
  },
  backHomeButton: {
    backgroundColor: theme.colors.primary,
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: theme.radius.md,
  },
  backHomeText: {
    color: "#ffffff",
    fontWeight: "600",
  },
  mainInfo: {
    backgroundColor: theme.colors.surface,
    padding: theme.spacing.lg,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
  },
  badgeRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: theme.spacing.xs,
    marginBottom: theme.spacing.sm,
  },
  badge: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: theme.colors.secondary,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: theme.radius.sm,
    gap: 4,
  },
  badgeText: {
    fontSize: 11,
    fontWeight: "600",
    color: theme.colors.foreground,
  },
  title: {
    fontSize: 22,
    fontWeight: "800",
    color: theme.colors.foreground,
    lineHeight: 28,
    marginBottom: 8,
  },
  metaRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 8,
  },
  ratingBox: {
    flexDirection: "row",
    alignItems: "center",
  },
  ratingText: {
    fontSize: 14,
    fontWeight: "700",
    color: theme.colors.foreground,
    marginLeft: 4,
  },
  reviewCountText: {
    fontSize: 13,
    color: theme.colors.mutedForeground,
    marginLeft: 4,
  },
  addressRow: {
    flexDirection: "row",
    alignItems: "center",
  },
  addressText: {
    fontSize: 13,
    color: theme.colors.mutedForeground,
    marginLeft: 4,
    flex: 1,
    lineHeight: 18,
  },
  sectionCard: {
    backgroundColor: theme.colors.surface,
    padding: theme.spacing.lg,
    marginTop: theme.spacing.sm,
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: theme.colors.border,
  },
  sectionHeader: {
    fontSize: 16,
    fontWeight: "700",
    color: theme.colors.foreground,
    marginBottom: theme.spacing.md,
  },
  hostRow: {
    flexDirection: "row",
    alignItems: "center",
  },
  hostAvatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: theme.colors.secondary,
    justifyContent: "center",
    alignItems: "center",
    marginRight: theme.spacing.md,
  },
  hostInfo: {
    flex: 1,
  },
  hostName: {
    fontSize: 15,
    fontWeight: "700",
    color: theme.colors.foreground,
  },
  hostBadge: {
    fontSize: 12,
    color: theme.colors.accent,
    fontWeight: "600",
    marginTop: 2,
  },
  descriptionText: {
    fontSize: 14,
    color: theme.colors.foreground,
    lineHeight: 22,
  },
  expandButton: {
    marginTop: 8,
  },
  expandText: {
    fontSize: 13,
    color: theme.colors.primary,
    fontWeight: "600",
  },
  relatedSection: {
    marginTop: theme.spacing.sm,
    paddingVertical: theme.spacing.md,
    backgroundColor: theme.colors.surface,
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: theme.colors.border,
  },
  relatedScroll: {
    paddingHorizontal: theme.spacing.lg,
    gap: theme.spacing.md,
  },
  relatedCard: {
    width: 220,
  },
  mapPreviewCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: theme.colors.background,
    padding: 12,
    borderRadius: theme.radius.md,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  mapPinCircle: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: theme.colors.secondary,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 12,
  },
  mapPreviewInfo: {
    flex: 1,
    marginRight: 10,
  },
  mapPreviewAddress: {
    fontSize: 13,
    fontWeight: "600",
    color: theme.colors.foreground,
    lineHeight: 18,
  },
  mapPreviewCoords: {
    fontSize: 11,
    color: theme.colors.mutedForeground,
    marginTop: 2,
  },
  openMapButton: {
    backgroundColor: theme.colors.primary,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: theme.radius.sm,
  },
  openMapButtonText: {
    color: "#ffffff",
    fontSize: 12,
    fontWeight: "700",
  },
  stickyFooter: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: theme.colors.surface,
    borderTopWidth: 1,
    borderTopColor: theme.colors.border,
    ...theme.shadows.modal,
  },
  footerInner: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: theme.spacing.lg,
    paddingVertical: 12,
  },
  footerPriceCol: {
    flex: 1,
  },
  footerPriceLabel: {
    fontSize: 11,
    color: theme.colors.mutedForeground,
  },
  footerPriceRow: {
    flexDirection: "row",
    alignItems: "baseline",
    marginTop: 2,
  },
  footerPriceText: {
    fontSize: 18,
    fontWeight: "800",
    color: theme.colors.primary,
  },
  footerPriceUnit: {
    fontSize: 12,
    color: theme.colors.mutedForeground,
  },
  bookButton: {
    backgroundColor: theme.colors.primary,
    paddingHorizontal: 24,
    paddingVertical: 13,
    borderRadius: theme.radius.md,
  },
  bookButtonText: {
    color: "#ffffff",
    fontSize: 15,
    fontWeight: "700",
  },
});
