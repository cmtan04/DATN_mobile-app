import { spawn, spawnSync, type ChildProcess } from "node:child_process";
import * as fs from "node:fs";
import * as http from "node:http";
import * as path from "node:path";
import { randomUUID } from "node:crypto";
import {
  AxiosError,
  type AxiosResponse,
  type InternalAxiosRequestConfig,
} from "axios";
import {
  afterAll,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  jest,
} from "@jest/globals";
import { act } from "@testing-library/react-native";
import { resetMockSecureStore } from "../src/test/setup";
import { axiosClient } from "@/shared/api/axiosClient";
import { locationCatalog } from "@/shared/api/locationCatalog";
import { locationService } from "@/modules/location/services/locationService";
import { mapService } from "@/modules/map/services/mapService";
import { bookingService } from "@/modules/booking/services/bookingService";
import { authService } from "@/modules/auth/services/authService";
import { useAuthStore } from "@/shared/stores/authStore";

const describeLive = process.env.LIVE_E2E === "1" ? describe : describe.skip;

const BE_DATN_DIR =
  process.env.BE_DATN_DIR ?? path.resolve(__dirname, "../../be-datn");
const LIVE_PORT = Number(process.env.UC03_LIVE_PORT ?? 8093);
const LIVE_BASE_URL = `http://127.0.0.1:${LIVE_PORT}`;

const parseEnvFileSilently = (filePath: string): Record<string, string> => {
  if (!fs.existsSync(filePath)) return {};
  const raw = fs.readFileSync(filePath, "utf8");
  const out: Record<string, string> = {};
  for (const line of raw.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eq = trimmed.indexOf("=");
    if (eq <= 0) continue;
    const key = trimmed.slice(0, eq).trim();
    let val = trimmed.slice(eq + 1).trim();
    if (
      (val.startsWith("\"") && val.endsWith("\"")) ||
      (val.startsWith("'") && val.endsWith("'"))
    ) {
      val = val.slice(1, -1);
    }
    out[key] = val;
  }
  return out;
};

const liveHttpAdapter = (
  config: InternalAxiosRequestConfig
): Promise<AxiosResponse> =>
  new Promise((resolve, reject) => {
    const rawUrl = config.url?.startsWith("http")
      ? config.url
      : `${(config.baseURL || LIVE_BASE_URL).replace(/\/+$/, "")}/${(config.url || "").replace(/^\/+/, "")}`;
    const target = new URL(rawUrl);
    if (config.params && typeof config.params === "object") {
      for (const [k, v] of Object.entries(
        config.params as Record<string, unknown>
      )) {
        if (v !== undefined && v !== null) {
          target.searchParams.set(k, String(v));
        }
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
      typeof (config.headers as { toJSON?: () => Record<string, unknown> })
        ?.toJSON === "function"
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
        res.on("data", (chunk: Buffer) => chunks.push(chunk));
        res.on("end", () => {
          const text = Buffer.concat(chunks).toString("utf8");
          let parsed: unknown = text;
          try {
            parsed = text ? JSON.parse(text) : {};
          } catch {
            // Preserve plain text body
          }
          const status = res.statusCode || 500;
          const axiosRes: AxiosResponse = {
            data: parsed,
            status,
            statusText: res.statusMessage || "",
            headers: res.headers,
            config,
            request: req,
          };
          if (status >= 200 && status < 300) {
            resolve(axiosRes);
          } else {
            reject(
              new AxiosError(
                `Request failed with status code ${status}`,
                status >= 500 ? "ERR_BAD_RESPONSE" : "ERR_BAD_REQUEST",
                config,
                req,
                axiosRes
              )
            );
          }
        });
      }
    );
    req.on("error", (err) => reject(err));
    if (bodyStr) req.write(bodyStr);
    req.end();
  });

const waitForHttpReady = async (
  baseUrl: string,
  timeoutMs = 30000
): Promise<void> => {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    const ok = await new Promise<boolean>((resolve) => {
      const req = http.get(`${baseUrl}/locations/location-types`, (res) => {
        res.resume();
        resolve((res.statusCode ?? 500) < 500);
      });
      req.on("error", () => resolve(false));
      req.setTimeout(1000, () => {
        req.destroy();
        resolve(false);
      });
    });
    if (ok) return;
    await new Promise((r) => setTimeout(r, 300));
  }
  throw new Error(`Timed out waiting for be-datn at ${baseUrl}`);
};

const NODE_MIGRATE_AND_SEED_SCRIPT = `
const bcrypt = require("bcrypt");
const { DataSource } = require("typeorm");
const { cliDataSourceOptions } = require("./dist/data-source");
const { TBUserProfile } = require("./dist/entities/user/user_profile.entity");
const { TBUserDefault } = require("./dist/entities/user/user_default.entity");
const { TBLocationType } = require("./dist/entities/location/location_type.entity");
const { TBService } = require("./dist/entities/service.entity");
const { TBLocationAddress } = require("./dist/entities/location/location-address.entity");
const { TBLocation } = require("./dist/entities/location/location.entity");
const { TBLocationMedia } = require("./dist/entities/location/location_media.entity");
const { TBLocationService } = require("./dist/entities/location/location_service.entity");
const { TBLocationFavourite } = require("./dist/entities/location/location_favourite.entity");

(async () => {
  const ds = await new DataSource({
    ...cliDataSourceOptions,
    migrations: ["dist/migrations/*.js"],
  }).initialize();
  await ds.runMigrations();

  const hash = await bcrypt.hash(process.env.SEED_PASSWORD, 10);
  const ownerProfile = await ds.getRepository(TBUserProfile).save({
    fullName: "E2E Host Mobile UC03",
    phoneNumber: "0901112223",
    avatarUrl: null,
  });
  const ownerUser = await ds.getRepository(TBUserDefault).save({
    email: process.env.SEED_OWNER_EMAIL,
    password: hash,
    userRole: 1,
    status: 0,
    isEmailVerified: true,
    userProfileId: ownerProfile.id,
  });
  const custProfile = await ds.getRepository(TBUserProfile).save({
    fullName: "E2E Customer Mobile UC03",
    phoneNumber: "0904445556",
    avatarUrl: null,
  });
  const customerUser = await ds.getRepository(TBUserDefault).save({
    email: process.env.SEED_CUSTOMER_EMAIL,
    password: hash,
    userRole: 2,
    status: 0,
    isEmailVerified: true,
    userProfileId: custProfile.id,
  });

  const locType = await ds.getRepository(TBLocationType).save({
    name: "Villa",
    code: "VILLA",
    typeUnit: "căn",
    canHaveMultiRoom: true,
  });

  const wifi = await ds.getRepository(TBService).save({ name: "Wifi E2E", isActive: true });
  const pool = await ds.getRepository(TBService).save({ name: "Hồ bơi E2E", isActive: true });

  const hanoiAddr = await ds.getRepository(TBLocationAddress).save({
    fullAddress: "12 Xuân Diệu, Tây Hồ, Hà Nội",
    province: "Hà Nội",
    district: "Tây Hồ",
    country: "Việt Nam",
    lat: 21.06,
    lng: 105.82,
    normalFullAddress: "12 xuan dieu, tay ho, ha noi",
  });
  const saigonAddr = await ds.getRepository(TBLocationAddress).save({
    fullAddress: "88 Lê Lợi, Quận 1, TP.HCM",
    province: "TP.HCM",
    district: "Quận 1",
    country: "Việt Nam",
    lat: 10.774,
    lng: 106.701,
    normalFullAddress: "88 le loi, quan 1, tp hcm",
  });

  const locRepo = ds.getRepository(TBLocation);
  const hanoiLoc = await locRepo.save({
    name: "Villa Hồ Tây Live",
    description: "Live test villa",
    ownerId: ownerUser.id,
    price: 900000,
    hourlyPrice: 200000,
    nightlyPrice: 900000,
    minHours: 2,
    bufferMinutes: 30,
    priceUnit: "VND",
    area: 80,
    maxGuestCount: 6,
    locationAddressId: hanoiAddr.id,
    locationTypeId: locType.id,
    quantity: 4,
    averageRating: 0,
    isActive: true,
    isLocked: false,
  });
  const saigonLoc = await locRepo.save({
    name: "Loft Quận 1 Live",
    description: "Live loft",
    ownerId: ownerUser.id,
    price: 1200000,
    hourlyPrice: 250000,
    nightlyPrice: 1200000,
    minHours: 2,
    bufferMinutes: 0,
    priceUnit: "VND",
    area: 40,
    maxGuestCount: 2,
    locationAddressId: saigonAddr.id,
    locationTypeId: locType.id,
    quantity: 2,
    averageRating: 0,
    isActive: true,
    isLocked: false,
  });
  const lockedLoc = await locRepo.save({
    name: "Villa Đã Khóa Live",
    description: "Locked saved favorite",
    ownerId: ownerUser.id,
    price: 700000,
    hourlyPrice: 150000,
    nightlyPrice: 700000,
    minHours: 1,
    bufferMinutes: 0,
    priceUnit: "VND",
    area: 30,
    maxGuestCount: 2,
    locationAddressId: hanoiAddr.id,
    locationTypeId: locType.id,
    quantity: 1,
    averageRating: 0,
    isActive: false,
    isLocked: true,
  });

  // A crowded area, far from the others: more places than one page holds.
  const crowdedAddr = await ds.getRepository(TBLocationAddress).save({
    fullAddress: "Cà Mau",
    province: "Cà Mau",
    district: "Cà Mau",
    country: "Việt Nam",
    lat: 9.177,
    lng: 105.15,
    normalFullAddress: "ca mau",
  });
  const { id: _id, createdAt: _c, updatedAt: _u, ...place } = saigonLoc;
  await locRepo.save(
    Array.from({ length: 120 }, (_, i) => ({
      ...place,
      name: "Crowded " + i,
      locationAddressId: crowdedAddr.id,
    }))
  );

  await ds.getRepository(TBLocationMedia).save([
    { locationId: hanoiLoc.id, type: "IMAGE", url: "/uploads/hanoi.jpg", displayOrder: 0 },
    { locationId: hanoiLoc.id, type: "VIDEO", url: "/uploads/hanoi-tour.mp4", displayOrder: 1 },
  ]);

  await ds.getRepository(TBLocationService).save([
    { locationId: hanoiLoc.id, serviceId: wifi.id, isFree: true, isActive: true },
    { locationId: hanoiLoc.id, serviceId: pool.id, isFree: true, isActive: true },
    { locationId: saigonLoc.id, serviceId: wifi.id, isFree: true, isActive: true },
  ]);

  await ds.getRepository(TBLocationFavourite).save({
    userId: customerUser.id,
    locationId: lockedLoc.id,
  });

  await ds.destroy();
  console.log("E2E_SEED_JSON:" + JSON.stringify({
    wifiId: wifi.id,
    poolId: pool.id,
    hanoiId: hanoiLoc.id,
    saigonId: saigonLoc.id,
    unavailableId: lockedLoc.id,
  }));
})().catch((err) => {
  console.error(err);
  process.exit(1);
});
`;

describeLive("mobile-app UC-03 Live Full-Stack HTTP + MySQL E2E", () => {
  jest.setTimeout(90000);

  const ts = Date.now();
  const tempSchema = `datn_e2e_mob_uc03_${ts}`;
  const customerEmail = `e2e-uc03-mob-cust-${ts}@example.com`;
  const ownerEmail = `e2e-uc03-mob-owner-${ts}@example.com`;
  const userPass = "MobileUc03Pass1!";

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  let mysqlConn: any = null;
  let serverProc: ChildProcess | null = null;
  let schemaCreated = false;
  let wifiId = 0;
  let poolId = 0;
  let hanoiId = 0;
  let saigonId = 0;
  let unavailableId = 0;

  const originalBaseUrl = axiosClient.defaults.baseURL;
  const originalAdapter = axiosClient.defaults.adapter;

  beforeAll(async () => {
    const mainEnvPath = path.resolve(__dirname, "../../be-datn/.env");
    const worktreeEnvPath = path.join(BE_DATN_DIR, ".env");
    const beEnv = {
      ...parseEnvFileSilently(mainEnvPath),
      ...parseEnvFileSilently(worktreeEnvPath),
      ...process.env,
    };
    const dbHost = beEnv.DB_HOST || "127.0.0.1";
    const dbPort = Number(beEnv.DB_PORT || 3306);
    const dbUser = beEnv.DB_USERNAME || "root";
    const dbPassword = beEnv.DB_PASSWORD ?? "";

    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const mysql = require(path.join(BE_DATN_DIR, "node_modules/mysql2/promise"));
    mysqlConn = await mysql.createConnection({
      host: dbHost,
      port: dbPort,
      user: dbUser,
      password: dbPassword,
      charset: "utf8mb4",
    });
    await mysqlConn.query(`CREATE DATABASE \`${tempSchema}\``);
    schemaCreated = true;

    const childEnv = {
      ...beEnv,
      PORT: String(LIVE_PORT),
      DB_HOST: dbHost,
      DB_PORT: String(dbPort),
      DB_USERNAME: dbUser,
      DB_PASSWORD: dbPassword,
      DB_DATABASE: tempSchema,
      DB_CA: "",
      DB_SSL: "false",
      TYPEORM_SYNC: "false",
      SEED_PASSWORD: userPass,
      SEED_OWNER_EMAIL: ownerEmail,
      SEED_CUSTOMER_EMAIL: customerEmail,
    };

    const seedRun = spawnSync("node", ["-e", NODE_MIGRATE_AND_SEED_SCRIPT], {
      cwd: BE_DATN_DIR,
      env: childEnv,
      encoding: "utf8",
    });
    if (seedRun.status !== 0) {
      throw new Error(
        `Seed subprocess failed (${seedRun.status}): ${seedRun.stderr || seedRun.stdout}`
      );
    }

    const markerLine = seedRun.stdout
      .split(/\r?\n/)
      .find((line) => line.startsWith("E2E_SEED_JSON:"));
    if (!markerLine) {
      throw new Error(`Missing E2E_SEED_JSON marker in stdout: ${seedRun.stdout}`);
    }
    const seeded = JSON.parse(markerLine.replace("E2E_SEED_JSON:", "")) as {
      wifiId: number;
      poolId: number;
      hanoiId: number;
      saigonId: number;
      unavailableId: number;
    };
    wifiId = seeded.wifiId;
    poolId = seeded.poolId;
    hanoiId = seeded.hanoiId;
    saigonId = seeded.saigonId;
    unavailableId = seeded.unavailableId;

    serverProc = spawn("node", ["dist/main.js"], {
      cwd: BE_DATN_DIR,
      env: {
        ...childEnv,
        JWT_ACCESS_SECRET: beEnv.JWT_ACCESS_SECRET || randomUUID(),
        JWT_REFRESH_SECRET: beEnv.JWT_REFRESH_SECRET || randomUUID(),
        PAYOS_CLIENT_ID: beEnv.PAYOS_CLIENT_ID || "local-e2e",
        PAYOS_API_KEY: beEnv.PAYOS_API_KEY || "local-e2e",
        PAYOS_CHECKSUM_KEY: beEnv.PAYOS_CHECKSUM_KEY || "local-e2e",
      },
      stdio: ["ignore", "pipe", "pipe"],
    });

    await waitForHttpReady(LIVE_BASE_URL, 45000);
    axiosClient.defaults.baseURL = LIVE_BASE_URL;
    axiosClient.defaults.adapter = liveHttpAdapter;
  });

  afterAll(async () => {
    axiosClient.defaults.baseURL = originalBaseUrl;
    axiosClient.defaults.adapter = originalAdapter;
    if (serverProc && !serverProc.killed) {
      serverProc.kill();
      await new Promise((r) => setTimeout(r, 300));
    }
    try {
      if (schemaCreated && mysqlConn) {
        await mysqlConn.query(`DROP DATABASE IF EXISTS \`${tempSchema}\``);
      }
    } finally {
      await mysqlConn?.end();
    }
  });

  beforeEach(() => {
    jest.restoreAllMocks();
    resetMockSecureStore();
    act(() => {
      useAuthStore.setState({ user: null, isAuthenticated: false, isLoading: false });
    });
  });

  it("verifies live UC-03.1..UC-03.5 endpoints and mobile client contracts against be-datn + MySQL", async () => {
    // 1. Active services catalog
    const services = await locationCatalog.getServices();
    expect(services.some((s) => s.id === wifiId)).toBe(true);
    expect(services.some((s) => s.id === poolId)).toBe(true);

    // What the home screen asks for
    const suggestions = await locationCatalog.getLocations({
      limit: 6,
      sortBy: "averageRating",
      sortOrder: "DESC",
    });
    expect(suggestions.data.length).toBeGreaterThan(0);

    // 2. Comma-separated multi-service ALL filter
    const filteredList = await locationCatalog.getLocations({
      page: 1,
      limit: 10,
      serviceIds: [wifiId, poolId],
      guestCount: 4,
      minArea: 50,
    });
    expect(filteredList.data.some((l) => l.id === hanoiId)).toBe(true);
    expect(filteredList.data.some((l) => l.id === saigonId)).toBe(false);

    // 3. Map nearby search forwarding full filters
    const nearby = await mapService.getNearbyLocations({
      lat: 21.06,
      lng: 105.82,
      radiusKm: 10,
      serviceIds: [wifiId, poolId],
    });
    expect(nearby.data.some((l) => l.id === hanoiId)).toBe(true);

    const crowded = await mapService.getNearbyLocations({
      lat: 9.177,
      lng: 105.15,
      radiusKm: 10,
    });
    expect(crowded.meta.total).toBe(120);
    expect(new Set(crowded.data.map((l) => l.id)).size).toBe(120);

    // 4. Honest detail + 404 on unavailable location
    const detail = await locationService.getLocationDetail(hanoiId);
    expect(detail.quantity).toBe(4);
    expect(detail.hourlyPrice).toBe(200000);
    expect(detail.minHours).toBe(2);
    expect(detail.owner?.fullName).toBe("E2E Host Mobile UC03");
    expect(detail.media.some((m) => m.type === "VIDEO")).toBe(true);

    await expect(locationService.getLocationDetail(unavailableId)).rejects.toMatchObject({
      response: { status: 404 },
    });

    // 5. Real NIGHTLY & HOURLY room availability & 15% deposit
    const nightlyAvail = await bookingService.getAvailableRooms({
      locationId: hanoiId,
      bookingType: "NIGHTLY",
      startDate: "2030-05-10",
      endDate: "2030-05-12",
      roomCount: 2,
    });
    expect(nightlyAvail.availableRooms).toBe(4);
    expect(nightlyAvail.estimatedTotal).toBe(3600000);
    expect(nightlyAvail.depositAmount).toBe(540000);

    const hourlyAvail = await bookingService.getAvailableRooms({
      locationId: hanoiId,
      bookingType: "HOURLY",
      startTime: "2030-05-15T09:00:00.000Z",
      endTime: "2030-05-15T11:00:00.000Z",
      roomCount: 1,
    });
    expect(hourlyAvail.availableRooms).toBe(4);
    expect(hourlyAvail.estimatedTotal).toBe(400000);
    expect(hourlyAvail.depositAmount).toBe(60000);

    // 6. Authenticated wishlist returns unavailable saved location & allows unfavouriting
    const authResp = await authService.login({
      email: customerEmail,
      password: userPass,
      audience: "client",
    });
    const me =
      authResp.user ??
      (
        await axiosClient.get("/users/me", {
          headers: { Authorization: `Bearer ${authResp.accessToken}` },
        })
      ).data;
    await act(async () => {
      await useAuthStore
        .getState()
        .setAuth(me, authResp.accessToken!, authResp.refreshToken!);
    });

    const wishlist = await locationCatalog.getLocations({
      page: 1,
      limit: 10,
      isFavourite: true,
    });
    const lockedSaved = wishlist.data.find((l) => l.id === unavailableId);
    expect(lockedSaved).toBeTruthy();
    expect(lockedSaved?.isActive).toBe(false);
    expect(lockedSaved?.isLocked).toBe(true);

    const toggleOff = await locationCatalog.toggleFavorite(unavailableId);
    expect(toggleOff.isFavourite).toBe(false);

    const wishlistAfter = await locationCatalog.getLocations({
      page: 1,
      limit: 10,
      isFavourite: true,
    });
    expect(wishlistAfter.data.some((l) => l.id === unavailableId)).toBe(false);
  });
});
