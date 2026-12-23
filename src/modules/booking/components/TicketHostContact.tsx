import React, { useEffect, useRef, useState } from "react";
import { Linking, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { theme } from "@/app/theme";
import { BookingTicketResponse } from "@/shared/types";
import { formatVnDateTime } from "@/shared/utils/vnTime";
import { hostContactOf } from "../utils/ticketUtils";

interface TicketHostContactProps {
  ticket: BookingTicketResponse;
  isOffline: boolean;
  /** The opening time passed while the ticket was on screen: load the number. */
  onOpened: () => void;
}

export const TicketHostContact: React.FC<TicketHostContactProps> = ({
  ticket,
  isOffline,
  onOpened,
}) => {
  // The screen can stay open past check-out, so look at the clock again regularly.
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 30_000);
    return () => clearInterval(timer);
  }, []);
  const isOpen = now >= Date.parse(ticket.contactOpensAt ?? "");
  const wasOpen = useRef(isOpen);
  useEffect(() => {
    if (isOpen && !wasOpen.current) onOpened();
    wasOpen.current = isOpen;
  }, [isOpen, onOpened]);
  const contact = hostContactOf(ticket, isOffline, now);
  if (contact.kind === "hidden") return null;

  return (
    <View style={styles.box}>
      <Text style={styles.header} accessibilityRole="header">
        Liên hệ chủ phòng
      </Text>
      <Text style={styles.name}>{ticket.owner?.fullName || "Chủ phòng"}</Text>
      {contact.kind === "phone" ? (
        <TouchableOpacity
          style={styles.call}
          onPress={() =>
            void Linking.openURL(`tel:${contact.phone.replace(/[^\d+]/g, "")}`).catch(
              () => undefined
            )
          }
          accessibilityRole="button"
          accessibilityLabel={`Gọi chủ phòng ${contact.phone}`}
        >
          <Ionicons name="call" size={18} color={theme.colors.surface} />
          <Text style={styles.callText}>{`Gọi chủ phòng ${contact.phone}`}</Text>
        </TouchableOpacity>
      ) : (
        <Text style={styles.hint}>
          {contact.kind === "opensAt"
            ? `Số điện thoại hiện từ ${formatVnDateTime(contact.opensAt)}.`
            : contact.kind === "ended"
              ? "Đã hết thời gian liên hệ của đơn này."
              : contact.kind === "needsNetwork"
                ? "Cần có mạng để xem số điện thoại chủ phòng."
                : "Chủ phòng chưa cung cấp số điện thoại. Vui lòng liên hệ bộ phận hỗ trợ."}
        </Text>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  box: {
    marginTop: theme.spacing.lg,
    padding: theme.spacing.md,
    gap: theme.spacing.xs,
    borderRadius: theme.radius.md,
    backgroundColor: theme.colors.secondary,
  },
  header: { ...theme.typography.caption, color: theme.colors.mutedForeground },
  name: {
    ...theme.typography.body,
    color: theme.colors.foreground,
    fontWeight: "700",
  },
  hint: { ...theme.typography.body, color: theme.colors.foreground },
  call: {
    minHeight: 44,
    marginTop: theme.spacing.xs,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: theme.spacing.sm,
    borderRadius: theme.radius.md,
    backgroundColor: theme.colors.primary,
  },
  callText: {
    ...theme.typography.bodyLarge,
    color: theme.colors.surface,
    fontWeight: "700",
    fontVariant: ["tabular-nums"],
  },
});
