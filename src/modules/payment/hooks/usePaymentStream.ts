import { useEffect, useRef } from "react";
import EventSource from "react-native-sse";
import { BASE_URL } from "@/shared/api/axiosClient";
import { secureStorage } from "@/shared/services/secureStore";
import { isMockModeEnabled } from "@/shared/services/mock";
import { PaymentStreamEvent } from "@/shared/types";

interface UsePaymentStreamOptions {
  paymentId: number;
  enabled?: boolean;
  onSuccess: (event: PaymentStreamEvent) => void;
  onTerminal?: (
    status: "failed" | "cancelled" | "expired",
    event: PaymentStreamEvent
  ) => void;
}

export const usePaymentStream = ({
  paymentId,
  enabled = true,
  onSuccess,
  onTerminal,
}: UsePaymentStreamOptions) => {
  const onSuccessRef = useRef(onSuccess);
  const onTerminalRef = useRef(onTerminal);
  onSuccessRef.current = onSuccess;
  onTerminalRef.current = onTerminal;

  useEffect(() => {
    if (!enabled || !paymentId || isMockModeEnabled()) return;

    let es: EventSource | null = null;
    let cancelled = false;

    const connect = async () => {
      const token = await secureStorage.getAccessToken();
      if (cancelled || !token) return;

      const url = `${BASE_URL}/transactions/stream?paymentId=${paymentId}&token=${encodeURIComponent(
        token
      )}&audience=client`;

      es = new EventSource(url);

      es.addEventListener("message", (event) => {
        if (!event.data) return;
        try {
          const parsed = JSON.parse(event.data) as PaymentStreamEvent;
          if (parsed.paymentId !== paymentId) return;

          if (
            parsed.paymentStatus === "PAID" ||
            parsed.paymentStatus === 1 ||
            parsed.bookingStatus === "CONFIRMED" ||
            parsed.bookingStatus === 2
          ) {
            onSuccessRef.current(parsed);
            es?.close();
            return;
          }
          if (parsed.paymentStatus === "FAILED" || parsed.paymentStatus === 2) {
            onTerminalRef.current?.("failed", parsed);
            es?.close();
            return;
          }
          if (parsed.paymentStatus === "EXPIRED" || parsed.paymentStatus === 4) {
            onTerminalRef.current?.("expired", parsed);
            es?.close();
            return;
          }
          if (
            parsed.paymentStatus === "CANCELLED" ||
            parsed.paymentStatus === 3 ||
            parsed.bookingStatus === "CANCELLED" ||
            parsed.bookingStatus === 3
          ) {
            onTerminalRef.current?.("cancelled", parsed);
            es?.close();
          }
        } catch {
          // Ignore malformed keepalive chunks
        }
      });

      es.addEventListener("error", () => {
        // EventSource automatically retries on transient network errors
      });
    };

    connect();

    return () => {
      cancelled = true;
      es?.close();
    };
  }, [paymentId, enabled]);
};
