import { fork, type ChildProcess } from "node:child_process";
import * as fs from "node:fs";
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
import { paymentService } from "@/modules/payment/services/paymentService";
import { useAuthStore } from "@/shared/stores/authStore";

const describeLive = process.env.LIVE_E2E === "1" ? describe : describe.skip;
const BE_DIR = path.resolve(__dirname, "../../be-datn");
const HELPER = path.resolve(__dirname, "../../fe-datn/e2e/helpers/uc03-live-backend.cjs");
const LIVE_URL = "http://127.0.0.1:8094";

const nodeHttpAdapter = (config: InternalAxiosRequestConfig): Promise<AxiosResponse> =>
  new Promise((resolve, reject) => {
    const rawUrl = config.url?.startsWith("http")
      ? config.url
      : `${(config.baseURL || LIVE_URL).replace(/\/+$/, "")}/${(config.url || "").replace(/^\/+/, "")}`;
    const target = new URL(rawUrl);
    if (config.params && typeof config.params === "object") {
      for (const [k, v] of Object.entries(config.params as Record<string, unknown>)) {
        if (v !== undefined && v !== null) target.searchParams.set(k, String(v));
      }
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
          try { parsed = text ? JSON.parse(text) : {}; } catch { /* plain text */ }
          const status = res.statusCode || 500;
          const axiosRes: AxiosResponse = {
            data: parsed,
            status,
            statusText: res.statusMessage || "",
            headers: res.headers,
            config,
            request: req,
          };
          if (status >= 200 && status < 300) resolve(axiosRes);
          else reject(new AxiosError(`Request failed with status code ${status}`, status >= 500 ? "ERR_BAD_RESPONSE" : "ERR_BAD_REQUEST", config, req, axiosRes));
        });
      }
    );
    req.on("error", reject);
    if (bodyStr) req.write(bodyStr);
    req.end();
  });

const parseEnv = (p: string): Record<string, string> => {
  if (!fs.existsSync(p)) return {};
  const out: Record<string, string> = {};
  for (const line of fs.readFileSync(p, "utf8").split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
    if (m) out[m[1]] = m[2].replace(/^['"]|['"]$/g, "");
  }
  return out;
};

describeLive("mobile-app UC-04 Live Full-Stack E2E (be-datn + MySQL 3306)", () => {
  let child: ChildProcess | null = null;
  let customerEmail = "";
  let password = "";
  let locationId = 0;

  beforeAll(async () => {
    const envFile = parseEnv(path.join(BE_DIR, ".env"));
    const ready = await new Promise<{
      customer: { email: string };
      password: string;
      locations: { hanoiId: number };
    }>((resolve, reject) => {
      child = fork(HELPER, [], {
        cwd: BE_DIR,
        stdio: ["ignore", "ignore", "ignore", "ipc"],
        env: {
          ...process.env,
          VITE_API_BASE_URL: LIVE_URL,
          UC03_MYSQL_USER: envFile.DB_USERNAME,
          UC03_MYSQL_PASSWORD: envFile.DB_PASSWORD ?? "",
        },
      });
      const timer = setTimeout(() => reject(new Error("Fixture timeout")), 45_000);
      child.on("message", (msg: Record<string, unknown>) => {
        if (msg.type === "ready") {
          clearTimeout(timer);
          resolve(msg as never);
        } else if (msg.type === "failed") {
          clearTimeout(timer);
          reject(new Error(`Fixture failed: ${msg.phase} ${msg.code ?? ""}`));
        }
      });
      child.once("error", (err) => {
        clearTimeout(timer);
        reject(err);
      });
    });

    customerEmail = ready.customer.email;
    password = ready.password;
    locationId = ready.locations.hanoiId;
    axiosClient.defaults.baseURL = LIVE_URL;
    axiosClient.defaults.adapter = nodeHttpAdapter;
  }, 60_000);

  afterAll(async () => {
    if (!child) return;
    await new Promise<void>((resolve) => {
      const timer = setTimeout(() => {
        child?.kill("SIGKILL");
        resolve();
      }, 15_000);
      child?.once("exit", () => {
        clearTimeout(timer);
        resolve();
      });
      child?.send("stop");
    });
  }, 20_000);

  it("creates real NIGHTLY booking, verifies status=0 in /booking/me, and cancels unpaid", async () => {
    const loginRes = await authService.login({
      email: customerEmail,
      password,
    });
    const accessToken = loginRes.accessToken ?? "";
    const refreshToken = loginRes.refreshToken ?? "";
    const meRes = await axiosClient.get("/users/me", {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    await useAuthStore.getState().setAuth(meRes.data, accessToken, refreshToken);

    const startDate = new Date(Date.now() + 5 * 86_400_000).toISOString().slice(0, 10);
    const endDate = new Date(Date.now() + 7 * 86_400_000).toISOString().slice(0, 10);

    const created = await bookingService.createBooking({
      locationId,
      bookingType: "NIGHTLY",
      startDate,
      endDate,
      roomNumber: 1,
      note: "Mobile live E2E note",
      currency: "VND",
    });
    expect(created.bookingCode).toBeTruthy();
    expect(created.depositAmount).toBeGreaterThan(0);
    expect(created.holdExpiresAt).toBeTruthy();

    const list = await bookingService.getMyBookings({ page: 1, limit: 10, status: 0 });
    expect(list.summary.pendingCount).toBeGreaterThanOrEqual(1);
    const found = list.data.find((b) => b.bookingCode === created.bookingCode);
    expect(found).toBeDefined();
    expect(found?.holdExpiresAt).toBeTruthy();

    const cancelled = await paymentService.cancelBooking({
      bookingCode: created.bookingCode,
      reason: "Live E2E cleanup",
    });
    expect(Number(cancelled.bookingStatus)).toBe(3);
    expect(cancelled.refundRequestId).toBeNull();
  }, 30_000);
});
