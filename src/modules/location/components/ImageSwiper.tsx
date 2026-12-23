import React, { useState } from "react";
import {
  View,
  Image,
  Text,
  TouchableOpacity,
  ScrollView,
  Modal,
  Dimensions,
  StyleSheet,
  NativeSyntheticEvent,
  NativeScrollEvent,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { WebView } from "react-native-webview";
import { theme } from "@/app/theme";
import { resolveMediaUrl } from "@/shared/utils/media";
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

const escapeHtmlAttribute = (value: string): string =>
  value
    .replace(/&/g, "&amp;")
    .replace(/"/g, "&quot;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");

const buildVideoHtml = (videoUrl: string): string => {
  const safeUrl = escapeHtmlAttribute(videoUrl);
  return `<!DOCTYPE html>
<html>
  <head>
    <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0" />
    <style>
      html, body { margin: 0; padding: 0; width: 100%; height: 100%; background: #000; display: flex; align-items: center; justify-content: center; }
      video { width: 100%; height: 100%; max-height: 100%; object-fit: contain; background: #000; }
    </style>
  </head>
  <body>
    <video controls playsinline autoplay src="${safeUrl}"></video>
  </body>
</html>`;
};

export const ImageSwiper: React.FC<ImageSwiperProps> = ({
  media = [],
  onBack,
  onShare,
  isFavourite = false,
  onToggleFavorite,
}) => {
  const [activeIndex, setActiveIndex] = useState(0);
  const [activeVideoUrl, setActiveVideoUrl] = useState<string | null>(null);

  const slides =
    media.length > 0
      ? media.map((m, idx) => ({
          key: `${m.id ?? idx}-${m.url}`,
          isVideo: m.type?.trim().toUpperCase() === "VIDEO",
          url: resolveMediaUrl(m.url) || DEFAULT_IMAGE,
        }))
      : [{ key: "default", isVideo: false, url: DEFAULT_IMAGE }];

  const handleScroll = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    const contentOffsetX = event.nativeEvent.contentOffset.x;
    const currentIndex = Math.round(contentOffsetX / SCREEN_WIDTH);
    if (currentIndex >= 0 && currentIndex < slides.length) {
      setActiveIndex(currentIndex);
    }
  };

  return (
    <View style={styles.container}>
      <ScrollView
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        onScroll={handleScroll}
        scrollEventThrottle={16}
        style={styles.scrollView}
      >
        {slides.map((slide, index) =>
          slide.isVideo ? (
            <TouchableOpacity
              key={slide.key}
              testID={`video-slide-trigger-${index}`}
              activeOpacity={0.9}
              onPress={() => setActiveVideoUrl(slide.url)}
              style={styles.videoSlide}
            >
              <View style={styles.videoOverlay}>
                <Ionicons name="play-circle" size={56} color="#ffffff" />
                <Text style={styles.videoBadgeText}>Video</Text>
              </View>
            </TouchableOpacity>
          ) : (
            <Image
              key={slide.key}
              source={{ uri: slide.url }}
              style={styles.image}
              resizeMode="cover"
            />
          )
        )}
      </ScrollView>

      {/* Floating Header Actions */}
      <View style={styles.floatingHeader}>
        <TouchableOpacity
          accessibilityRole="button"
          accessibilityLabel="Quay lại"
          hitSlop={4}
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

        <View style={styles.rightActions}>
          {onShare && (
            <TouchableOpacity
              accessibilityRole="button"
              accessibilityLabel="Chia sẻ"
              hitSlop={4}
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
            accessibilityRole="button"
            accessibilityLabel={isFavourite ? "Bỏ khỏi yêu thích" : "Thêm vào yêu thích"}
            hitSlop={4}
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
      {slides.length > 1 && (
        <View style={styles.pageBadge}>
          <Text style={styles.pageBadgeText}>
            {activeIndex + 1}/{slides.length}
          </Text>
        </View>
      )}

      {/* Inline Video Player Modal (Q-01=A) */}
      <Modal
        visible={Boolean(activeVideoUrl)}
        animationType="fade"
        transparent={false}
        onRequestClose={() => setActiveVideoUrl(null)}
      >
        <View testID="inline-video-modal" style={styles.videoModalContainer}>
          <View style={styles.videoModalHeader}>
            <Text style={styles.videoModalTitle}>Video giới thiệu</Text>
            <TouchableOpacity
              accessibilityRole="button"
              accessibilityLabel="Đóng video"
              hitSlop={8}
              testID="close-video-modal-btn"
              onPress={() => setActiveVideoUrl(null)}
              style={styles.videoModalCloseBtn}
            >
              <Ionicons name="close" size={24} color="#ffffff" />
            </TouchableOpacity>
          </View>
          {activeVideoUrl ? (
            <WebView
              originWhitelist={["*"]}
              allowsInlineMediaPlayback
              mediaPlaybackRequiresUserAction={false}
              source={{ html: buildVideoHtml(activeVideoUrl) }}
              style={styles.videoWebView}
            />
          ) : null}
        </View>
      </Modal>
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
  videoSlide: {
    width: SCREEN_WIDTH,
    height: SWIPER_HEIGHT,
    backgroundColor: theme.colors.primary,
    justifyContent: "center",
    alignItems: "center",
  },
  videoOverlay: {
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  videoBadgeText: {
    color: "#ffffff",
    fontSize: 13,
    fontWeight: "700",
    backgroundColor: "rgba(15, 25, 35, 0.72)",
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: theme.radius.full,
  },
  floatingHeader: {
    position: "absolute",
    top: theme.spacing.md,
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
  videoModalContainer: {
    flex: 1,
    backgroundColor: "#000000",
  },
  videoModalHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingTop: 48,
    paddingBottom: 14,
    paddingHorizontal: theme.spacing.lg,
  },
  videoModalTitle: {
    color: "#ffffff",
    fontSize: 16,
    fontWeight: "700",
  },
  videoModalCloseBtn: {
    padding: 6,
  },
  videoWebView: {
    flex: 1,
    backgroundColor: "#000000",
  },
});
