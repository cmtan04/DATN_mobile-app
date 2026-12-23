import React, { useRef, useState } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  Image,
  Share,
  StyleSheet,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { NativeStackScreenProps } from "@react-navigation/native-stack";
import { AxiosError } from "axios";
import { RootStackParamList } from "@/app/navigation/types";
import { theme } from "@/app/theme";
import { useAuthStore } from "@/shared/stores/authStore";
import { resolveMediaUrl } from "@/shared/utils/media";
import { extractApiErrorMessage } from "@/shared/utils/apiError";
import { nightlyPriceOf } from "@/shared/utils/rentalPrice";
import { useFavoriteAction } from "@/shared/hooks/useFavoriteAction";
import {
  useLocationDetailQuery,
  useRelatedLocationsQuery,
} from "../hooks/useLocationQueries";
import { ImageSwiper } from "../components/ImageSwiper";
import { AmenitiesGrid } from "../components/AmenitiesGrid";
import {
  AvailabilityCheckerCard,
  BookingPrefillParams,
} from "../components/AvailabilityCheckerCard";
import { LocationCard } from "../components/LocationCard";
import { LocationQuestionsSection } from "../components/LocationQuestionsSection";
import { LocationReviewsSection } from "../components/LocationReviewsSection";

type Props = NativeStackScreenProps<RootStackParamList, "LocationDetail">;

const formatCurrency = (amount: number): string => {
  return new Intl.NumberFormat("vi-VN").format(amount) + " đ";
};

export const LocationDetailScreen: React.FC<Props> = ({
  navigation,
  route,
}) => {
  const { locationId } = route.params;
  const { user, isAuthenticated } = useAuthStore();
  const [isExpandedDescription, setIsExpandedDescription] = useState(false);
  const scrollRef = useRef<ScrollView>(null);
  const checkerY = useRef(0);

  const {
    data: location,
    isLoading,
    isError,
    error,
    refetch,
  } = useLocationDetailQuery(locationId);

  const { data: relatedResponse } = useRelatedLocationsQuery(locationId);
  const { toggleFavorite } = useFavoriteAction();

  const handleShare = async () => {
    if (!location) return;
    try {
      const result = await Share.share({
        message: `Khám phá ngay ${location.name} tại StayHub: https://stayhub.vn/locations/${location.id}`,
      });
      if (result.action === Share.sharedAction) {
        Alert.alert("Đã chia sẻ", "Cảm ơn bạn đã chia sẻ địa điểm này!");
      }
    } catch {
      // ignore cancelled share
    }
  };

  const isOwner = Boolean(
    user?.id &&
      location?.owner?.id &&
      Number(user.id) === Number(location.owner.id)
  );

  const handleBookNow = (prefill?: BookingPrefillParams) => {
    if (isOwner) return;
    if (!isAuthenticated) {
      Alert.alert(
        "Yêu cầu đăng nhập",
        "Vui lòng đăng nhập để tiến hành đặt phòng.",
        [
          { text: "Hủy", style: "cancel" },
          {
            text: "Đăng nhập",
            onPress: () => navigation.navigate("Auth", { screen: "SignIn" }),
          },
        ]
      );
      return;
    }
    navigation.navigate("LocationBooking", {
      locationId,
      ...prefill,
    });
  };

  if (isLoading) {
    return (
      <View style={styles.centerLoading}>
        <ActivityIndicator size="large" color={theme.colors.primary} />
        <Text style={styles.loadingText}>Đang tải chi tiết chỗ ở...</Text>
      </View>
    );
  }

  const isNotFound = (error as AxiosError | undefined)?.response?.status === 404;
  const isUnavailable =
    Boolean(location) &&
    (location?.isActive === false || location?.isLocked === true);

  if (isNotFound || isUnavailable) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.errorContainer}>
          <Ionicons
            name="alert-circle-outline"
            size={60}
            color={theme.colors.danger}
          />
          <Text style={styles.errorTitle}>Địa điểm hiện không khả dụng</Text>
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

  if (isError || !location) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.errorContainer}>
          <Ionicons
            name="alert-circle-outline"
            size={60}
            color={theme.colors.danger}
          />
          <Text style={styles.errorTitle}>
            {extractApiErrorMessage(error, "Không thể tải thông tin chỗ ở")}
          </Text>
          <View style={styles.errorActionsRow}>
            <TouchableOpacity
              style={styles.backHomeButton}
              onPress={() => refetch()}
            >
              <Text style={styles.backHomeText}>Thử lại</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.secondaryBackButton}
              onPress={() => navigation.goBack()}
            >
              <Text style={styles.secondaryBackText}>Quay lại</Text>
            </TouchableOpacity>
          </View>
        </View>
      </SafeAreaView>
    );
  }

  const relatedList = relatedResponse?.data || [];
  const ratingVal = Number(location.averageRating);
  const ratingLabel =
    !Number.isNaN(ratingVal) && ratingVal > 0
      ? ratingVal.toFixed(1)
      : "Chưa có đánh giá";
  const hostAvatarUrl = resolveMediaUrl(location.owner?.avatarUrl);
  const nightlyAmount = nightlyPriceOf(location);
  const isHourlyOnly = !nightlyAmount && Boolean(location.hourlyPrice);

  return (
    <SafeAreaView style={styles.safeArea} edges={["top"]}>
      <ScrollView
        ref={scrollRef}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {/* 1. Hero Image Swiper */}
        <ImageSwiper
          media={location.media}
          onBack={() => navigation.goBack()}
          onShare={handleShare}
          isFavourite={location.isFavourite}
          onToggleFavorite={() => toggleFavorite(location.id)}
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
            {location.maxGuestCount ? (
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
            ) : null}
            {location.quantity ? (
              <View style={styles.badge}>
                <Ionicons
                  name="bed-outline"
                  size={12}
                  color={theme.colors.foreground}
                />
                <Text style={styles.badgeText}>{location.quantity} phòng</Text>
              </View>
            ) : null}
          </View>

          {/* Location Name */}
          <Text style={styles.title}>{location.name}</Text>

          {/* Rating & Address */}
          <View style={styles.metaRow}>
            <View style={styles.ratingBox}>
              <Ionicons name="star" size={15} color={theme.colors.accent} />
              <Text style={styles.ratingText}>{ratingLabel}</Text>
              {typeof location.reviewCount === "number" ? (
                <Text style={styles.reviewCountText}>
                  ({location.reviewCount} đánh giá)
                </Text>
              ) : null}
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
              {hostAvatarUrl ? (
                <Image
                  source={{ uri: hostAvatarUrl }}
                  style={styles.hostAvatarImage}
                />
              ) : (
                <Ionicons
                  name="person"
                  size={24}
                  color={theme.colors.mutedForeground}
                />
              )}
            </View>
            <View style={styles.hostInfo}>
              <Text style={styles.hostName}>
                Chủ nhà: {location.owner?.fullName || "Chủ nhà"}
              </Text>
              <Text style={styles.hostPhone}>
                Số điện thoại hiện trên vé từ 72 giờ trước giờ nhận phòng.
              </Text>
            </View>
          </View>
          {isOwner ? (
            <View style={styles.ownerNoticeBanner}>
              <Text style={styles.ownerNoticeText}>
                Đây là chỗ ở của bạn — bạn không thể tự đặt phòng tại đây.
              </Text>
            </View>
          ) : null}
        </View>

        {/* 3b. Bảng giá & quy định lưu trú */}
        <View style={styles.sectionCard}>
          <Text style={styles.sectionHeader}>Bảng giá & Quy định</Text>
          <View style={styles.rulesList}>
            {nightlyAmount ? (
              <View style={styles.ruleRow}>
                <Text style={styles.ruleLabel}>Giá theo đêm</Text>
                <Text style={styles.ruleValue}>
                  {formatCurrency(nightlyAmount)} / đêm
                </Text>
              </View>
            ) : null}
            {typeof location.hourlyPrice === "number" &&
            location.hourlyPrice > 0 ? (
              <View style={styles.ruleRow}>
                <Text style={styles.ruleLabel}>Giá theo giờ</Text>
                <Text style={styles.ruleValue}>
                  {formatCurrency(location.hourlyPrice)} / giờ
                </Text>
              </View>
            ) : null}
            {location.hourlyPrice && location.minHours ? (
              <View style={styles.ruleRow}>
                <Text style={styles.ruleLabel}>Thời gian thuê tối thiểu</Text>
                <Text style={styles.ruleValue}>
                  Tối thiểu {location.minHours} giờ
                </Text>
              </View>
            ) : null}
            {typeof location.bufferMinutes === "number" &&
            location.bufferMinutes > 0 ? (
              <View style={styles.ruleRow}>
                <Text style={styles.ruleLabel}>Thời gian đệm dọn phòng</Text>
                <Text style={styles.ruleValue}>{location.bufferMinutes} phút</Text>
              </View>
            ) : null}
          </View>
        </View>

        {/* 3c. Kiểm tra phòng trống & Tạm tính */}
        <View
          testID="detail-availability"
          onLayout={(event) => {
            checkerY.current = event.nativeEvent.layout.y;
          }}
        >
          <AvailabilityCheckerCard
            locationId={location.id}
            nightlyPrice={nightlyAmount}
            hourlyPrice={location.hourlyPrice}
            minHours={location.minHours}
            isOwner={isOwner}
            onProceedBooking={(prefill) => handleBookNow(prefill)}
          />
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
            accessibilityRole="button"
            hitSlop={12}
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

        <LocationQuestionsSection
          locationId={location.id}
          isOwner={isOwner}
          onSignIn={() => navigation.navigate("Auth", { screen: "SignIn" })}
        />

        {/* 6b. Reviews (UC-06) */}
        <LocationReviewsSection
          locationId={location.id}
          initialAverageRating={Number(location.averageRating ?? 0)}
        />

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
                  onToggleFavorite={() => toggleFavorite(item.id)}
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
            <Text style={styles.footerPriceLabel}>
              {isHourlyOnly ? "Giá mỗi giờ" : "Giá mỗi đêm"}
            </Text>
            <View style={styles.footerPriceRow}>
              <Text style={styles.footerPriceText}>
                {formatCurrency(
                  nightlyAmount || location.hourlyPrice || location.price
                )}
              </Text>
              <Text style={styles.footerPriceUnit}>
                {isHourlyOnly ? " / giờ" : " / đêm"}
              </Text>
            </View>
          </View>

          <TouchableOpacity
            testID="detail-book-now-btn"
            activeOpacity={0.88}
            // The booking screen cannot pick hours, so choose them here first.
            onPress={() =>
              isHourlyOnly
                ? scrollRef.current?.scrollTo({ y: checkerY.current })
                : handleBookNow()
            }
            disabled={isOwner}
            accessibilityState={{ disabled: isOwner }}
            style={[styles.bookButton, isOwner && styles.bookButtonDisabled]}
          >
            <Text
              style={[
                styles.bookButtonText,
                isOwner && styles.bookButtonTextDisabled,
              ]}
            >
              {isHourlyOnly ? "Chọn giờ thuê" : "Đặt phòng ngay"}
            </Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },
  scrollContent: {
    paddingBottom: theme.spacing.lg,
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
  errorActionsRow: {
    flexDirection: "row",
    gap: 10,
    marginTop: 8,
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
  secondaryBackButton: {
    backgroundColor: theme.colors.secondary,
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: theme.radius.md,
  },
  secondaryBackText: {
    color: theme.colors.foreground,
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
    overflow: "hidden",
  },
  hostAvatarImage: {
    width: "100%",
    height: "100%",
  },
  hostInfo: {
    flex: 1,
  },
  hostName: {
    fontSize: 15,
    fontWeight: "700",
    color: theme.colors.foreground,
  },
  hostPhone: {
    fontSize: 13,
    color: theme.colors.mutedForeground,
    marginTop: 2,
  },
  ownerNoticeBanner: {
    marginTop: 12,
    backgroundColor: theme.colors.secondary,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: theme.radius.md,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  ownerNoticeText: {
    fontSize: 13,
    color: theme.colors.primary,
    fontWeight: "600",
  },
  rulesList: {
    gap: 8,
  },
  ruleRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  ruleLabel: {
    fontSize: 13,
    color: theme.colors.mutedForeground,
  },
  ruleValue: {
    fontSize: 14,
    fontWeight: "700",
    color: theme.colors.foreground,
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
    minHeight: 44,
    justifyContent: "center",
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
  bookButtonDisabled: {
    backgroundColor: theme.colors.muted,
  },
  bookButtonTextDisabled: {
    color: theme.colors.mutedForeground,
  },
  bookButtonText: {
    color: "#ffffff",
    fontSize: 15,
    fontWeight: "700",
  },
});
