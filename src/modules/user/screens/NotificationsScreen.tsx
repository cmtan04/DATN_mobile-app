import React, { useEffect, useRef, useState } from "react";
import {
  AccessibilityInfo,
  ActivityIndicator,
  FlatList,
  RefreshControl,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useNavigation } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { theme } from "@/app/theme";
import { RootStackParamList } from "@/app/navigation/types";
import { useAuthStore } from "@/shared/stores/authStore";
import { NotificationItem } from "@/shared/types";
import { extractApiErrorMessage } from "@/shared/utils/apiError";
import {
  openNotificationTarget,
  resolveNotificationNavigationTarget,
} from "@/shared/utils/notificationNavigation";
import {
  useMarkAllNotificationsRead,
  useMarkNotificationRead,
  useNotifications,
} from "../hooks/useUserQueries";
import { getNotificationTypeLabel } from "../utils/notificationUtils";

export const NotificationsScreen: React.FC = () => {
  const navigation =
    useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const userId = useAuthStore((s) => s.user?.id ?? null);
  const {
    data,
    error,
    isError,
    isLoading,
    isRefetching,
    refetch,
    hasOlder,
    loadOlder,
  } = useNotifications();
  const [isLoadingOlder, setIsLoadingOlder] = useState(false);
  const markRead = useMarkNotificationRead();
  const markAllRead = useMarkAllNotificationsRead();
  const [isMarkingAll, setIsMarkingAll] = useState(false);
  /** The request in progress for this session, if any. */
  const markAllRequest = useRef<object | null>(null);
  const [errorBanner, setErrorBanner] = useState<string | null>(null);
  const [pendingIds, setPendingIds] = useState<Set<number>>(new Set());
  const pendingIdsRef = useRef<Set<number>>(new Set());

  const items = data?.items ?? [];

  useEffect(() => {
    pendingIdsRef.current.clear();
    setPendingIds(new Set());
    markAllRequest.current = null;
    setIsMarkingAll(false);
    setErrorBanner(null);
  }, [isAuthenticated, userId]);

  const handleRefresh = async () => {
    setErrorBanner(null);
    const result = await refetch();
    if (result.isError) {
      setErrorBanner(
        extractApiErrorMessage(
          result.error,
          "Không thể tải thông báo. Vui lòng thử lại."
        )
      );
    }
  };

  const handleLoadOlder = async () => {
    setErrorBanner(null);
    setIsLoadingOlder(true);
    const loaded = await loadOlder();
    setIsLoadingOlder(false);
    if (!loaded) {
      setErrorBanner("Không thể tải thông báo cũ hơn. Vui lòng thử lại.");
    }
  };

  const handleMarkAll = async () => {
    if (markAllRequest.current) return;
    const request = {};
    markAllRequest.current = request;
    setIsMarkingAll(true);
    setErrorBanner(null);
    try {
      if (await markAllRead.mutateAsync()) {
        AccessibilityInfo.announceForAccessibility("Đã đánh dấu tất cả là đã đọc");
      }
    } catch {
      if (markAllRequest.current === request) {
        setErrorBanner("Không thể đánh dấu tất cả là đã đọc. Vui lòng thử lại.");
      }
    } finally {
      // A new session may have its own request by now.
      if (markAllRequest.current === request) {
        markAllRequest.current = null;
        setIsMarkingAll(false);
      }
    }
  };

  const handlePressItem = (item: NotificationItem) => {
    markAsRead(item);
    const target = resolveNotificationNavigationTarget(item);
    if (target.screen !== "Notifications") {
      openNotificationTarget(navigation, target);
    }
  };

  const markAsRead = (item: NotificationItem) => {
    if (item.isRead || pendingIdsRef.current.has(item.id)) {
      return;
    }
    setErrorBanner(null);
    pendingIdsRef.current.add(item.id);
    setPendingIds(new Set(pendingIdsRef.current));
    markRead
      .mutateAsync(item.id)
      .catch((err) => {
        setErrorBanner(
          extractApiErrorMessage(
            err,
            "Không thể đánh dấu đã đọc thông báo. Vui lòng thử lại."
          )
        );
      })
      .finally(() => {
        pendingIdsRef.current.delete(item.id);
        setPendingIds(new Set(pendingIdsRef.current));
      });
  };

  if (!isAuthenticated) {
    return (
      <View style={styles.centerBox}>
        <Ionicons
          name="notifications-outline"
          size={56}
          color={theme.colors.mutedForeground}
        />
        <Text style={styles.emptyText}>
          Vui lòng đăng nhập để xem thông báo cá nhân
        </Text>
        <TouchableOpacity
          testID="notifications-signin-button"
          style={styles.actionButton}
          onPress={() => navigation.navigate("Auth", { screen: "SignIn" })}
        >
          <Text style={styles.actionButtonText}>Đăng nhập</Text>
        </TouchableOpacity>
      </View>
    );
  }

  if (isLoading && !data) {
    return (
      <View testID="notifications-loading" style={styles.centerBox}>
        <ActivityIndicator size="large" color={theme.colors.primary} />
      </View>
    );
  }

  if (isError && !data) {
    return (
      <View style={styles.centerBox}>
        <Ionicons
          name="alert-circle-outline"
          size={56}
          color={theme.colors.danger}
        />
        <Text style={styles.errorTitle}>
          {extractApiErrorMessage(
            error,
            "Không thể tải thông báo. Vui lòng thử lại."
          )}
        </Text>
        <TouchableOpacity
          testID="notifications-retry-button"
          style={styles.actionButton}
          onPress={() => {
            void handleRefresh();
          }}
        >
          <Text style={styles.actionButtonText}>Thử lại</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {errorBanner && (
        <View testID="notifications-error-banner" style={styles.errorBanner}>
          <Text style={styles.errorBannerText}>{errorBanner}</Text>
          <TouchableOpacity
            accessibilityRole="button"
            accessibilityLabel="Đóng thông báo lỗi"
            testID="notifications-error-dismiss"
            onPress={() => setErrorBanner(null)}
            hitSlop={13}
          >
            <Ionicons name="close" size={18} color={theme.colors.danger} />
          </TouchableOpacity>
        </View>
      )}
      {(data?.unreadCount ?? 0) > 0 && (
        <TouchableOpacity
          style={[styles.markAllButton, isMarkingAll && styles.cardPending]}
          accessibilityRole="button"
          accessibilityLabel="Đánh dấu tất cả là đã đọc"
          accessibilityState={{ busy: isMarkingAll, disabled: isMarkingAll }}
          onPress={() => {
            void handleMarkAll();
          }}
        >
          {isMarkingAll ? (
            <ActivityIndicator size="small" color={theme.colors.primary} />
          ) : (
            <Ionicons name="checkmark-done" size={18} color={theme.colors.primary} />
          )}
          <Text style={[styles.olderButtonText, styles.markAllText]}>
            Đánh dấu tất cả là đã đọc
          </Text>
        </TouchableOpacity>
      )}
      <FlatList
        testID="notifications-list"
        style={styles.container}
        contentContainerStyle={
          items.length === 0 ? styles.emptyContent : styles.listContent
        }
        data={items}
        keyExtractor={(item) => String(item.id)}
        refreshControl={
          <RefreshControl
            refreshing={isRefetching && !isLoadingOlder}
            onRefresh={() => {
              void handleRefresh();
            }}
            colors={[theme.colors.primary]}
          />
        }
        renderItem={({ item }) => {
          const isPending = pendingIds.has(item.id);
          return (
            <TouchableOpacity
              testID={`notification-item-${item.id}`}
              style={[
                styles.card,
                !item.isRead && styles.cardUnread,
                isPending && styles.cardPending,
              ]}
              onPress={() => handlePressItem(item)}
              disabled={isPending}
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
                <View style={styles.metaRow}>
                  <View style={styles.typeChip}>
                    <Text style={styles.typeChipText}>
                      {getNotificationTypeLabel(item.type)}
                    </Text>
                  </View>
                  {!item.isRead && (
                    <View
                      testID={`notification-unread-dot-${item.id}`}
                      style={styles.unreadDot}
                    />
                  )}
                </View>
                <Text style={styles.title} numberOfLines={2}>
                  {item.title}
                </Text>
                <Text style={styles.message}>{item.message}</Text>
                <Text style={styles.time}>
                  {new Date(item.createdAt).toLocaleString("vi-VN")}
                </Text>
              </View>
            </TouchableOpacity>
          );
        }}
        ListFooterComponent={
          isLoadingOlder ? (
            <ActivityIndicator
              style={styles.olderButton}
              color={theme.colors.primary}
            />
          ) : hasOlder ? (
            <TouchableOpacity
              style={styles.olderButton}
              accessibilityRole="button"
              onPress={() => {
                void handleLoadOlder();
              }}
            >
              <Text style={styles.olderButtonText}>Xem thông báo cũ hơn</Text>
            </TouchableOpacity>
          ) : null
        }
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
    textAlign: "center",
  },
  errorTitle: {
    ...theme.typography.bodyLarge,
    color: theme.colors.danger,
    marginTop: theme.spacing.md,
    textAlign: "center",
  },
  actionButton: {
    marginTop: theme.spacing.lg,
    backgroundColor: theme.colors.primary,
    paddingHorizontal: theme.spacing.xl,
    paddingVertical: theme.spacing.sm,
    borderRadius: theme.radius.md,
  },
  actionButtonText: {
    color: "#FFFFFF",
    fontWeight: "700",
    fontSize: 14,
  },
  markAllButton: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-end",
    gap: theme.spacing.xs,
    minHeight: 44,
    paddingHorizontal: theme.spacing.lg,
  },
  markAllText: {
    flexShrink: 1,
  },
  olderButton: {
    alignItems: "center",
    justifyContent: "center",
    minHeight: 44,
  },
  olderButtonText: {
    color: theme.colors.primary,
    fontWeight: "700",
    fontSize: 14,
  },
  errorBanner: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: theme.spacing.sm,
    marginHorizontal: theme.spacing.lg,
    marginTop: theme.spacing.md,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.sm,
    borderRadius: theme.radius.md,
    backgroundColor: "#FEF2F2",
    borderWidth: 1,
    borderColor: "#FECACA",
  },
  errorBannerText: {
    flex: 1,
    color: theme.colors.danger,
    fontSize: 13,
    fontWeight: "500",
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
  cardPending: {
    opacity: 0.7,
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
  metaRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 4,
  },
  typeChip: {
    alignSelf: "flex-start",
    backgroundColor: theme.colors.secondary,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: theme.radius.sm,
  },
  typeChipText: {
    fontSize: 11,
    fontWeight: "600",
    color: theme.colors.primary,
  },
  title: {
    ...theme.typography.h3,
    color: theme.colors.foreground,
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
