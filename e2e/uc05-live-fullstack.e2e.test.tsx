import { fork, type ChildProcess } from "node:child_process";
import { once } from "node:events";
import * as http from "node:http";
import * as path from "node:path";
import {
  AxiosError,
  type AxiosResponse,
  type InternalAxiosRequestConfig,
} from "axios";
import { afterAll, beforeAll, describe, expect, it } from "@jest/globals";
import { axiosClient } from "@/shared/api/axiosClient";
import { authService } from "@/modules/auth/services/authService";
import { bookingService } from "@/modules/booking/services/bookingService";
import { useAuthStore } from "@/shared/stores/authStore";
import { BookingStatus } from "@/shared/types";

const describeLive = process.env.LIVE_E2E === "1" ? describe : describe.skip;
const BE_DIR = path.resolve(__dirname, "../../be-datn");
const HELPER = path.resolve(__dirname, "../../cms-datn/e2e/helpers/uc05-live-backend.cjs");
const LIVE_URL = "http://127.0.0.1:8095";

const nodeHttpAdapter = (config: InternalAxiosRequestConfig): Promise<AxiosResponse> =>
  new Promise((resolve, reject) => {
    const rawUrl = config.url?.startsWith("http")
      ? config.url
      : `${(config.baseURL || LIVE_URL).replace(/\/+$/, "")}/${(config.url || "").replace(/^\/+/, "")}`;
    const target = new URL(rawUrl);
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
});
