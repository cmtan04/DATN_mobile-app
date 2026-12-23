import React, { useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { theme } from "@/app/theme";
import { DateRangeModal } from "@/modules/booking/components/DateRangeModal";
import {
  useAvailableRooms,
  useNightCounts,
  useRoomCounts,
} from "@/modules/booking/hooks/useBookingQueries";
import {
  CLOSING_HOUR,
  hourCounts,
  HourSelection,
  nextDay,
  NightSelection,
  OPENING_HOUR,
  pickHour,
  pickNight,
  RoomCounts,
} from "@/modules/booking/utils/availabilitySelection";
import {
  addDays,
  calculateNights,
  formatDateDisplay,
  formatVnd,
  parseLocalDate,
  toApiDateString,
} from "@/modules/booking/utils/bookingUtils";
import { BookingType, GetAvailableRoomsRequest } from "@/shared/types/booking";
import { extractApiErrorMessage } from "@/shared/utils/apiError";
import { RoomCountCell } from "./RoomCountCell";

export interface BookingPrefillParams {
  bookingType: BookingType;
  startDate?: string;
  endDate?: string;
  startTime?: string;
  endTime?: string;
  roomCount: number;
}

export interface AvailabilityCheckerCardProps {
  locationId: number;
  nightlyPrice?: number | null;
  hourlyPrice?: number | null;
  minHours?: number;
  isOwner?: boolean;
  onProceedBooking: (prefill: BookingPrefillParams) => void;
}

const STRIP_DAYS = 14;
const DAY_WIDTH = 64;
const DAY_GAP = 8;
const WEEKDAYS = ["CN", "T2", "T3", "T4", "T5", "T6", "T7"];
const HOURS = Array.from(
  { length: CLOSING_HOUR - OPENING_HOUR },
  (_, index) => OPENING_HOUR + index
);

const formatHour = (hour: number) => `${String(hour).padStart(2, "0")}:00`;

const monthOf = (day: string) => parseLocalDate(day).getMonth() + 1;

const daysFrom = (start: string, count: number): string[] =>
  Array.from({ length: count }, (_, index) =>
    toApiDateString(addDays(parseLocalDate(start), index))
  );

const buildIsoWindow = (
  baseDateStr: string,
  startHour: number,
  durationHours: number
): { startTime: string; endTime: string } => {
  const baseDate = parseLocalDate(baseDateStr);
  const start = new Date(
    baseDate.getFullYear(),
    baseDate.getMonth(),
    baseDate.getDate(),
    startHour,
    0,
    0,
    0
  );
  const end = new Date(start.getTime() + durationHours * 60 * 60 * 1000);
  return {
    startTime: start.toISOString(),
    endTime: end.toISOString(),
  };
};

export const AvailabilityCheckerCard: React.FC<
  AvailabilityCheckerCardProps
> = ({
  locationId,
  nightlyPrice,
  hourlyPrice,
  minHours,
  isOwner = false,
  onProceedBooking,
}) => {
  const hasHourlyOption = typeof hourlyPrice === "number" && hourlyPrice > 0;
  const hasNightlyOption = !hasHourlyOption || Number(nightlyPrice) > 0;
  const shortestStay = Math.max(1, Math.ceil(minHours ?? 1));

  const [wantedType, setWantedType] = useState<BookingType>("NIGHTLY");
  const bookingType: BookingType =
    hasHourlyOption && (wantedType === "HOURLY" || !hasNightlyOption)
      ? "HOURLY"
      : "NIGHTLY";
  const isHourly = bookingType === "HOURLY";
  const now = new Date();
  const today = toApiDateString(now);

  const [nights, setNights] = useState<NightSelection>({ start: "", end: "" });
  const [stripStart, setStripStart] = useState(today);
  const [hourDate, setHourDate] = useState(() =>
    now.getHours() + shortestStay >= CLOSING_HOUR ? nextDay(today) : today
  );
  const [hours, setHours] = useState<HourSelection | null>(null);
  const [roomCount, setRoomCount] = useState(1);
  const [dateModalVisible, setDateModalVisible] = useState(false);
  const strip = useRef<ScrollView>(null);

  const firstDay = stripStart > today ? stripStart : today;
  const stripDays = daysFrom(firstDay, STRIP_DAYS);
  const stripMonths = new Set([firstDay, stripDays[STRIP_DAYS - 1]].map(monthOf));
  const nightCounts = useNightCounts(locationId, isHourly ? [] : stripDays);

  const isPastHour = (hour: number) =>
    Date.parse(buildIsoWindow(hourDate, hour, 1).startTime) < now.getTime();
  const windowStarts = isHourly
    ? HOURS.filter((hour) => hour + shortestStay <= CLOSING_HOUR && !isPastHour(hour))
    : [];
  const windowCounts = useRoomCounts(
    windowStarts.map((hour) => ({
      locationId,
      bookingType: "HOURLY",
      ...buildIsoWindow(hourDate, hour, shortestStay),
    }))
  );
  // Windows that already began cannot be booked
  const windows: RoomCounts = Object.fromEntries(HOURS.map((hour) => [hour, 0]));
  windowStarts.forEach((hour, index) => {
    windows[hour] = windowCounts[index];
  });
  const roomsByHour = hourCounts(windows, shortestStay);

  const endDate = nights.end || (nights.start && nextDay(nights.start));
  const period: Omit<GetAvailableRoomsRequest, "locationId" | "roomCount"> = isHourly
    ? {
        bookingType: "HOURLY",
        ...(hours && buildIsoWindow(hourDate, hours.start, hours.end - hours.start)),
      }
    : { bookingType: "NIGHTLY", startDate: nights.start, endDate };
  const isPicked = isHourly ? Boolean(hours) : Boolean(nights.start);

  const quoteQuery = useAvailableRooms(
    { locationId, ...period, roomCount },
    isPicked,
    30_000
  );
  // A cached quote is not shown while it is checked again, or when that fails
  const quote =
    quoteQuery.isFetching || quoteQuery.isError ? undefined : quoteQuery.data;
  const freeRooms = quote?.availableRooms ?? 0;

  useEffect(() => {
    if (freeRooms > 0 && roomCount > freeRooms) setRoomCount(freeRooms);
  }, [freeRooms, roomCount]);

  const canAddRoom = !quote || roomCount < freeRooms;
  const canProceed = !isOwner && freeRooms >= roomCount;

  const handleBookPress = () => {
    if (!canProceed) return;
    onProceedBooking({ ...period, bookingType, roomCount });
  };

  const handleConfirmDates = (start: string, end: string) => {
    if (isHourly) {
      setHourDate(start);
      setHours(null);
      return;
    }
    setNights({ start, end });
    const index = daysFrom(today, STRIP_DAYS).indexOf(start);
    setStripStart(index < 0 ? start : today);
    strip.current?.scrollTo({
      x: Math.max(0, index) * (DAY_WIDTH + DAY_GAP),
      animated: false,
    });
  };

  const nightPosition = (day: string) => {
    if (day === nights.start) return "start";
    if (day === nights.end) return "end";
    return day > nights.start && day < nights.end ? "middle" : undefined;
  };
  const hourPosition = (hour: number) => {
    if (!hours || hour < hours.start || hour >= hours.end) return undefined;
    return hour === hours.start ? "start" : "middle";
  };

  const hint = isHourly
    ? shortestStay > CLOSING_HOUR - OPENING_HOUR
      ? `Chỗ này thuê tối thiểu ${shortestStay} giờ, dài hơn khung 07:00–23:00 nên chưa đặt được trên ứng dụng.`
      : !hours
      ? `Chạm giờ bắt đầu, tối thiểu ${shortestStay} giờ.`
      : hours.isOpen
        ? "Chạm giờ cuối để thuê lâu hơn."
        : "Chạm một giờ để chọn lại."
    : !nights.start
      ? "Chạm ngày nhận phòng."
      : !nights.end
        ? "Chạm ngày trả phòng, hoặc đặt luôn 1 đêm."
        : "Chạm một ngày để chọn lại.";

  const periodText = isHourly
    ? hours &&
      `${formatHour(hours.start)} → ${formatHour(hours.end)} (${hours.end - hours.start} giờ)`
    : nights.start &&
      `${formatDateDisplay(nights.start)} → ${formatDateDisplay(endDate)} (${calculateNights(nights.start, endDate)} đêm)`;

  return (
    <View style={styles.card}>
      <Text style={styles.sectionTitle}>{isHourly ? "Chọn giờ còn phòng" : "Chọn ngày còn phòng"}</Text>

      {/* Mode Switch */}
      <View style={styles.modeRow}>
        <TouchableOpacity
          testID="availability-mode-nightly"
          disabled={!hasNightlyOption}
          accessibilityState={{ disabled: !hasNightlyOption }}
          onPress={() => setWantedType("NIGHTLY")}
          style={[
            styles.modeTab,
            bookingType === "NIGHTLY" && styles.modeTabActive,
            !hasNightlyOption && styles.modeTabDisabled,
          ]}
        >
          <Text
            style={[
              styles.modeText,
              bookingType === "NIGHTLY" && styles.modeTextActive,
              !hasNightlyOption && styles.modeTextDisabled,
            ]}
          >
            Theo đêm
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          testID="availability-mode-hourly"
          disabled={!hasHourlyOption}
          accessibilityState={{ disabled: !hasHourlyOption }}
          onPress={() => setWantedType("HOURLY")}
          style={[
            styles.modeTab,
            bookingType === "HOURLY" && styles.modeTabActive,
            !hasHourlyOption && styles.modeTabDisabled,
          ]}
        >
          <Text
            style={[
              styles.modeText,
              bookingType === "HOURLY" && styles.modeTextActive,
              !hasHourlyOption && styles.modeTextDisabled,
            ]}
          >
            Theo giờ
          </Text>
        </TouchableOpacity>
      </View>

      <View style={styles.dateRow}>
        <Text style={styles.dateText}>
          {isHourly
            ? `${WEEKDAYS[parseLocalDate(hourDate).getDay()]}, ${formatDateDisplay(hourDate)}`
            : `Tháng ${[...stripMonths].join(" – ")}`}
        </Text>
        <TouchableOpacity
          testID="availability-date-btn"
          accessibilityRole="button"
          onPress={() => setDateModalVisible(true)}
          style={styles.dateButton}
        >
          <Ionicons name="calendar-outline" size={16} color={theme.colors.primary} />
          <Text style={styles.dateButtonText}>
            {isHourly ? "Đổi ngày" : "Xem cả tháng"}
          </Text>
        </TouchableOpacity>
      </View>

      {isHourly ? (
        <View style={styles.hourGrid}>
          {HOURS.map((hour) => (
            <RoomCountCell
              key={hour}
              testID={`hour-${hour}`}
              text={formatHour(hour)}
              spokenText={formatHour(hour)}
              count={roomsByHour[hour]}
              isPast={isPastHour(hour)}
              position={hourPosition(hour)}
              disabled={pickHour(hours, hour, windows, shortestStay) === hours}
              onPress={() => setHours(pickHour(hours, hour, windows, shortestStay))}
              style={styles.hourCell}
            />
          ))}
        </View>
      ) : (
        <ScrollView
          ref={strip}
          horizontal
          showsHorizontalScrollIndicator={false}
          style={styles.strip}
          contentContainerStyle={styles.stripContent}
        >
          {stripDays.map((day) => {
            const date = parseLocalDate(day);
            return (
              <RoomCountCell
                key={day}
                testID={`day-${day}`}
                caption={day === today ? "Hôm nay" : WEEKDAYS[date.getDay()]}
                text={
                  date.getDate() === 1 && day !== firstDay
                    ? `1/${date.getMonth() + 1}`
                    : String(date.getDate())
                }
                spokenText={formatDateDisplay(day)}
                count={nightCounts[day]}
                position={nightPosition(day)}
                disabled={pickNight(nights, day, nightCounts) === nights}
                onPress={() => setNights(pickNight(nights, day, nightCounts))}
                style={styles.dayCell}
              />
            );
          })}
        </ScrollView>
      )}
      <Text style={styles.hint}>{hint}</Text>

      {/* Room Count Stepper */}
      <View style={styles.roomRow}>
        <Text style={styles.roomLabel}>Số lượng phòng</Text>
        <View style={styles.stepperControls}>
          <TouchableOpacity
            accessibilityRole="button"
            accessibilityLabel="Giảm số phòng"
            hitSlop={6}
            testID="availability-room-minus"
            onPress={() => setRoomCount(Math.max(1, roomCount - 1))}
            style={styles.stepperBtn}
          >
            <Ionicons name="remove" size={16} color={theme.colors.foreground} />
          </TouchableOpacity>
          <Text testID="availability-room-value" style={styles.stepperValue}>
            {roomCount}
          </Text>
          <TouchableOpacity
            accessibilityRole="button"
            accessibilityLabel="Tăng số phòng"
            hitSlop={6}
            testID="availability-room-plus"
            disabled={!canAddRoom}
            accessibilityState={{ disabled: !canAddRoom }}
            onPress={() => setRoomCount(roomCount + 1)}
            style={styles.stepperBtn}
          >
            <Ionicons
              name="add"
              size={16}
              color={canAddRoom ? theme.colors.foreground : theme.colors.mutedForeground}
            />
          </TouchableOpacity>
        </View>
      </View>

      {quoteQuery.isError && !quoteQuery.isFetching ? (
        <View style={styles.errorBanner}>
          <Text style={styles.errorText}>
            {extractApiErrorMessage(
              quoteQuery.error,
              "Không thể kiểm tra phòng trống lúc này."
            )}
          </Text>
          <TouchableOpacity
            accessibilityRole="button"
            onPress={() => void quoteQuery.refetch()}
            style={styles.retryButton}
          >
            <Text style={styles.dateButtonText}>Thử lại</Text>
          </TouchableOpacity>
        </View>
      ) : null}

      <View style={styles.quoteRow}>
        <View style={styles.quoteInfo} accessibilityLiveRegion="polite">
          <Text style={styles.quoteText}>{periodText || "Chưa chọn thời gian"}</Text>
          {isPicked && quoteQuery.isFetching && (
            <ActivityIndicator
              size="small"
              color={theme.colors.primary}
              style={styles.quoteLoading}
            />
          )}
          {quote && freeRooms === 0 && (
            <Text style={styles.soldOutText}>Hết phòng trong thời gian này</Text>
          )}
          {quote && freeRooms > 0 && (
            <>
              <Text style={styles.quoteTotal}>{formatVnd(quote.estimatedTotal ?? 0)}</Text>
              <Text style={styles.quoteText}>
                Cọc 15%:{" "}
                {formatVnd(
                  quote.depositAmount ?? Math.round((quote.estimatedTotal ?? 0) * 0.15)
                )}
              </Text>
              <Text style={styles.quoteText}>{`Còn ${freeRooms} phòng cho cả kỳ`}</Text>
            </>
          )}
        </View>
        <TouchableOpacity
          testID="availability-book-btn"
          accessibilityRole="button"
          activeOpacity={0.85}
          disabled={!canProceed}
          accessibilityState={{ disabled: !canProceed }}
          onPress={handleBookPress}
          style={[styles.bookCta, !canProceed && styles.bookCtaDisabled]}
        >
          <Text
            style={[styles.bookCtaText, !canProceed && styles.bookCtaTextDisabled]}
          >
            Đặt phòng
          </Text>
        </TouchableOpacity>
      </View>

      <DateRangeModal
        visible={dateModalVisible}
        singleDay={isHourly}
        locationId={isHourly ? undefined : locationId}
        initialStartDate={isHourly ? hourDate : nights.start}
        initialEndDate={isHourly ? nextDay(hourDate) : nights.end}
        onClose={() => setDateModalVisible(false)}
        onConfirm={handleConfirmDates}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    backgroundColor: theme.colors.surface,
    padding: theme.spacing.lg,
    marginTop: theme.spacing.sm,
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: theme.colors.border,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: "700",
    color: theme.colors.foreground,
    marginBottom: theme.spacing.md,
  },
  modeRow: {
    flexDirection: "row",
    gap: 8,
    marginBottom: theme.spacing.md,
  },
  modeTab: {
    minHeight: 44,
    justifyContent: "center",
    flex: 1,
    paddingVertical: 10,
    borderRadius: theme.radius.md,
    backgroundColor: theme.colors.secondary,
    alignItems: "center",
  },
  modeTabActive: {
    backgroundColor: theme.colors.primary,
  },
  modeTabDisabled: {
    backgroundColor: theme.colors.background,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  modeText: {
    fontSize: 13,
    fontWeight: "700",
    color: theme.colors.foreground,
  },
  modeTextActive: {
    color: "#ffffff",
  },
  modeTextDisabled: {
    color: theme.colors.mutedForeground,
  },
  dateRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  dateText: {
    fontSize: 14,
    fontWeight: "600",
    color: theme.colors.foreground,
  },
  dateButton: {
    minHeight: 44,
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  dateButtonText: {
    fontSize: 14,
    fontWeight: "600",
    color: theme.colors.primary,
  },
  strip: { marginHorizontal: -theme.spacing.lg },
  stripContent: { paddingHorizontal: theme.spacing.lg, gap: DAY_GAP },
  dayCell: { width: DAY_WIDTH },
  hourGrid: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  hourCell: { flexBasis: "22%", flexGrow: 1 },
  hint: {
    marginTop: theme.spacing.sm,
    marginBottom: theme.spacing.md,
    fontSize: 13,
    color: theme.colors.mutedForeground,
  },
  roomRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: theme.spacing.md,
  },
  roomLabel: {
    fontSize: 14,
    fontWeight: "600",
    color: theme.colors.foreground,
  },
  stepperControls: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  stepperBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: theme.colors.secondary,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  stepperValue: {
    minWidth: 20,
    textAlign: "center",
    fontSize: 15,
    fontWeight: "700",
    color: theme.colors.foreground,
  },
  errorBanner: {
    marginBottom: theme.spacing.md,
    padding: 10,
    borderRadius: theme.radius.md,
    backgroundColor: "#fef2f2",
  },
  errorText: {
    color: theme.colors.danger,
    fontSize: 13,
    fontWeight: "600",
  },
  retryButton: { minHeight: 44, justifyContent: "center", alignSelf: "flex-start" },
  quoteRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: theme.spacing.md,
    paddingTop: theme.spacing.md,
    borderTopWidth: 1,
    borderColor: theme.colors.border,
  },
  quoteInfo: { flex: 1 },
  quoteLoading: { alignSelf: "flex-start", marginTop: 4 },
  quoteText: {
    fontSize: 13,
    lineHeight: 18,
    fontVariant: ["tabular-nums"],
    color: theme.colors.mutedForeground,
  },
  quoteTotal: {
    ...theme.typography.h3,
    fontSize: 18,
    fontVariant: ["tabular-nums"],
    color: theme.colors.foreground,
  },
  soldOutText: { fontSize: 14, fontWeight: "600", color: theme.colors.danger },
  bookCta: {
    minHeight: 48,
    justifyContent: "center",
    backgroundColor: theme.colors.primary,
    paddingHorizontal: theme.spacing.xl,
    borderRadius: theme.radius.md,
    alignItems: "center",
  },
  bookCtaDisabled: {
    backgroundColor: theme.colors.muted,
  },
  bookCtaTextDisabled: {
    color: theme.colors.mutedForeground,
  },
  bookCtaText: {
    color: "#ffffff",
    fontSize: 14,
    fontWeight: "700",
  },
});
