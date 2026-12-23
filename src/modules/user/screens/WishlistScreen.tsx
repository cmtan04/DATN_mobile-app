import React from "react";
import {
  ActivityIndicator,
  FlatList,
  RefreshControl,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useNavigation } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { Ionicons } from "@expo/vector-icons";
import { RootStackParamList } from "@/app/navigation/types";
import { theme } from "@/app/theme";
import { useFavoriteAction } from "@/shared/hooks/useFavoriteAction";
import { useAuthStore } from "@/shared/stores/authStore";
import { extractApiErrorMessage } from "@/shared/utils/apiError";
import { useInfiniteLocationsQuery } from "@/modules/location/hooks/useLocationQueries";
import { LocationCard } from "@/modules/location/components/LocationCard";
import { LocationListItem } from "@/shared/types/location";
import { Alert } from "@/shared/components/AppDialog";

type NavProp = NativeStackNavigationProp<RootStackParamList>;

export const WishlistScreen: React.FC = () => {
  const navigation = useNavigation<NavProp>();
  const { isAuthenticated } = useAuthStore();
  const { toggleFavorite } = useFavoriteAction();

  const {
    data,
    isLoading,
    isError,
    error,
    isRefetching,
    refetch,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
  } = useInfiniteLocationsQuery(
    { isFavourite: true, limit: 10 },
    { enabled: isAuthenticated }
  );

  const items = isAuthenticated
    ? data?.pages.flatMap((p) => p.data) ?? []
    : [];

  const handlePressCard = (item: LocationListItem) => {
    if (item.isActive === false || item.isLocked === true) {
      Alert.alert(
        "Địa điểm không khả dụng",
        "Địa điểm này hiện đã ngừng hoạt động hoặc bị khóa. Bạn có thể bỏ thả tim khỏi danh sách yêu thích."
      );
      return;
    }
    navigation.navigate("LocationDetail", { locationId: item.id });
  };

  if (!isAuthenticated) {
    return (
      <View style={styles.emptyContainer}>
        <Ionicons
          name="heart-outline"
          size={64}
          color={theme.colors.mutedForeground}
        />
        <Text style={styles.emptyTitle}>Lưu giữ địa điểm yêu thích</Text>
        <Text style={styles.emptySubtitle}>
          Đăng nhập để xem và quản lý danh sách homestay bạn đã thả tim.
        </Text>
        <TouchableOpacity
          style={styles.primaryBtn}
          onPress={() => navigation.navigate("Auth", { screen: "SignIn" })}
        >
          <Text style={styles.primaryBtnText}>Đăng nhập ngay</Text>
        </TouchableOpacity>
      </View>
    );
  }

  if (isLoading) {
    return (
      <View style={styles.emptyContainer}>
        <ActivityIndicator size="large" color={theme.colors.primary} />
      </View>
    );
  }

  if (isError) {
    return (
      <View style={styles.emptyContainer}>
        <Ionicons
          name="alert-circle-outline"
          size={60}
          color={theme.colors.danger}
        />
        <Text style={styles.emptyTitle}>Không thể tải danh sách yêu thích</Text>
        <Text style={styles.emptySubtitle}>
          {extractApiErrorMessage(error, "Đã có lỗi xảy ra. Vui lòng thử lại.")}
        </Text>
        <TouchableOpacity style={styles.primaryBtn} onPress={() => refetch()}>
          <Text style={styles.primaryBtnText}>Thử lại</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <FlatList
        data={items}
        keyExtractor={(item) => String(item.id)}
        contentContainerStyle={
          items.length === 0 ? styles.emptyListContent : styles.listContent
        }
        refreshControl={
          <RefreshControl
            refreshing={isRefetching}
            onRefresh={() => refetch()}
            colors={[theme.colors.primary]}
          />
        }
        onEndReached={() => {
          if (hasNextPage && !isFetchingNextPage) {
            fetchNextPage();
          }
        }}
        onEndReachedThreshold={0.4}
        renderItem={({ item }) => (
          <LocationCard
            location={item}
            onPress={() => handlePressCard(item)}
            onToggleFavorite={() => toggleFavorite(item.id)}
          />
        )}
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Ionicons
              name="heart-dislike-outline"
              size={60}
              color={theme.colors.mutedForeground}
            />
            <Text style={styles.emptyTitle}>Chưa có địa điểm yêu thích</Text>
            <Text style={styles.emptySubtitle}>
              Hãy khám phá và nhấn thả tim những homestay bạn ấn tượng!
            </Text>
            <TouchableOpacity
              style={styles.primaryBtn}
              onPress={() =>
                navigation.navigate("MainTabs", { screen: "HomeTab" })
              }
            >
              <Text style={styles.primaryBtnText}>Khám phá ngay</Text>
            </TouchableOpacity>
          </View>
        }
        ListFooterComponent={
          isFetchingNextPage ? (
            <ActivityIndicator
              style={{ paddingVertical: theme.spacing.md }}
              color={theme.colors.primary}
            />
          ) : null
        }
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },
  listContent: {
    padding: theme.spacing.lg,
    gap: theme.spacing.md,
  },
  emptyListContent: {
    flexGrow: 1,
    justifyContent: "center",
  },
  emptyContainer: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: theme.spacing.xxl,
    backgroundColor: theme.colors.background,
  },
  emptyTitle: {
    ...theme.typography.h3,
    color: theme.colors.foreground,
    marginTop: theme.spacing.md,
    textAlign: "center",
  },
  emptySubtitle: {
    ...theme.typography.body,
    color: theme.colors.mutedForeground,
    textAlign: "center",
    marginTop: theme.spacing.xs,
    marginBottom: theme.spacing.xl,
  },
  primaryBtn: {
    alignSelf: "stretch",
    backgroundColor: theme.colors.primary,
    paddingHorizontal: theme.spacing.xl,
    paddingVertical: 12,
    borderRadius: theme.radius.md,
  },
  primaryBtnText: {
    ...theme.typography.bodyLarge,
    textAlign: "center",
    color: theme.colors.surface,
    fontWeight: "700",
  },
});
