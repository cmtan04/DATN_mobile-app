import React from "react";
import {
  View,
  Text,
  Image,
  TouchableOpacity,
  StyleSheet,
  ViewStyle,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { theme } from "@/app/theme";
import { listPriceUnit } from "@/shared/utils/rentalPrice";
import { resolveMediaUrl } from "@/shared/utils/media";
import { LocationItem } from "../types";

interface LocationCardProps {
  location: LocationItem;
  onPress: () => void;
  onToggleFavorite?: () => void;
  variant?: "grid" | "list";
  style?: ViewStyle;
}

const formatCurrency = (amount?: number | string): string => {
  const numericAmount = Number(amount) || 0;
  return new Intl.NumberFormat("vi-VN").format(numericAmount) + " đ";
};

export const LocationCard: React.FC<LocationCardProps> = ({
  location,
  onPress,
  onToggleFavorite,
  variant = "grid",
  style,
}) => {
  const isGrid = variant === "grid";
  const defaultImage =
    "https://images.unsplash.com/photo-1587061949409-02df41d5e562?auto=format&fit=crop&w=800&q=80";
  const imageUrl =
    resolveMediaUrl(location.thumbnailMedia?.url) || defaultImage;

  const ratingVal = Number(location?.averageRating);
  const ratingText =
    !isNaN(ratingVal) && ratingVal > 0
      ? ratingVal.toFixed(1)
      : "Chưa có đánh giá";
  const isUnavailable =
    location.isActive === false || location.isLocked === true;

  return (
    <TouchableOpacity
      activeOpacity={0.88}
      onPress={onPress}
      style={[
        styles.cardContainer,
        isGrid ? styles.gridContainer : styles.listContainer,
        style,
      ]}
    >
      {/* Cover Image Container */}
      <View style={[styles.imageWrapper, isGrid ? styles.gridImage : styles.listImage]}>
        <Image
          testID="location-card-image"
          source={{ uri: imageUrl }}
          style={styles.image}
          resizeMode="cover"
        />

        {/* Badge Loại Hình */}
        {location.type?.name ? (
          <View style={styles.typeBadge}>
            <Text style={styles.typeBadgeText}>
              {String(location.type.name).toUpperCase()}
            </Text>
          </View>
        ) : null}

        {/* Badge Trạng Thái Ngừng Hoạt Động / Khóa */}
        {isUnavailable ? (
          <View style={styles.unavailableBadge}>
            <Text style={styles.unavailableBadgeText}>
              Hiện không khả dụng
            </Text>
          </View>
        ) : null}

        {/* Favorite Heart Button */}
        <TouchableOpacity
          accessibilityRole="button"
          accessibilityLabel={
            location.isFavourite ? "Bỏ khỏi yêu thích" : "Thêm vào yêu thích"
          }
          hitSlop={6}
          testID="location-card-heart-btn"
          activeOpacity={0.8}
          onPress={() => {
            onToggleFavorite?.();
          }}
          style={styles.heartButton}
        >
          <Ionicons
            name={location.isFavourite ? "heart" : "heart-outline"}
            size={18}
            color={location.isFavourite ? theme.colors.danger : theme.colors.foreground}
          />
        </TouchableOpacity>
      </View>

      {/* Content Section */}
      <View style={styles.content}>
        {/* Rating and Reviews */}
        <View style={styles.ratingRow}>
          <Ionicons name="star" size={14} color={theme.colors.accent} />
          <Text style={styles.ratingScore}>{ratingText}</Text>
          {location.reviewCount ? (
            <Text style={styles.reviewCount}>({location.reviewCount})</Text>
          ) : null}
        </View>

        {/* Location Name */}
        <Text style={styles.name} numberOfLines={isGrid ? 1 : 2}>
          {location.name}
        </Text>

        {/* Short Address */}
        {location.address && (
          <View style={styles.addressRow}>
            <Ionicons
              name="location-outline"
              size={12}
              color={theme.colors.mutedForeground}
            />
            <Text style={styles.addressText} numberOfLines={1}>
              {location.address.district || location.address.province
                ? `${location.address.district || ""}${
                    location.address.district && location.address.province ? ", " : ""
                  }${location.address.province || ""}`
                : location.address.fullAddress}
            </Text>
          </View>
        )}

        {/* Price Row */}
        <View style={styles.priceRow}>
          <Text style={styles.priceText}>{formatCurrency(location.price)}</Text>
          <Text style={styles.priceUnit}>
            {" "}
            / {listPriceUnit(location.priceUnit)}
          </Text>
        </View>
      </View>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  cardContainer: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radius.lg,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: theme.colors.border,
    ...theme.shadows.card,
  },
  // No flex here: it would override the width given by the parent grid
  gridContainer: {
    marginBottom: theme.spacing.md,
  },
  listContainer: {
    width: "100%",
    marginBottom: theme.spacing.lg,
  },
  imageWrapper: {
    position: "relative",
    width: "100%",
    backgroundColor: theme.colors.muted,
  },
  gridImage: {
    height: 140,
  },
  listImage: {
    height: 200,
  },
  image: {
    width: "100%",
    height: "100%",
  },
  typeBadge: {
    position: "absolute",
    top: theme.spacing.sm,
    left: theme.spacing.sm,
    backgroundColor: "rgba(11, 61, 107, 0.85)",
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: theme.radius.sm,
  },
  typeBadgeText: {
    color: "#ffffff",
    fontSize: 10,
    fontWeight: "700",
    letterSpacing: 0.5,
  },
  unavailableBadge: {
    position: "absolute",
    bottom: theme.spacing.sm,
    left: theme.spacing.sm,
    backgroundColor: "rgba(185, 28, 28, 0.9)",
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: theme.radius.sm,
  },
  unavailableBadgeText: {
    color: "#ffffff",
    fontSize: 11,
    fontWeight: "700",
  },
  heartButton: {
    position: "absolute",
    top: theme.spacing.sm,
    right: theme.spacing.sm,
    backgroundColor: "rgba(255, 255, 255, 0.9)",
    width: 32,
    height: 32,
    borderRadius: 16,
    justifyContent: "center",
    alignItems: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 4,
    elevation: 3,
  },
  content: {
    padding: theme.spacing.md,
  },
  ratingRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 4,
  },
  ratingScore: {
    marginLeft: 4,
    fontSize: 12,
    fontWeight: "700",
    color: theme.colors.foreground,
  },
  reviewCount: {
    marginLeft: 2,
    fontSize: 11,
    color: theme.colors.mutedForeground,
  },
  name: {
    fontSize: 15,
    fontWeight: "700",
    color: theme.colors.foreground,
    marginBottom: 4,
    lineHeight: 20,
  },
  addressRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 6,
  },
  addressText: {
    marginLeft: 3,
    fontSize: 12,
    color: theme.colors.mutedForeground,
    flex: 1,
  },
  priceRow: {
    flexDirection: "row",
    alignItems: "baseline",
    marginTop: 2,
  },
  priceText: {
    fontSize: 15,
    fontWeight: "800",
    color: theme.colors.primary,
  },
  priceUnit: {
    fontSize: 12,
    color: theme.colors.mutedForeground,
  },
});
