import React from "react";
import { View, Text, StyleSheet } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { theme } from "@/app/theme";
import { LocationServiceItem } from "../types";

interface AmenitiesGridProps {
  services?: LocationServiceItem[];
}

const getAmenityIcon = (name: string): keyof typeof Ionicons.glyphMap => {
  const lower = name.toLowerCase();
  if (lower.includes("wifi")) return "wifi-outline";
  if (lower.includes("bếp") || lower.includes("nấu")) return "restaurant-outline";
  if (lower.includes("bbq") || lower.includes("nướng")) return "flame-outline";
  if (lower.includes("xe") || lower.includes("đỗ")) return "car-outline";
  if (lower.includes("điều hòa") || lower.includes("lạnh")) return "snow-outline";
  if (lower.includes("sưởi") || lower.includes("ấm")) return "sunny-outline";
  if (lower.includes("bơi") || lower.includes("hồ")) return "water-outline";
  if (lower.includes("ban công") || lower.includes("view")) return "eye-outline";
  if (lower.includes("giặt") || lower.includes("sấy")) return "shirt-outline";
  return "checkmark-circle-outline";
};

export const AmenitiesGrid: React.FC<AmenitiesGridProps> = ({
  services = [],
}) => {
  if (services.length === 0) {
    return (
      <Text style={styles.emptyText}>Chưa có thông tin tiện nghi cụ thể</Text>
    );
  }

  return (
    <View style={styles.grid}>
      {services.map((item, index) => (
        <View key={`${item.name}-${index}`} style={styles.item}>
          <View style={styles.iconBox}>
            <Ionicons
              name={getAmenityIcon(item.name)}
              size={18}
              color={theme.colors.primary}
            />
          </View>
          <Text style={styles.itemText} numberOfLines={1}>
            {item.name}
          </Text>
        </View>
      ))}
    </View>
  );
};

const styles = StyleSheet.create({
  grid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: theme.spacing.md,
  },
  item: {
    width: "47%",
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: theme.colors.surface,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.sm,
    borderRadius: theme.radius.md,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  iconBox: {
    marginRight: 8,
  },
  itemText: {
    fontSize: 13,
    color: theme.colors.foreground,
    fontWeight: "500",
    flex: 1,
  },
  emptyText: {
    fontSize: 13,
    color: theme.colors.mutedForeground,
    fontStyle: "italic",
  },
});
