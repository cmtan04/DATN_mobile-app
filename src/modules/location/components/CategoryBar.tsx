import React from "react";
import {
  ScrollView,
  TouchableOpacity,
  Text,
  StyleSheet,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { theme } from "@/app/theme";
import { LocationType } from "../types";

interface CategoryBarProps {
  categories: LocationType[];
  selectedId?: number;
  onSelectCategory: (id?: number) => void;
}

const getCategoryIcon = (
  code: string
): keyof typeof Ionicons.glyphMap => {
  switch (code?.toUpperCase()) {
    case "ALL":
      return "grid-outline";
    case "GUESTHOUSE":
      return "moon-outline";
    case "HOUSE":
      return "key-outline";
    case "RESORT":
      return "sunny-outline";
    case "HOMESTAY":
      return "home-outline";
    case "VILLA":
      return "business-outline";
    case "HOTEL":
      return "bed-outline";
    case "CAMPING":
      return "bonfire-outline";
    case "BEACH":
      return "water-outline";
    default:
      return "location-outline";
  }
};

export const CategoryBar: React.FC<CategoryBarProps> = ({
  categories,
  selectedId,
  onSelectCategory,
}) => {
  const allCategories = [{ id: 0, name: "Tất cả", code: "ALL" }, ...categories];

  return (
    <View style={styles.wrapper}>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.container}
      >
        {allCategories.map((cat) => {
          const isSelected =
            (cat.id === 0 && !selectedId) || cat.id === selectedId;

          return (
            <TouchableOpacity
              key={cat.id}
              activeOpacity={0.8}
              onPress={() => onSelectCategory(cat.id === 0 ? undefined : cat.id)}
              style={[
                styles.categoryItem,
                isSelected && styles.categoryItemActive,
              ]}
            >
              <View
                style={[
                  styles.iconWrapper,
                  isSelected && styles.iconWrapperActive,
                ]}
              >
                <Ionicons
                  name={getCategoryIcon(cat.code)}
                  size={20}
                  color={isSelected ? "#ffffff" : theme.colors.foreground}
                />
              </View>
              <Text
                style={[
                  styles.categoryText,
                  isSelected && styles.categoryTextActive,
                ]}
              >
                {cat.name}
              </Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  wrapper: {
    marginVertical: theme.spacing.sm,
  },
  container: {
    paddingHorizontal: theme.spacing.lg,
    gap: theme.spacing.md,
  },
  categoryItem: {
    alignItems: "center",
    paddingVertical: theme.spacing.xs,
  },
  categoryItemActive: {},
  iconWrapper: {
    width: 48,
    height: 48,
    borderRadius: theme.radius.full,
    backgroundColor: theme.colors.surface,
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 1,
    borderColor: theme.colors.border,
    marginBottom: 6,
    ...theme.shadows.card,
  },
  iconWrapperActive: {
    backgroundColor: theme.colors.primary,
    borderColor: theme.colors.primary,
  },
  categoryText: {
    fontSize: 12,
    fontWeight: "500",
    color: theme.colors.mutedForeground,
  },
  categoryTextActive: {
    color: theme.colors.primary,
    fontWeight: "700",
  },
});
