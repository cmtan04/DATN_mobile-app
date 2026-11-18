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
import { useAuthStore } from "@/shared/stores/authStore";
import {
  useInfiniteLocationsQuery,
  useToggleFavoriteMutation,
} from "@/modules/location/hooks/useLocationQueries";
import { LocationCard } from "@/modules/location/components/LocationCard";

type NavProp = NativeStackNavigationProp<RootStackParamList>;

export const WishlistScreen: React.FC = () => {
  const navigation = useNavigation<NavProp>();
  const { isAuthenticated } = useAuthStore();
  const toggleFavoriteMutation = useToggleFavoriteMutation();

  const {
    data,
    isLoading,
    isRefetching,
    refetch,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
  } = useInfiniteLocationsQuery(
    { isFavourite: true, limit: 10 },
  );

  const items = isAuthenticated
    ? data?.pages.flatMap((p) => p.data) ?? []
    : [];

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
            onPress={() =>
              navigation.navigate("LocationDetail", { locationId: item.id })
            }
            onToggleFavorite={() => toggleFavoriteMutation.mutate(item.id)}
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
    backgroundColor: theme.colors.primary,
    paddingHorizontal: theme.spacing.xl,
    paddingVertical: 12,
    borderRadius: theme.radius.md,
  },
  primaryBtnText: {
    ...theme.typography.bodyLarge,
    color: theme.colors.surface,
    fontWeight: "700",
  },
});
