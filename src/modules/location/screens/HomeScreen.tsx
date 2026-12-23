import React from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
  ActivityIndicator,
  StyleSheet,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useNavigation } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { RootStackParamList } from "@/app/navigation/types";
import { theme } from "@/app/theme";
import { useAuthStore } from "@/shared/stores/authStore";
import { useFavoriteAction } from "@/shared/hooks/useFavoriteAction";
import {
  useNotifications,
} from "@/modules/user/hooks/useUserQueries";
import { formatUnreadBadgeCount } from "@/modules/user/utils/notificationUtils";
import {
  useLocationsQuery,
  useLocationTypesQuery,
} from "../hooks/useLocationQueries";
import { CategoryBar } from "../components/CategoryBar";
import { DestinationCarousel } from "../components/DestinationCarousel";
import { LocationCard } from "../components/LocationCard";

export const HomeScreen: React.FC = () => {
  const navigation =
    useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const user = useAuthStore((state) => state.user);
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const { data: notificationData } = useNotifications();
  const badgeText = isAuthenticated
    ? formatUnreadBadgeCount(notificationData?.unreadCount)
    : null;

  const {
    data: categories = [],
    isLoading: isCategoriesLoading,
    refetch: refetchCategories,
  } = useLocationTypesQuery();

  const {
    data: locationsResponse,
    isLoading: isLocationsLoading,
    refetch: refetchLocations,
    isRefetching,
  } = useLocationsQuery({
    limit: 6,
    sortBy: "averageRating",
    sortOrder: "DESC",
  });

  const refetch = () => {
    void refetchCategories();
    void refetchLocations();
  };

  const { toggleFavorite } = useFavoriteAction();

  const handleOpenSearch = () => {
    navigation.navigate("LocationList");
  };

  const handleSelectCategory = (categoryId?: number) => {
    navigation.navigate("LocationList", { locationTypeId: categoryId });
  };

  const handleSelectDestination = (keyword: string) => {
    navigation.navigate("LocationList", { keyword });
  };

  const handleSelectLocation = (locationId: number) => {
    navigation.navigate("LocationDetail", { locationId });
  };

  const handleToggleFavorite = (locationId: number) => {
    toggleFavorite(locationId);
  };

  const recommendedLocations = locationsResponse?.data || [];

  return (
    <SafeAreaView style={styles.safeArea} edges={["top"]}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={isRefetching}
            onRefresh={refetch}
            colors={[theme.colors.primary]}
            tintColor={theme.colors.primary}
          />
        }
      >
        {/* 1. Header / Top Bar */}
        <View style={styles.header}>
          <View>
            <Text style={styles.greetingText}>
              Xin chào, {user?.profile?.fullName || "Bạn"} 👋
            </Text>
            <Text style={styles.headerTitle}>Bạn muốn đi đâu hôm nay?</Text>
          </View>

          <TouchableOpacity
            testID="home-notification-bell"
            accessibilityLabel="Thông báo"
            activeOpacity={0.8}
            onPress={() => {
              if (!isAuthenticated) {
                navigation.navigate("Auth", { screen: "SignIn" });
                return;
              }
              navigation.navigate("Notifications");
            }}
            style={styles.notificationButton}
          >
            <Ionicons
              name="notifications-outline"
              size={22}
              color={theme.colors.foreground}
            />
            {badgeText !== null && (
              <View
                testID="home-notification-badge"
                style={styles.notificationBadge}
              >
                <Text
                  testID="home-notification-badge-text"
                  style={styles.notificationBadgeText}
                >
                  {badgeText}
                </Text>
              </View>
            )}
          </TouchableOpacity>
        </View>

        {/* 2. Fake Search Trigger Card */}
        <TouchableOpacity
          activeOpacity={0.88}
          onPress={handleOpenSearch}
          style={styles.searchCard}
        >
          <View style={styles.searchLeft}>
            <Ionicons
              name="search-outline"
              size={20}
              color={theme.colors.primary}
            />
            <Text style={styles.searchPlaceholder}>
              Tìm kiếm homestay, villa, điểm đến...
            </Text>
          </View>
          <View style={styles.searchFilterIcon}>
            <Ionicons
              name="options-outline"
              size={18}
              color={theme.colors.primary}
            />
          </View>
        </TouchableOpacity>

        {/* 3. Category Horizontal List */}
        {!isCategoriesLoading && (
          <CategoryBar
            categories={categories}
            onSelectCategory={handleSelectCategory}
          />
        )}

        {/* 4. Popular Destinations Carousel */}
        <DestinationCarousel
          onSelectDestination={handleSelectDestination}
        />

        {/* 5. Recommended Homestays Section */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Gợi Ý Dành Cho Bạn</Text>
          <TouchableOpacity
            onPress={() => navigation.navigate("LocationList")}
            accessibilityRole="button"
            hitSlop={12}
          >
            <Text style={styles.seeAllText}>Xem tất cả</Text>
          </TouchableOpacity>
        </View>

        {isLocationsLoading || (isRefetching && !locationsResponse) ? (
          <View style={styles.loadingWrapper}>
            <ActivityIndicator size="small" color={theme.colors.primary} />
            <Text style={styles.loadingText}>Đang tải gợi ý chỗ ở...</Text>
          </View>
        ) : recommendedLocations.length === 0 ? (
          <View style={styles.loadingWrapper}>
            <Text style={styles.loadingText}>
              {locationsResponse
                ? "Chưa có chỗ ở nào để gợi ý."
                : "Không tải được gợi ý chỗ ở."}
            </Text>
            {!locationsResponse && (
              <TouchableOpacity
                accessibilityRole="button"
                onPress={refetch}
                style={styles.retryButton}
              >
                <Text style={styles.seeAllText}>Thử lại</Text>
              </TouchableOpacity>
            )}
          </View>
        ) : (
          <View style={styles.gridContainer}>
            {recommendedLocations.map((item) => (
              <LocationCard
                key={item.id}
                location={item}
                variant="grid"
                onPress={() => handleSelectLocation(item.id)}
                onToggleFavorite={() => handleToggleFavorite(item.id)}
                style={styles.gridItem}
              />
            ))}
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },
  scrollContent: {
    paddingBottom: theme.spacing.xxxl,
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: theme.spacing.lg,
    paddingTop: theme.spacing.sm,
    paddingBottom: theme.spacing.md,
  },
  greetingText: {
    fontSize: 13,
    color: theme.colors.mutedForeground,
    fontWeight: "500",
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: "800",
    color: theme.colors.foreground,
    marginTop: 2,
  },
  notificationButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: theme.colors.surface,
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 1,
    borderColor: theme.colors.border,
    position: "relative",
    ...theme.shadows.card,
  },
  notificationBadge: {
    position: "absolute",
    top: 4,
    right: 4,
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    paddingHorizontal: 4,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: theme.colors.danger,
  },
  notificationBadgeText: {
    color: "#FFFFFF",
    fontSize: 10,
    fontWeight: "700",
  },
  searchCard: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: theme.colors.surface,
    marginHorizontal: theme.spacing.lg,
    marginBottom: theme.spacing.sm,
    paddingHorizontal: theme.spacing.lg,
    paddingVertical: 14,
    borderRadius: theme.radius.lg,
    borderWidth: 1,
    borderColor: theme.colors.border,
    ...theme.shadows.card,
  },
  searchLeft: {
    flexDirection: "row",
    alignItems: "center",
    flex: 1,
  },
  searchPlaceholder: {
    marginLeft: 10,
    fontSize: 14,
    color: theme.colors.mutedForeground,
  },
  searchFilterIcon: {
    paddingLeft: 8,
  },
  sectionHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: theme.spacing.lg,
    marginTop: theme.spacing.md,
    marginBottom: theme.spacing.md,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: "700",
    color: theme.colors.foreground,
  },
  seeAllText: {
    fontSize: 13,
    fontWeight: "600",
    color: theme.colors.primary,
  },
  gridContainer: {
    flexDirection: "row",
    flexWrap: "wrap",
    paddingHorizontal: theme.spacing.lg,
    justifyContent: "space-between",
  },
  gridItem: {
    width: "48%",
  },
  loadingWrapper: {
    paddingVertical: theme.spacing.xxl,
    alignItems: "center",
  },
  retryButton: {
    minHeight: 44,
    justifyContent: "center",
    paddingHorizontal: theme.spacing.lg,
  },
  loadingText: {
    marginTop: 8,
    fontSize: 13,
    color: theme.colors.mutedForeground,
  },
});
