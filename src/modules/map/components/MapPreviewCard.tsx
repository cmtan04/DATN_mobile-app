import React from "react";
import {
  View,
  Text,
  Image,
  TouchableOpacity,
  StyleSheet,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { theme } from "@/app/theme";
import { listPriceUnit } from "@/shared/utils/rentalPrice";
import { LocationListItem } from "@/shared/types/location";
import { resolveMediaUrl } from "@/shared/utils/media";
import { MapCoordinates } from "../types";
import {
  calculateDistanceKm,
  formatDistance,
  parseCoordinate,
} from "../utils/mapUtils";

export interface MapPreviewCardProps {
  location: LocationListItem;
  center: MapCoordinates;
  totalLocations: number;
  onPressDetail: (locationId: number) => void;
  onToggleFavorite: (locationId: number) => void;
  onClose: () => void;
  onCycle: (direction: "prev" | "next") => void;
}

const FALLBACK_IMAGE =
  "https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=800&q=80";

const formatCurrency = (amount: number): string => {
  return new Intl.NumberFormat("vi-VN").format(amount) + " đ";
};

export const MapPreviewCard: React.FC<MapPreviewCardProps> = ({
  location,
  center,
  totalLocations,
  onPressDetail,
  onToggleFavorite,
  onClose,
  onCycle,
}) => {
  const imageUrl =
    resolveMediaUrl(location.thumbnailMedia?.url) || FALLBACK_IMAGE;
  const ratingVal = Number(location?.averageRating);
  const ratingText =
    !Number.isNaN(ratingVal) && ratingVal > 0
      ? ratingVal.toFixed(1)
      : "Chưa có đánh giá";
  const locLat = parseCoordinate(location.address?.lat);
  const locLng = parseCoordinate(location.address?.lng);

  const distanceText =
    locLat !== undefined && locLng !== undefined
      ? formatDistance(
          calculateDistanceKm(center.lat, center.lng, locLat, locLng)
        )
      : null;

  return (
    <View style={styles.container}>
      <TouchableOpacity
        activeOpacity={0.92}
        onPress={() => onPressDetail(location.id)}
        style={styles.card}
      >
        {/* 1. Ảnh Thumbnail */}
        <View style={styles.imageWrapper}>
          <Image
            source={{ uri: imageUrl }}
            style={styles.image}
            resizeMode="cover"
          />

          <TouchableOpacity
            accessibilityRole="button"
            accessibilityLabel={
              location.isFavourite ? "Bỏ khỏi yêu thích" : "Thêm vào yêu thích"
            }
            hitSlop={8}
            activeOpacity={0.8}
            onPress={() => onToggleFavorite(location.id)}
            style={styles.heartButton}
          >
            <Ionicons
              name={location.isFavourite ? "heart" : "heart-outline"}
              size={16}
              color={
                location.isFavourite
                  ? theme.colors.danger
                  : theme.colors.foreground
              }
            />
          </TouchableOpacity>

          {distanceText && (
            <View style={styles.distanceBadge}>
              <Ionicons name="navigate" size={10} color="#ffffff" />
              <Text style={styles.distanceText}>Cách tâm {distanceText}</Text>
            </View>
          )}
        </View>

        {/* 2. Thông Tin Chi Tiết */}
        <View style={styles.contentCol}>
          <View style={styles.topRow}>
            <View style={styles.ratingRow}>
              <Ionicons name="star" size={13} color={theme.colors.accent} />
              <Text style={styles.ratingScore}>{ratingText}</Text>
              {location.type?.name ? (
                <Text style={styles.typeLabel}>• {location.type.name}</Text>
              ) : null}
            </View>

            <TouchableOpacity
              accessibilityRole="button"
              accessibilityLabel="Đóng"
              onPress={onClose}
              hitSlop={11}
              style={styles.closeBtn}
            >
              <Ionicons
                name="close"
                size={18}
                color={theme.colors.mutedForeground}
              />
            </TouchableOpacity>
          </View>

          <Text style={styles.title} numberOfLines={1}>
            {location.name}
          </Text>

          <Text style={styles.address} numberOfLines={1}>
            {location.address?.fullAddress ||
              location.address?.district ||
              "Việt Nam"}
          </Text>

          <View style={styles.bottomRow}>
            <View style={styles.priceWrap}>
              <Text style={styles.priceValue}>
                {formatCurrency(location.price)}
              </Text>
              <Text style={styles.priceUnit}>
                /{listPriceUnit(location.priceUnit)}
              </Text>
            </View>

            <View style={styles.actionsRight}>
              {totalLocations > 1 && (
                <View style={styles.cycleGroup}>
                  <TouchableOpacity
                    accessibilityRole="button"
                    accessibilityLabel="Chỗ ở trước"
                    hitSlop={{ top: 9, bottom: 9, left: 9, right: 2 }}
                    onPress={() => onCycle("prev")}
                    style={styles.cycleBtn}
                  >
                    <Ionicons
                      name="chevron-back"
                      size={15}
                      color={theme.colors.foreground}
                    />
                  </TouchableOpacity>
                  <TouchableOpacity
                    accessibilityRole="button"
                    accessibilityLabel="Chỗ ở sau"
                    hitSlop={{ top: 9, bottom: 9, left: 2, right: 6 }}
                    onPress={() => onCycle("next")}
                    style={styles.cycleBtn}
                  >
                    <Ionicons
                      name="chevron-forward"
                      size={15}
                      color={theme.colors.foreground}
                    />
                  </TouchableOpacity>
                </View>
              )}

              <View style={styles.detailCta}>
                <Text style={styles.detailCtaText}>Chi tiết</Text>
                <Ionicons name="arrow-forward" size={12} color="#ffffff" />
              </View>
            </View>
          </View>
        </View>
      </TouchableOpacity>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    position: "absolute",
    bottom: 14,
    left: theme.spacing.lg,
    right: theme.spacing.lg,
    zIndex: 25,
  },
  card: {
    flexDirection: "row",
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radius.lg,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: theme.colors.border,
    ...theme.shadows.modal,
  },
  imageWrapper: {
    width: 118,
    height: 124,
    backgroundColor: theme.colors.muted,
    position: "relative",
  },
  image: {
    width: "100%",
    height: "100%",
  },
  heartButton: {
    position: "absolute",
    top: 8,
    left: 8,
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: "rgba(255, 255, 255, 0.9)",
    alignItems: "center",
    justifyContent: "center",
  },
  distanceBadge: {
    position: "absolute",
    bottom: 6,
    left: 6,
    right: 6,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(15, 25, 35, 0.78)",
    paddingVertical: 3,
    paddingHorizontal: 6,
    borderRadius: theme.radius.sm,
    gap: 3,
  },
  distanceText: {
    color: "#ffffff",
    fontSize: 10,
    fontWeight: "600",
  },
  contentCol: {
    flex: 1,
    padding: 12,
    justifyContent: "space-between",
  },
  topRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  ratingRow: {
    flexDirection: "row",
    alignItems: "center",
  },
  ratingScore: {
    fontSize: 12,
    fontWeight: "700",
    color: theme.colors.foreground,
    marginLeft: 3,
  },
  typeLabel: {
    fontSize: 11,
    color: theme.colors.mutedForeground,
    marginLeft: 4,
    fontWeight: "600",
  },
  closeBtn: {
    padding: 2,
  },
  title: {
    fontSize: 15,
    fontWeight: "700",
    color: theme.colors.foreground,
    marginTop: 2,
  },
  address: {
    fontSize: 12,
    color: theme.colors.mutedForeground,
    marginTop: 2,
  },
  bottomRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: 6,
  },
  priceWrap: {
    flexDirection: "row",
    alignItems: "baseline",
  },
  priceValue: {
    fontSize: 15,
    fontWeight: "800",
    color: theme.colors.primary,
  },
  priceUnit: {
    fontSize: 11,
    color: theme.colors.mutedForeground,
    marginLeft: 2,
  },
  actionsRight: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  cycleGroup: {
    flexDirection: "row",
    gap: 4,
  },
  cycleBtn: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: theme.colors.secondary,
    alignItems: "center",
    justifyContent: "center",
  },
  detailCta: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: theme.colors.primary,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: theme.radius.sm,
    gap: 3,
  },
  detailCtaText: {
    color: "#ffffff",
    fontSize: 11,
    fontWeight: "700",
  },
});
