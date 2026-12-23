import { fork, type ChildProcess } from "node:child_process";
import { once } from "node:events";
import * as http from "node:http";
import * as path from "node:path";
import axios, {
  AxiosError,
  type AxiosResponse,
  type InternalAxiosRequestConfig,
} from "axios";
import React from "react";
import { afterAll, beforeAll, describe, expect, it, jest } from "@jest/globals";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen } from "@testing-library/react-native";
import { axiosClient } from "@/shared/api/axiosClient";
import { authService } from "@/modules/auth/services/authService";
import { bookingService } from "@/modules/booking/services/bookingService";
import {
  addDays,
  formatDateDisplay,
  toApiDateString,
} from "@/modules/booking/utils/bookingUtils";
import { useAuthStore } from "@/shared/stores/authStore";
import { BookingStatus } from "@/shared/types";
import type { LocationDetail } from "@/shared/types/location";
import { nightlyPriceOf } from "@/shared/utils/rentalPrice";
import {
  AvailabilityCheckerCard,
  type BookingPrefillParams,
} from "@/modules/location/components/AvailabilityCheckerCard";

const describeLive = process.env.LIVE_E2E === "1" ? describe : describe.skip;
const BE_DIR =
  process.env.BE_DATN_DIR ?? path.resolve(__dirname, "../../be-datn");
const HELPER = path.resolve(__dirname, "../../cms-datn/e2e/helpers/uc05-live-backend.cjs");
const LIVE_URL = "http://127.0.0.1:8095";

const nodeHttpAdapter = (config: InternalAxiosRequestConfig): Promise<AxiosResponse> =>
  new Promise((resolve, reject) => {
    const rawUrl = config.url?.startsWith("http")
      ? config.url
      : `${(config.baseURL || LIVE_URL).replace(/\/+$/, "")}/${(config.url || "").replace(/^\/+/, "")}`;
    const target = new URL(rawUrl);
    for (const [k, v] of Object.entries((config.params ?? {}) as Record<string, unknown>)) {
      if (v !== undefined && v !== null) target.searchParams.set(k, String(v));
    }
    const bodyStr =
      typeof config.data === "string"
        ? config.data
        : config.data !== undefined && config.data !== null
          ? JSON.stringify(config.data)
          : undefined;
    const reqHeaders: Record<string, string> = {};
    const configHeaders =
      typeof (config.headers as { toJSON?: () => Record<string, unknown> })?.toJSON === "function"
        ? (config.headers as { toJSON: () => Record<string, unknown> }).toJSON()
        : ((config.headers as unknown as Record<string, unknown>) || {});
    for (const [k, v] of Object.entries(configHeaders)) {
      if (v !== undefined && v !== null) reqHeaders[k] = String(v);
    }
    if (bodyStr && !reqHeaders["Content-Length"] && !reqHeaders["content-length"]) {
      reqHeaders["Content-Length"] = String(Buffer.byteLength(bodyStr));
    }
    const req = http.request(
      target,
      { method: (config.method || "GET").toUpperCase(), headers: reqHeaders },
      (res) => {
        const chunks: Buffer[] = [];
        res.on("data", (c: Buffer) => chunks.push(c));
        res.on("end", () => {
          const text = Buffer.concat(chunks).toString("utf8");
          let parsed: unknown = text;
          try {
            parsed = text ? JSON.parse(text) : {};
          } catch {
            /* plain text */
          }
          const status = res.statusCode || 500;
          const response: AxiosResponse = {
            data: parsed,
            status,
            statusText: res.statusMessage || "",
            headers: res.headers as Record<string, string>,
            config,
          };
          if (status >= 200 && status < 300) resolve(response);
          else
            reject(
              new AxiosError(`Request failed with status code ${status}`, undefined, config, req, response)
            );
        });
      }
    );
    req.on("error", reject);
    if (bodyStr) req.write(bodyStr);
    req.end();
  });

interface ReadyMsg {
  type: "ready";
  owner: { id: number; email: string };
  customer: { id: number; email: string };
  password: string;
  bookingCode: string;
  bookingId: number;
}
type Msg = ReadyMsg | { type: "cleaned" } | { type: "failed"; phase: string; code?: string };

const waitMsg = <T extends Msg["type"]>(child: ChildProcess, type: T, timeout = 60_000) =>
  new Promise<Extract<Msg, { type: T }>>((res, rej) => {
    const timer = setTimeout(() => done(new Error("IPC timeout: " + type)), timeout);
    const onMsg = (m: Msg) => {
      if (m.type === "failed") done(new Error(`${m.phase} ${m.code || ""}`));
      else if (m.type === type) done(undefined, m as Extract<Msg, { type: T }>);
    };
    const onExit = (code: number | null) => done(new Error("Fixture exited: " + code));
    const done = (err?: Error, val?: Extract<Msg, { type: T }>) => {
      clearTimeout(timer);
      child.off("message", onMsg);
      child.off("exit", onExit);
      if (err) rej(err);
      else if (val) res(val);
    };
    child.on("message", onMsg);
    child.once("exit", onExit);
  });

describeLive("UC-05.1 live full-stack mobile QR ticket flow", () => {
  let child: ChildProcess;
  let fixture: ReadyMsg;
  const origBaseUrl = axiosClient.defaults.baseURL;
  const origAdapter = axiosClient.defaults.adapter;

  beforeAll(async () => {
    child = fork(HELPER, [], {
      cwd: BE_DIR,
      env: { ...process.env, VITE_API_BASE_URL: LIVE_URL },
      stdio: ["ignore", "pipe", "pipe", "ipc"],
    });
    fixture = await waitMsg(child, "ready");
    axiosClient.defaults.baseURL = LIVE_URL;
    axiosClient.defaults.adapter = nodeHttpAdapter;
  }, 60_000);

  afterAll(async () => {
    axiosClient.defaults.baseURL = origBaseUrl;
    axiosClient.defaults.adapter = origAdapter;
    await useAuthStore.getState().logout();
    if (!child) return;
    const cleaned = waitMsg(child, "cleaned", 20_000);
    const exited = once(child, "exit");
    child.send("stop");
    await cleaned;
    await exited;
  }, 30_000);

  it("signs in customer and fetches real HMAC-signed STH1 QR ticket", async () => {
    const loginRes = await authService.login({
      email: fixture.customer.email,
      password: fixture.password,
    });
    const accessToken = loginRes.accessToken ?? "";
    const refreshToken = loginRes.refreshToken ?? "";
    const meRes = await axiosClient.get("/users/me", {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    await useAuthStore.getState().setAuth(meRes.data, accessToken, refreshToken);

    const ticket = await bookingService.getBookingTicket(fixture.bookingCode);
    expect(ticket.bookingCode).toBe(fixture.bookingCode);
    expect(ticket.status).toBe(BookingStatus.CONFIRMED);
    expect(ticket.qrTicketToken.startsWith("STH1.")).toBe(true);
    expect(ticket.location.name).toBe("UC05 Villa");
  });

  it("quotes and books an hourly-only place by the hour from the availability card", async () => {
    // axiosClient always sends the signed-in customer's token.
    const ownerClient = axios.create({ baseURL: LIVE_URL, adapter: nodeHttpAdapter });
    const ownerLogin = await ownerClient.post("/auth/sign-in", {
      email: fixture.owner.email,
      password: fixture.password,
      audience: "cms",
    });
    const { data: types } = await axiosClient.get("/locations/location-types");
    const { data: created } = await ownerClient.post(
      "/owner/location",
      {
        name: "E2E Hourly Room",
        price: 150000,
        priceUnit: "VND/giờ",
        hourlyPrice: 150000,
        minHours: 3,
        area: 20,
        maxGuestCount: 4,
        quantity: 2,
        locationTypeId: types[0].id,
        media: [{ type: "image", url: "https://example.com/a.jpg" }],
        address: {
          fullAddress: "1 Test",
          province: "Hà Nội",
          district: "Tây Hồ",
          country: "Việt Nam",
          lat: 21,
          lng: 105,
        },
      },
      { headers: { Authorization: `Bearer ${ownerLogin.data.accessToken}` } }
    );
    const { data: place } = await axiosClient.get<LocationDetail>(
      `/locations/${created.id}`
    );

    const onProceedBooking = jest.fn<(prefill: BookingPrefillParams) => void>();
    render(
      <QueryClientProvider
        client={
          new QueryClient({
            defaultOptions: { queries: { retry: false, gcTime: Infinity } },
          })
        }
      >
        <AvailabilityCheckerCard
          locationId={place.id}
          nightlyPrice={nightlyPriceOf(place)}
          hourlyPrice={place.hourlyPrice}
          minHours={place.minHours}
          onProceedBooking={onProceedBooking}
        />
      </QueryClientProvider>
    );
    // Tomorrow, so the hour is never in the past
    const tomorrow = formatDateDisplay(toApiDateString(addDays(new Date(), 1)));
    fireEvent.press(screen.getByTestId("availability-date-btn"));
    if (!screen.queryByLabelText(tomorrow)) {
      fireEvent.press(screen.getByLabelText("Tháng sau"));
    }
    fireEvent.press(screen.getByLabelText(tomorrow));
    fireEvent.press(screen.getByText("Xác nhận"));
    fireEvent.press(screen.getByTestId("hour-9"));
    expect(await screen.findByText("450.000 đ", {}, { timeout: 10_000 })).toBeTruthy();
    fireEvent.press(screen.getByTestId("availability-book-btn"));

    const { roomCount, ...window } = onProceedBooking.mock.calls[0][0];
    const booking = await bookingService.createBooking({
      locationId: place.id,
      ...window,
      roomNumber: roomCount,
      currency: "VND",
    });
    expect(booking.bookingType).toBe("HOURLY");
    expect(Number(booking.totalAmount)).toBe(450000);
  }, 30_000);
});
