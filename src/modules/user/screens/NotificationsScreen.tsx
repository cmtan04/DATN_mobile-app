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
import { Ionicons } from "@expo/vector-icons";
import { theme } from "@/app/theme";
import { NotificationItem } from "@/shared/types";
import {
  useMarkNotificationRead,
  useNotifications,
} from "../hooks/useUserQueries";

export const NotificationsScreen: React.FC = () => {
  const { data: items = [], isLoading, isRefetching, refetch } =
    useNotifications();
  const markRead = useMarkNotificationRead();

  const handlePressItem = (item: NotificationItem) => {
    if (!item.isRead) {
      markRead.mutate(item.id);
    }
  };

  if (isLoading) {
    return (
      <View style={styles.centerBox}>
        <ActivityIndicator size="large" color={theme.colors.primary} />
      </View>
    );
  }

  return (
    <FlatList
      style={styles.container}
      contentContainerStyle={
        items.length === 0 ? styles.emptyContent : styles.listContent
      }
      data={items}
      keyExtractor={(item) => String(item.id)}
      refreshControl={
        <RefreshControl
          refreshing={isRefetching}
          onRefresh={() => refetch()}
          colors={[theme.colors.primary]}
        />
      }
      renderItem={({ item }) => (
        <TouchableOpacity
          style={[styles.card, !item.isRead && styles.cardUnread]}
          onPress={() => handlePressItem(item)}
        >
          <View style={styles.iconBox}>
            <Ionicons
              name={item.isRead ? "notifications-outline" : "notifications"}
              size={22}
              color={
                item.isRead
                  ? theme.colors.mutedForeground
                  : theme.colors.primary
              }
            />
          </View>
          <View style={styles.body}>
            <View style={styles.titleRow}>
              <Text style={styles.title} numberOfLines={1}>
                {item.title}
              </Text>
              {!item.isRead && <View style={styles.unreadDot} />}
            </View>
            <Text style={styles.message}>{item.message}</Text>
            <Text style={styles.time}>
              {new Date(item.createdAt).toLocaleString("vi-VN")}
            </Text>
          </View>
        </TouchableOpacity>
      )}
      ListEmptyComponent={
        <View style={styles.centerBox}>
          <Ionicons
            name="notifications-off-outline"
            size={56}
            color={theme.colors.mutedForeground}
          />
          <Text style={styles.emptyText}>Chưa có thông báo nào</Text>
        </View>
      }
    />
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },
  listContent: {
    padding: theme.spacing.lg,
    gap: theme.spacing.sm,
  },
  emptyContent: {
    flexGrow: 1,
    justifyContent: "center",
  },
  centerBox: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: theme.spacing.xxl,
  },
  emptyText: {
    ...theme.typography.bodyLarge,
    color: theme.colors.mutedForeground,
    marginTop: theme.spacing.md,
  },
  card: {
    flexDirection: "row",
    gap: theme.spacing.md,
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radius.lg,
    padding: theme.spacing.lg,
    ...theme.shadows.card,
  },
  cardUnread: {
    borderLeftWidth: 4,
    borderLeftColor: theme.colors.primary,
  },
  iconBox: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: theme.colors.secondary,
    alignItems: "center",
    justifyContent: "center",
  },
  body: {
    flex: 1,
  },
  titleRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  title: {
    ...theme.typography.h3,
    color: theme.colors.foreground,
    flex: 1,
  },
  unreadDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: theme.colors.primary,
    marginLeft: theme.spacing.sm,
  },
  message: {
    ...theme.typography.body,
    color: theme.colors.mutedForeground,
    marginTop: 4,
  },
  time: {
    ...theme.typography.caption,
    color: theme.colors.mutedForeground,
    marginTop: 6,
  },
});
