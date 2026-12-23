import React from "react";
import { StyleProp, StyleSheet, Text, TouchableOpacity, ViewStyle } from "react-native";
import { theme } from "@/app/theme";
import {
  FEW_ROOMS_COLOR,
  isFewRooms,
  roomCountLabel,
  roomCountSpoken,
} from "@/modules/booking/utils/availabilitySelection";

interface RoomCountCellProps {
  testID: string;
  /** Small text above, e.g. the weekday. */
  caption?: string;
  text: string;
  /** Full date or time for screen readers. */
  spokenText: string;
  count: number | null | undefined;
  /** Where it sits in the picked range; "end" is the check-out day. */
  position?: "start" | "middle" | "end";
  isPast?: boolean;
  disabled?: boolean;
  onPress: () => void;
  style?: StyleProp<ViewStyle>;
}

export const RoomCountCell: React.FC<RoomCountCellProps> = ({
  testID,
  caption,
  text,
  spokenText,
  count,
  position,
  isPast = false,
  disabled = false,
  onPress,
  style,
}) => {
  const isStart = position === "start";
  const isSoldOut = isPast || count === 0;
  return (
    <TouchableOpacity
      testID={testID}
      accessibilityRole="button"
      accessibilityLabel={`${spokenText}, ${isPast ? "đã qua" : roomCountSpoken(count)}`}
      accessibilityState={{ disabled, selected: Boolean(position) }}
      disabled={disabled}
      onPress={onPress}
      style={[styles.cell, position && styles[position], style]}
    >
      {caption && (
        <Text style={[styles.small, isStart && styles.onStart]}>{caption}</Text>
      )}
      <Text
        style={[
          styles.text,
          isSoldOut && styles.soldOut,
          isStart && styles.onStart,
        ]}
      >
        {text}
      </Text>
      <Text
        style={[
          styles.small,
          isFewRooms(count) && styles.few,
          isStart && styles.onStart,
        ]}
      >
        {isPast ? "Đã qua" : roomCountLabel(count)}
      </Text>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  cell: {
    minHeight: 48,
    paddingVertical: theme.spacing.sm,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: theme.radius.md,
    // Same width in every state, so nothing moves when picked
    borderWidth: 1.5,
    borderColor: theme.colors.border,
    backgroundColor: theme.colors.surface,
  },
  start: {
    borderColor: theme.colors.primary,
    backgroundColor: theme.colors.primary,
  },
  middle: { backgroundColor: theme.colors.secondary },
  end: { borderColor: theme.colors.primary },
  text: {
    ...theme.typography.h3,
    fontVariant: ["tabular-nums"],
    color: theme.colors.foreground,
  },
  small: {
    ...theme.typography.caption,
    fontVariant: ["tabular-nums"],
    color: theme.colors.mutedForeground,
  },
  soldOut: {
    color: theme.colors.mutedForeground,
    textDecorationLine: "line-through",
  },
  few: { color: FEW_ROOMS_COLOR, fontWeight: "600" },
  onStart: { color: theme.colors.surface },
});
