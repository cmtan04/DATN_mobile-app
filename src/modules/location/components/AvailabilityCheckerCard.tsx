import React, { useMemo, useRef, useState } from "react";
import {
  ActivityIndicator,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { theme } from "@/app/theme";
import { bookingService } from "@/modules/booking/services/bookingService";
import { DateRangeModal } from "@/modules/booking/components/DateRangeModal";
import {
  addDays,
  formatDateDisplay,
  formatVnd,
  parseLocalDate,
  toApiDateString,
} from "@/modules/booking/utils/bookingUtils";
import {
  BookingType,
  GetAvailableRoomsRequest,
  GetAvailableRoomsResponse,
} from "@/shared/types/booking";
import { extractApiErrorMessage } from "@/shared/utils/apiError";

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

const HOUR_PRESETS = [9, 14, 18];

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
  const effectiveMinHours = Math.max(1, minHours ?? 1);

  const [wantedType, setWantedType] = useState<BookingType>("NIGHTLY");
  const bookingType: BookingType =
    hasHourlyOption && (wantedType === "HOURLY" || !hasNightlyOption)
      ? "HOURLY"
      : "NIGHTLY";
  const [startDate, setStartDate] = useState<string>(() =>
    toApiDateString(addDays(new Date(), 1))
  );
  const [endDate, setEndDate] = useState<string>(() =>
    toApiDateString(addDays(new Date(), 2))
  );
  const [startHour, setStartHour] = useState<number>(9);
  const [durationHours, setDurationHours] = useState<number>(
    Math.max(2, effectiveMinHours)
  );
  const [roomCount, setRoomCount] = useState<number>(1);
  const [dateModalVisible, setDateModalVisible] = useState<boolean>(false);

  const [isChecking, setIsChecking] = useState<boolean>(false);
  const [hasChecked, setHasChecked] = useState<boolean>(false);
  const [result, setResult] = useState<GetAvailableRoomsResponse | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const latestCheck = useRef(0);

  /** A quote only holds for the time it was asked for, even a late one. */
  const clearQuote = () => {
    latestCheck.current += 1;
    setIsChecking(false);
    setResult(null);
    setHasChecked(false);
    setErrorMessage(null);
  };

  const hourlyWindow = useMemo(
    () => buildIsoWindow(startDate, startHour, Math.max(effectiveMinHours, durationHours)),
    [startDate, startHour, effectiveMinHours, durationHours]
  );

  const buildRequest = (targetRoomCount: number): GetAvailableRoomsRequest => {
    if (bookingType === "HOURLY") {
      return {
        locationId,
        bookingType: "HOURLY",
        startTime: hourlyWindow.startTime,
        endTime: hourlyWindow.endTime,
        roomCount: targetRoomCount,
      };
    }

    return {
      locationId,
      bookingType: "NIGHTLY",
      startDate,
      endDate,
      roomCount: targetRoomCount,
    };
  };

  const runCheck = async (targetRoomCount: number) => {
    const check = ++latestCheck.current;
    setIsChecking(true);
    setErrorMessage(null);
    try {
      const response = await bookingService.getAvailableRooms(
        buildRequest(targetRoomCount)
      );
      if (check !== latestCheck.current) return;
      setHasChecked(true);
      setResult(response);
      if (response.availableRooms > 0 && targetRoomCount > response.availableRooms) {
        setRoomCount(response.availableRooms);
      }
    } catch (err) {
      if (check !== latestCheck.current) return;
      setHasChecked(true);
      setResult(null);
      setErrorMessage(
        extractApiErrorMessage(err, "Không thể kiểm tra phòng trống lúc này.")
      );
    } finally {
      if (check === latestCheck.current) setIsChecking(false);
    }
  };

  const handleSelectMode = (nextMode: BookingType) => {
    setWantedType(nextMode);
    clearQuote();
  };

  const handleChangeRoomCount = (delta: number) => {
    const nextRoomCount = Math.max(1, roomCount + delta);
    if (nextRoomCount === roomCount) return;
    setRoomCount(nextRoomCount);
    if (hasChecked || isChecking) {
      void runCheck(nextRoomCount);
    }
  };

  const canProceed =
    !isOwner && Boolean(result) && (result?.availableRooms ?? 0) > 0;

  const handleBookPress = () => {
    if (!canProceed) return;
    onProceedBooking({
      bookingType,
      startDate: bookingType === "NIGHTLY" ? startDate : undefined,
      endDate: bookingType === "NIGHTLY" ? endDate : undefined,
      startTime: bookingType === "HOURLY" ? hourlyWindow.startTime : undefined,
      endTime: bookingType === "HOURLY" ? hourlyWindow.endTime : undefined,
      roomCount,
    });
  };

  const unitLabel = result?.bookingType === "HOURLY" ? "giờ" : "đêm";
  const displayTotal = result?.estimatedTotal ?? 0;
  const displayDeposit =
    result?.depositAmount ?? Math.round(displayTotal * 0.15);

  return (
    <View style={styles.card}>
      <Text style={styles.sectionTitle}>Kiểm tra phòng trống & Tạm tính</Text>

      {/* Mode Switch */}
      <View style={styles.modeRow}>
        <TouchableOpacity
          testID="availability-mode-nightly"
          disabled={!hasNightlyOption}
          accessibilityState={{ disabled: !hasNightlyOption }}
          onPress={() => handleSelectMode("NIGHTLY")}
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
          onPress={() => handleSelectMode("HOURLY")}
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

      {/* Date / Time Inputs */}
      <TouchableOpacity
        testID="availability-date-btn"
        onPress={() => setDateModalVisible(true)}
        style={styles.dateBox}
      >
        <Ionicons
          name="calendar-outline"
          size={18}
          color={theme.colors.primary}
        />
        <Text style={styles.dateText}>
          {bookingType === "HOURLY"
            ? formatDateDisplay(startDate)
            : `${formatDateDisplay(startDate)} → ${formatDateDisplay(endDate)}`}
        </Text>
      </TouchableOpacity>
      {bookingType === "HOURLY" && (
        <View style={styles.hourlyControls}>
          <Text style={styles.subLabel}>
            Chọn khung giờ (tối thiểu {effectiveMinHours} giờ):
          </Text>
          <View style={styles.chipRow}>
            {HOUR_PRESETS.map((hour) => {
              const active = startHour === hour;
              return (
                <TouchableOpacity
                  key={hour}
                  onPress={() => {
                    setStartHour(hour);
                    clearQuote();
                  }}
                  style={[styles.presetChip, active && styles.presetChipActive]}
                >
                  <Text
                    style={[
                      styles.presetText,
                      active && styles.presetTextActive,
                    ]}
                  >
                    {String(hour).padStart(2, "0")}:00
                  </Text>
                </TouchableOpacity>
              );
            })}
            <View style={styles.durationStepper}>
              <TouchableOpacity
                accessibilityRole="button"
                accessibilityLabel="Giảm số giờ"
                hitSlop={8}
                onPress={() => {
                  setDurationHours((prev) => Math.max(effectiveMinHours, prev - 1));
                  clearQuote();
                }}
                style={styles.smallStepBtn}
              >
                <Ionicons name="remove" size={14} color={theme.colors.foreground} />
              </TouchableOpacity>
              <Text style={styles.durationValue}>
                {Math.max(effectiveMinHours, durationHours)}h
              </Text>
              <TouchableOpacity
                accessibilityRole="button"
                accessibilityLabel="Tăng số giờ"
                hitSlop={8}
                onPress={() => {
                  setDurationHours((prev) => Math.min(12, prev + 1));
                  clearQuote();
                }}
                style={styles.smallStepBtn}
              >
                <Ionicons name="add" size={14} color={theme.colors.foreground} />
              </TouchableOpacity>
            </View>
          </View>
        </View>
      )}

      {/* Room Count Stepper */}
      <View style={styles.roomRow}>
        <Text style={styles.roomLabel}>Số lượng phòng</Text>
        <View style={styles.stepperControls}>
          <TouchableOpacity
            accessibilityRole="button"
            accessibilityLabel="Giảm số phòng"
            hitSlop={6}
            testID="availability-room-minus"
            onPress={() => handleChangeRoomCount(-1)}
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
            onPress={() => handleChangeRoomCount(1)}
            style={styles.stepperBtn}
          >
            <Ionicons name="add" size={16} color={theme.colors.foreground} />
          </TouchableOpacity>
        </View>
      </View>

      {/* Check Button */}
      <TouchableOpacity
        testID="availability-check-btn"
        activeOpacity={0.85}
        onPress={() => void runCheck(roomCount)}
        disabled={isChecking}
        style={styles.checkButton}
      >
        {isChecking ? (
          <ActivityIndicator size="small" color="#ffffff" />
        ) : (
          <Text style={styles.checkButtonText}>Kiểm tra phòng trống</Text>
        )}
      </TouchableOpacity>

      {/* Error Box */}
      {errorMessage ? (
        <View style={styles.errorBanner}>
          <Text style={styles.errorText}>{errorMessage}</Text>
        </View>
      ) : null}

      {/* Result Breakdown */}
      {result ? (
        <View style={styles.resultBox}>
          <Text
            style={[
              styles.availabilityStatus,
              result.availableRooms === 0 && styles.availabilitySoldOut,
            ]}
          >
            {result.availableRooms > 0
              ? `Còn ${result.availableRooms} phòng trống`
              : "Hết phòng trống trong thời gian này"}
          </Text>

          {result.availableRooms > 0 && (
            <>
              <View style={styles.breakdownRow}>
                <Text style={styles.breakdownLabel}>
                  Đơn giá ({result.durationUnits ?? 1} {unitLabel} ×{" "}
                  {result.roomCount ?? roomCount} phòng)
                </Text>
                <Text style={styles.breakdownValue}>
                  {formatVnd(result.unitPrice ?? 0)}/{unitLabel}
                </Text>
              </View>
              <View style={styles.breakdownRow}>
                <Text style={styles.breakdownLabel}>Tổng tiền tạm tính</Text>
                <Text style={styles.breakdownTotal}>
                  {formatVnd(displayTotal)}
                </Text>
              </View>
              <View style={styles.breakdownRow}>
                <Text style={styles.breakdownLabel}>Tiền cọc giữ phòng (15%)</Text>
                <Text style={styles.depositValue}>
                  {formatVnd(displayDeposit)}
                </Text>
              </View>
            </>
          )}
        </View>
      ) : null}

      {/* Action CTA */}
      <TouchableOpacity
        testID="availability-book-btn"
        activeOpacity={0.85}
        disabled={!canProceed}
        accessibilityState={{ disabled: !canProceed }}
        onPress={handleBookPress}
        style={[styles.bookCta, !canProceed && styles.bookCtaDisabled]}
      >
        <Text
          style={[styles.bookCtaText, !canProceed && styles.bookCtaTextDisabled]}
        >
          Đặt ngay
        </Text>
      </TouchableOpacity>

      <DateRangeModal
        visible={dateModalVisible}
        singleDay={bookingType === "HOURLY"}
        initialStartDate={startDate}
        initialEndDate={endDate}
        onClose={() => setDateModalVisible(false)}
        onConfirm={(nextStart, nextEnd) => {
          setStartDate(nextStart);
          setEndDate(nextEnd);
          clearQuote();
        }}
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
  dateBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    padding: 12,
    borderRadius: theme.radius.md,
    borderWidth: 1,
    borderColor: theme.colors.border,
    backgroundColor: theme.colors.background,
    marginBottom: theme.spacing.md,
  },
  dateText: {
    fontSize: 14,
    fontWeight: "600",
    color: theme.colors.foreground,
  },
  hourlyControls: {
    marginBottom: theme.spacing.md,
    gap: 8,
  },
  subLabel: {
    fontSize: 13,
    color: theme.colors.mutedForeground,
  },
  chipRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    gap: 8,
  },
  presetChip: {
    minHeight: 40,
    justifyContent: "center",
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: theme.radius.full,
    backgroundColor: theme.colors.secondary,
  },
  presetChipActive: {
    backgroundColor: theme.colors.primary,
  },
  presetText: {
    fontSize: 12,
    fontWeight: "600",
    color: theme.colors.foreground,
  },
  presetTextActive: {
    color: "#ffffff",
  },
  durationStepper: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginLeft: "auto",
  },
  smallStepBtn: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: theme.colors.secondary,
    alignItems: "center",
    justifyContent: "center",
  },
  durationValue: {
    fontSize: 13,
    fontWeight: "700",
    color: theme.colors.foreground,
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
  checkButton: {
    backgroundColor: theme.colors.primary,
    paddingVertical: 11,
    borderRadius: theme.radius.md,
    alignItems: "center",
  },
  checkButtonText: {
    color: "#ffffff",
    fontSize: 14,
    fontWeight: "700",
  },
  errorBanner: {
    marginTop: 10,
    padding: 10,
    borderRadius: theme.radius.md,
    backgroundColor: "#fef2f2",
  },
  errorText: {
    color: theme.colors.danger,
    fontSize: 13,
    fontWeight: "600",
  },
  resultBox: {
    marginTop: 12,
    padding: 12,
    borderRadius: theme.radius.md,
    backgroundColor: theme.colors.background,
    borderWidth: 1,
    borderColor: theme.colors.border,
    gap: 6,
  },
  availabilityStatus: {
    fontSize: 14,
    fontWeight: "700",
    color: theme.colors.primary,
  },
  availabilitySoldOut: {
    color: theme.colors.danger,
  },
  breakdownRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  breakdownLabel: {
    fontSize: 13,
    color: theme.colors.mutedForeground,
  },
  breakdownValue: {
    fontSize: 13,
    fontWeight: "600",
    color: theme.colors.foreground,
  },
  breakdownTotal: {
    fontSize: 14,
    fontWeight: "700",
    color: theme.colors.foreground,
  },
  depositValue: {
    fontSize: 14,
    fontWeight: "800",
    color: theme.colors.primary,
  },
  bookCta: {
    marginTop: 12,
    backgroundColor: theme.colors.primary,
    paddingVertical: 12,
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
