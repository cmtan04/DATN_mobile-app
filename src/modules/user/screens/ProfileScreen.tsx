import React from "react";
import {
  Image,
  ScrollView,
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
import { USER_ROLE } from "@/shared/types";
import { useAuthStore } from "@/shared/stores/authStore";
import { Alert } from "@/shared/components/AppDialog";

type NavProp = NativeStackNavigationProp<RootStackParamList>;

const getRoleLabel = (role?: number) => {
  if (role === USER_ROLE.OWNER) return "Chủ nhà / Đối tác";
  return "Thành viên";
};

export const ProfileScreen: React.FC = () => {
  const navigation = useNavigation<NavProp>();
  const { user, isAuthenticated, logout } = useAuthStore();

  const handleLogout = () => {
    Alert.alert("Đăng xuất", "Bạn có chắc chắn muốn đăng xuất?", [
      { text: "Hủy", style: "cancel" },
      {
        text: "Đăng xuất",
        style: "destructive",
        onPress: async () => {
          await logout();
        },
      },
    ]);
  };

  if (!isAuthenticated || !user) {
    return (
      <ScrollView
        style={styles.container}
        contentContainerStyle={styles.guestContent}
      >
        <View style={styles.heroCard}>
          <View style={styles.avatarPlaceholder}>
            <Ionicons
              name="person-outline"
              size={36}
              color={theme.colors.primary}
            />
          </View>
          <Text style={styles.heroName}>Chào mừng bạn!</Text>
          <Text style={styles.heroEmail}>
            Đăng nhập để đặt phòng và quản lý chuyến đi của bạn.
          </Text>
          <TouchableOpacity
            style={styles.loginBtn}
            onPress={() => navigation.navigate("Auth", { screen: "SignIn" })}
          >
            <Text style={styles.loginBtnText}>Đăng nhập / Đăng ký</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.menuGroup}>
          <MenuItem
            icon="briefcase-outline"
            label="Đăng ký trở thành Chủ nhà"
            onPress={() =>
              navigation.navigate("Auth", { screen: "OwnerRegister" })
            }
          />
          <MenuItem
            icon="help-circle-outline"
            label="Trung tâm trợ giúp (FAQ)"
            onPress={() => navigation.navigate("Support")}
            isLast
          />
        </View>
      </ScrollView>
    );
  }

  const fullName = user.profile?.fullName || "Người dùng";
  const initial = fullName.charAt(0).toUpperCase();
  const avatarUrl = user.profile?.avatarUrl;

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.scrollContent}
    >
      {/* Hero Card */}
      <View style={styles.heroCard}>
        {avatarUrl ? (
          <Image source={{ uri: avatarUrl }} style={styles.avatarImg} />
        ) : (
          <View style={styles.avatarPlaceholder}>
            <Text style={styles.avatarInitial}>{initial}</Text>
          </View>
        )}
        <Text style={styles.heroName}>{fullName}</Text>
        <Text style={styles.heroEmail}>{user.email}</Text>
        <View style={styles.roleBadge}>
          <Text style={styles.roleText}>{getRoleLabel(user.userRole)}</Text>
        </View>
      </View>

      {/* Trips */}
      <Text style={styles.groupTitle}>Đặt phòng & Yêu thích</Text>
      <View style={styles.menuGroup}>
        <MenuItem
          icon="calendar-outline"
          label="Lịch sử đặt phòng"
          onPress={() => navigation.navigate("MyBookings")}
        />
        <MenuItem
          icon="heart-outline"
          label="Địa điểm yêu thích"
          onPress={() =>
            navigation.navigate("MainTabs", { screen: "WishlistTab" })
          }
          isLast
        />
      </View>

      {/* Account */}
      <Text style={styles.groupTitle}>Tài khoản</Text>
      <View style={styles.menuGroup}>
        <MenuItem
          icon="person-outline"
          label="Thông tin cá nhân"
          onPress={() => navigation.navigate("EditProfile")}
        />
        <MenuItem
          icon="lock-closed-outline"
          label="Đổi mật khẩu"
          onPress={() => navigation.navigate("ChangePassword")}
        />
        <MenuItem
          icon="notifications-outline"
          label="Thông báo"
          onPress={() => navigation.navigate("Notifications")}
          isLast
        />
      </View>

      {/* Partner & Support */}
      <Text style={styles.groupTitle}>Mở rộng & Hỗ trợ</Text>
      <View style={styles.menuGroup}>
        {user.userRole !== USER_ROLE.OWNER && (
          <MenuItem
            icon="briefcase-outline"
            label="Đăng ký trở thành Chủ nhà"
            onPress={() => navigation.navigate("OwnerRequest")}
          />
        )}
        <MenuItem
          icon="help-circle-outline"
          label="Trung tâm trợ giúp (FAQ)"
          onPress={() => navigation.navigate("Support")}
          isLast
        />
      </View>

      <TouchableOpacity style={styles.logoutBtn} onPress={handleLogout}>
        <Ionicons
          name="log-out-outline"
          size={20}
          color={theme.colors.danger}
        />
        <Text style={styles.logoutText}>Đăng xuất</Text>
      </TouchableOpacity>
    </ScrollView>
  );
};

interface MenuItemProps {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  onPress: () => void;
  isLast?: boolean;
}

const MenuItem: React.FC<MenuItemProps> = ({
  icon,
  label,
  onPress,
  isLast,
}) => (
  <TouchableOpacity
    style={[styles.menuItem, !isLast && styles.menuItemBorder]}
    onPress={onPress}
  >
    <View style={styles.menuLeft}>
      <Ionicons name={icon} size={20} color={theme.colors.primary} />
      <Text style={styles.menuLabel}>{label}</Text>
    </View>
    <Ionicons
      name="chevron-forward"
      size={18}
      color={theme.colors.mutedForeground}
    />
  </TouchableOpacity>
);

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },
  scrollContent: {
    padding: theme.spacing.lg,
    paddingBottom: theme.spacing.xxxl,
  },
  guestContent: {
    padding: theme.spacing.lg,
    gap: theme.spacing.lg,
  },
  heroCard: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radius.xl,
    padding: theme.spacing.xl,
    alignItems: "center",
    marginBottom: theme.spacing.lg,
    ...theme.shadows.card,
  },
  avatarImg: {
    width: 80,
    height: 80,
    borderRadius: 40,
    marginBottom: theme.spacing.md,
  },
  avatarPlaceholder: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: theme.colors.secondary,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: theme.spacing.md,
  },
  avatarInitial: {
    fontSize: 32,
    fontWeight: "700",
    color: theme.colors.primary,
  },
  heroName: {
    ...theme.typography.h2,
    color: theme.colors.foreground,
  },
  heroEmail: {
    ...theme.typography.body,
    color: theme.colors.mutedForeground,
    marginTop: 2,
    textAlign: "center",
  },
  roleBadge: {
    marginTop: theme.spacing.sm,
    backgroundColor: theme.colors.accentLight,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: 4,
    borderRadius: theme.radius.full,
  },
  roleText: {
    ...theme.typography.caption,
    color: theme.colors.accent,
    fontWeight: "700",
  },
  loginBtn: {
    alignSelf: "stretch",
    marginTop: theme.spacing.lg,
    backgroundColor: theme.colors.primary,
    paddingHorizontal: theme.spacing.xl,
    paddingVertical: 12,
    borderRadius: theme.radius.md,
  },
  loginBtnText: {
    ...theme.typography.bodyLarge,
    textAlign: "center",
    color: theme.colors.surface,
    fontWeight: "700",
  },
  groupTitle: {
    ...theme.typography.caption,
    color: theme.colors.mutedForeground,
    fontWeight: "700",
    textTransform: "uppercase",
    marginBottom: theme.spacing.xs,
    marginLeft: 4,
  },
  menuGroup: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radius.lg,
    marginBottom: theme.spacing.lg,
    ...theme.shadows.card,
  },
  menuItem: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: theme.spacing.lg,
    paddingVertical: 14,
  },
  menuItemBorder: {
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
  },
  menuLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: theme.spacing.md,
  },
  menuLabel: {
    ...theme.typography.bodyLarge,
    color: theme.colors.foreground,
  },
  logoutBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: theme.spacing.sm,
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: theme.colors.danger,
    borderRadius: theme.radius.md,
    paddingVertical: 14,
  },
  logoutText: {
    ...theme.typography.bodyLarge,
    color: theme.colors.danger,
    fontWeight: "700",
  },
});
