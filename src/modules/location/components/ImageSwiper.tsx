import React, { useState } from "react";
import {
  View,
  Image,
  Text,
  TouchableOpacity,
  ScrollView,
  Dimensions,
  StyleSheet,
  NativeSyntheticEvent,
  NativeScrollEvent,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { theme } from "@/app/theme";
import { LocationMedia } from "../types";

const { width: SCREEN_WIDTH } = Dimensions.get("window");
const SWIPER_HEIGHT = 280;

interface ImageSwiperProps {
  media?: LocationMedia[];
  onBack: () => void;
  onShare?: () => void;
  isFavourite?: boolean;
  onToggleFavorite?: () => void;
}

const DEFAULT_IMAGE =
  "https://images.unsplash.com/photo-1587061949409-02df41d5e562?auto=format&fit=crop&w=1200&q=80";

export const ImageSwiper: React.FC<ImageSwiperProps> = ({
  media = [],
  onBack,
  onShare,
  isFavourite = false,
  onToggleFavorite,
}) => {
  const [activeIndex, setActiveIndex] = useState(0);

  const images = media.length > 0 ? media.map((m) => m.url) : [DEFAULT_IMAGE];

  const handleScroll = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    const contentOffsetX = event.nativeEvent.contentOffset.x;
    const currentIndex = Math.round(contentOffsetX / SCREEN_WIDTH);
    if (currentIndex >= 0 && currentIndex < images.length) {
      setActiveIndex(currentIndex);
    }
  };

  return (
    <View style={styles.container}>
      {/* Horizontal Image Scroll */}
      <ScrollView
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        onScroll={handleScroll}
        scrollEventThrottle={16}
        style={styles.scrollView}
      >
        {images.map((imgUrl, index) => (
          <Image
            key={`${imgUrl}-${index}`}
            source={{ uri: imgUrl }}
            style={styles.image}
            resizeMode="cover"
          />
        ))}
      </ScrollView>

      {/* Floating Header Actions */}
      <View style={styles.floatingHeader}>
        {/* Back Button */}
        <TouchableOpacity
          activeOpacity={0.8}
          onPress={onBack}
          style={styles.iconButton}
        >
          <Ionicons
            name="arrow-back"
            size={20}
            color={theme.colors.foreground}
          />
        </TouchableOpacity>

        {/* Right Actions */}
        <View style={styles.rightActions}>
          {onShare && (
            <TouchableOpacity
              activeOpacity={0.8}
              onPress={onShare}
              style={[styles.iconButton, styles.marginRight]}
            >
              <Ionicons
                name="share-social-outline"
                size={18}
                color={theme.colors.foreground}
              />
            </TouchableOpacity>
          )}

          <TouchableOpacity
            activeOpacity={0.8}
            onPress={onToggleFavorite}
            style={styles.iconButton}
          >
            <Ionicons
              name={isFavourite ? "heart" : "heart-outline"}
              size={20}
              color={isFavourite ? theme.colors.danger : theme.colors.foreground}
            />
          </TouchableOpacity>
        </View>
      </View>

      {/* Page Indicator Badge */}
      {images.length > 1 && (
        <View style={styles.pageBadge}>
          <Text style={styles.pageBadgeText}>
            {activeIndex + 1}/{images.length}
          </Text>
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    width: SCREEN_WIDTH,
    height: SWIPER_HEIGHT,
    position: "relative",
    backgroundColor: theme.colors.muted,
  },
  scrollView: {
    width: SCREEN_WIDTH,
    height: SWIPER_HEIGHT,
  },
  image: {
    width: SCREEN_WIDTH,
    height: SWIPER_HEIGHT,
  },
  floatingHeader: {
    position: "absolute",
    top: 48,
    left: theme.spacing.lg,
    right: theme.spacing.lg,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    zIndex: 10,
  },
  rightActions: {
    flexDirection: "row",
    alignItems: "center",
  },
  marginRight: {
    marginRight: theme.spacing.sm,
  },
  iconButton: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: "rgba(255, 255, 255, 0.88)",
    justifyContent: "center",
    alignItems: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 6,
    elevation: 4,
  },
  pageBadge: {
    position: "absolute",
    bottom: theme.spacing.md,
    right: theme.spacing.md,
    backgroundColor: "rgba(15, 25, 35, 0.7)",
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: theme.radius.full,
  },
  pageBadgeText: {
    color: "#ffffff",
    fontSize: 12,
    fontWeight: "700",
  },
});
