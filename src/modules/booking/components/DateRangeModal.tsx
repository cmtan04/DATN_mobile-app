import React, { useMemo, useState } from "react";
import {
  Modal,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { theme } from "@/app/theme";
import {
  addDays,
  calculateNights,
  formatDateDisplay,
  parseLocalDate,
  toApiDateString,
} from "../utils/bookingUtils";

interface DateRangeModalProps {
  visible: boolean;
  initialStartDate: string;
  initialEndDate: string;
  /** Pick one day instead of a stay; the end is then the next day. */
  singleDay?: boolean;
  onClose: () => void;
  onConfirm: (startDate: string, endDate: string) => void;
}

const WEEKDAYS = ["CN", "T2", "T3", "T4", "T5", "T6", "T7"];

/** Mounted on each opening, so it always starts from the current dates. */
export const DateRangeModal: React.FC<DateRangeModalProps> = (props) =>
  props.visible ? <DateRangeSheet {...props} /> : null;

const DateRangeSheet: React.FC<DateRangeModalProps> = ({
  visible,
  initialStartDate,
  initialEndDate,
  singleDay = false,
  onClose,
  onConfirm,
}) => {
  const todayStr = useMemo(() => toApiDateString(new Date()), []);
  const [viewMonth, setViewMonth] = useState<Date>(() => {
    const start = parseLocalDate(initialStartDate);
    return new Date(start.getFullYear(), start.getMonth(), 1);
  });
  const [startDate, setStartDate] = useState(initialStartDate);
  const [endDate, setEndDate] = useState(initialEndDate);

  const daysInGrid = useMemo(() => {
    const year = viewMonth.getFullYear();
    const month = viewMonth.getMonth();
    const firstDay = new Date(year, month, 1).getDay();
    const totalDays = new Date(year, month + 1, 0).getDate();

    const cells: Array<{ dateStr: string; day: number } | null> = [];
    for (let i = 0; i < firstDay; i++) cells.push(null);
    for (let d = 1; d <= totalDays; d++) {
      cells.push({
        dateStr: toApiDateString(new Date(year, month, d)),
        day: d,
      });
    }
    return cells;
  }, [viewMonth]);

  const handleSelectDay = (dateStr: string) => {
    if (dateStr < todayStr) return;

    if (singleDay || !startDate || (startDate && endDate)) {
      setStartDate(dateStr);
      setEndDate("");
      return;
    }

    if (dateStr <= startDate) {
      setStartDate(dateStr);
      setEndDate("");
      return;
    }

    setEndDate(dateStr);
  };

  const effectiveEnd =
    endDate || (startDate ? toApiDateString(addDays(new Date(startDate), 1)) : "");
  const nights = startDate && effectiveEnd ? calculateNights(startDate, effectiveEnd) : 0;

  const handleApply = () => {
    if (!startDate) return;
    const finalEnd =
      (!singleDay && endDate) || toApiDateString(addDays(new Date(startDate), 1));
    onConfirm(startDate, finalEnd);
    onClose();
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent
      onRequestClose={onClose}
    >
      <View style={styles.overlay}>
        <SafeAreaView style={styles.sheet} edges={["bottom"]}>
          <View style={styles.header}>
            <Text style={styles.title}>
              {singleDay ? "Chọn ngày thuê" : "Chọn ngày nhận & trả phòng"}
            </Text>
            <TouchableOpacity
              testID="date-range-close"
              accessibilityLabel="Đóng"
              onPress={onClose}
              hitSlop={10}
            >
              <Ionicons name="close" size={24} color={theme.colors.foreground} />
            </TouchableOpacity>
          </View>

          {!singleDay && (
            <View style={styles.summaryRow}>
              <View style={styles.summaryBox}>
                <Text style={styles.summaryLabel}>Nhận phòng</Text>
                <Text style={styles.summaryValue}>{formatDateDisplay(startDate)}</Text>
              </View>
              <Ionicons name="arrow-forward" size={18} color={theme.colors.mutedForeground} />
              <View style={styles.summaryBox}>
                <Text style={styles.summaryLabel}>Trả phòng</Text>
                <Text style={styles.summaryValue}>
                  {endDate ? formatDateDisplay(endDate) : "Chọn ngày"}
                </Text>
              </View>
            </View>
          )}

          <View style={styles.monthNav}>
            <TouchableOpacity
              accessibilityRole="button"
              accessibilityLabel="Tháng trước"
              hitSlop={8}
              onPress={() =>
                setViewMonth(
                  new Date(viewMonth.getFullYear(), viewMonth.getMonth() - 1, 1)
                )
              }
              style={styles.navBtn}
            >
              <Ionicons name="chevron-back" size={20} color={theme.colors.foreground} />
            </TouchableOpacity>
            <Text style={styles.monthLabel}>
              Tháng {viewMonth.getMonth() + 1} / {viewMonth.getFullYear()}
            </Text>
            <TouchableOpacity
              accessibilityRole="button"
              accessibilityLabel="Tháng sau"
              hitSlop={8}
              onPress={() =>
                setViewMonth(
                  new Date(viewMonth.getFullYear(), viewMonth.getMonth() + 1, 1)
                )
              }
              style={styles.navBtn}
            >
              <Ionicons name="chevron-forward" size={20} color={theme.colors.foreground} />
            </TouchableOpacity>
          </View>

          <View style={styles.weekRow}>
            {WEEKDAYS.map((w) => (
              <Text key={w} style={styles.weekText}>
                {w}
              </Text>
            ))}
          </View>

          <View style={styles.grid}>
            {daysInGrid.map((cell, idx) => {
              if (!cell) {
                return <View key={`empty-${idx}`} style={styles.dayCell} />;
              }
              const isPast = cell.dateStr < todayStr;
              const isStart = cell.dateStr === startDate;
              const isEnd = !singleDay && cell.dateStr === endDate;
              const isInRange =
                !singleDay &&
                Boolean(startDate && endDate) &&
                cell.dateStr > startDate &&
                cell.dateStr < endDate;

              return (
                <TouchableOpacity
                  accessibilityRole="button"
                  accessibilityLabel={formatDateDisplay(cell.dateStr)}
                  accessibilityState={{
                    disabled: isPast,
                    selected: isStart || isEnd || isInRange,
                  }}
                  key={cell.dateStr}
                  disabled={isPast}
                  onPress={() => handleSelectDay(cell.dateStr)}
                  style={[
                    styles.dayCell,
                    isInRange && styles.dayInRange,
                    (isStart || isEnd) && styles.daySelected,
                  ]}
                >
                  <Text
                    style={[
                      styles.dayText,
                      isPast && styles.dayPast,
                      (isStart || isEnd) && styles.daySelectedText,
                    ]}
                  >
                    {cell.day}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          <TouchableOpacity
            style={[styles.confirmBtn, !startDate && styles.confirmBtnDisabled]}
            disabled={!startDate}
            onPress={handleApply}
          >
            <Text style={styles.confirmBtnText}>
              {singleDay ? "Xác nhận" : `Xác nhận (${nights} đêm)`}
            </Text>
          </TouchableOpacity>
        </SafeAreaView>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.45)",
    justifyContent: "flex-end",
  },
  sheet: {
    backgroundColor: theme.colors.surface,
    borderTopLeftRadius: theme.radius.xl,
    borderTopRightRadius: theme.radius.xl,
    padding: theme.spacing.lg,
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: theme.spacing.md,
  },
  title: {
    ...theme.typography.h3,
    color: theme.colors.foreground,
  },
  summaryRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: theme.colors.background,
    borderRadius: theme.radius.md,
    padding: theme.spacing.md,
    marginBottom: theme.spacing.md,
  },
  summaryBox: {
    flex: 1,
    alignItems: "center",
  },
  summaryLabel: {
    ...theme.typography.caption,
    color: theme.colors.mutedForeground,
  },
  summaryValue: {
    ...theme.typography.bodyLarge,
    color: theme.colors.foreground,
    marginTop: 2,
  },
  monthNav: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: theme.spacing.sm,
  },
  navBtn: {
    padding: theme.spacing.xs,
  },
  monthLabel: {
    ...theme.typography.bodyLarge,
    color: theme.colors.foreground,
  },
  weekRow: {
    flexDirection: "row",
    marginBottom: theme.spacing.xs,
  },
  weekText: {
    width: "14.28%",
    textAlign: "center",
    ...theme.typography.caption,
    color: theme.colors.mutedForeground,
    fontWeight: "600",
  },
  grid: {
    flexDirection: "row",
    flexWrap: "wrap",
    marginBottom: theme.spacing.lg,
  },
  dayCell: {
    width: "14.28%",
    height: 44,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: theme.radius.sm,
  },
  daySelected: {
    backgroundColor: theme.colors.primary,
  },
  dayInRange: {
    backgroundColor: theme.colors.secondary,
  },
  dayText: {
    ...theme.typography.body,
    color: theme.colors.foreground,
  },
  dayPast: {
    color: "#c4c4c4",
  },
  daySelectedText: {
    color: theme.colors.surface,
    fontWeight: "700",
  },
  confirmBtn: {
    backgroundColor: theme.colors.primary,
    borderRadius: theme.radius.md,
    paddingVertical: 14,
    alignItems: "center",
  },
  confirmBtnDisabled: {
    opacity: 0.5,
  },
  confirmBtnText: {
    ...theme.typography.bodyLarge,
    color: theme.colors.surface,
    fontWeight: "700",
  },
});
