import { AxiosAdapter, AxiosError, AxiosResponse, InternalAxiosRequestConfig } from "axios";
import {
  MOCK_MOBILE_BOOKINGS,
  MOCK_MOBILE_LOCATIONS,
  MOCK_MOBILE_LOCATION_TYPES,
  MOCK_MOBILE_NOTIFICATIONS,
  MOCK_MOBILE_REVIEWS,
  MOCK_MOBILE_SERVICES,
  MOCK_MOBILE_USER,
  MOCK_OTP,
} from "./fixtures";

let favIds = MOCK_MOBILE_LOCATIONS.filter((l) => l.isFavourite).map((l) => l.id);
let bookings = [...MOCK_MOBILE_BOOKINGS];
let reviews = [...MOCK_MOBILE_REVIEWS];
let notifications = [...MOCK_MOBILE_NOTIFICATIONS];
const reports: Array<{ id: number; reviewId: number; reason: string; note?: string }> = [];

export const resetMobileMockData = () => {
  favIds = MOCK_MOBILE_LOCATIONS.filter((l) => l.isFavourite).map((l) => l.id);
  bookings = [...MOCK_MOBILE_BOOKINGS];
  reviews = [...MOCK_MOBILE_REVIEWS];
  notifications = [...MOCK_MOBILE_NOTIFICATIONS];
  reports.length = 0;
};

const parseBody = (data: unknown): Record<string, unknown> => {
  if (!data) return {};
  if (typeof data === "string") {
    try {
      return JSON.parse(data) as Record<string, unknown>;
    } catch {
      return {};
    }
  }
  return data as Record<string, unknown>;
};

const getPath = (url?: string): string => {
  if (!url) return "/";
  const clean = url.replace(/^https?:\/\/[^/]+/, "").split("?")[0];
  return clean.startsWith("/") ? clean : `/${clean}`;
};

const ok = <T>(
  config: InternalAxiosRequestConfig,
  data: T,
  status = 200
): AxiosResponse<T> => ({
  data,
  status,
  statusText: "OK",
  headers: {},
  config,
});

const fail = (config: InternalAxiosRequestConfig, status: number, message: string) =>
  new AxiosError(message, "ERR_BAD_REQUEST", config, undefined, {
    data: { message, statusCode: status },
    status,
    statusText: message,
    headers: {},
    config,
  });

export const mobileMockAdapter: AxiosAdapter = async (config) => {
  const method = (config.method || "get").toLowerCase();
  const path = getPath(config.url);
  const body = parseBody(config.data);

  if (method === "post" && path === "/auth/sign-in") {
    const email = String(body.email || "").toLowerCase();
    if (email.includes("admin")) {
      throw fail(config, 403, "Tài khoản Admin không được dùng Mobile App.");
    }
    return ok(config, {
      accessToken: "mock-mobile-access-token",
      refreshToken: "mock-mobile-refresh-token",
      user: MOCK_MOBILE_USER,
    });
  }
  if (method === "post" && (path === "/auth/sign-up" || path === "/auth/owner-register")) {
    return ok(config, { message: `OTP demo: ${MOCK_OTP}` }, 201);
  }
  if (method === "post" && (path === "/auth/verify-email" || path === "/otp/verify")) {
    return ok(config, { verified: true, resetToken: "mock-reset" });
  }
  if (method === "post" && path === "/otp/send") {
    return ok(config, { message: `OTP demo: ${MOCK_OTP}` });
  }
  if (method === "post" && (path === "/auth/refresh-token" || path === "/auth/logout" || path === "/auth/reset-password")) {
    return ok(config, {
      accessToken: "mock-mobile-access-token-refreshed",
      refreshToken: "mock-mobile-refresh-token-refreshed",
      message: "OK",
    });
  }

  if (method === "get" && path === "/users/me") {
    return ok(config, MOCK_MOBILE_USER);
  }
  if (method === "patch" && path === "/users/me") {
    return ok(config, { ...MOCK_MOBILE_USER, ...body });
  }
  if (method === "get" && path === "/notifications/me") {
    return ok(config, {
      items: notifications,
      unreadCount: notifications.filter((n) => !n.isRead).length,
    });
  }
  const readNotif = path.match(/^\/notifications\/(\d+)\/read$/);
  if (method === "patch" && readNotif) {
    const id = Number(readNotif[1]);
    notifications = notifications.map((n) => (n.id === id ? { ...n, isRead: true } : n));
    return ok(config, { success: true });
  }

  if (method === "get" && path === "/locations/location-types") {
    return ok(config, MOCK_MOBILE_LOCATION_TYPES);
  }
  if (method === "get" && path === "/services") {
    return ok(config, MOCK_MOBILE_SERVICES);
  }
  if (method === "get" && path === "/locations") {
    const data = MOCK_MOBILE_LOCATIONS.map((l) => ({
      ...l,
      isFavourite: favIds.includes(l.id),
    }));
    return ok(config, { data, meta: { page: 1, limit: 20, total: data.length, totalPages: 1 } });
  }
  const favMatch = path.match(/^\/locations\/(\d+)\/toggle-favourite$/);
  if (method === "post" && favMatch) {
    const id = Number(favMatch[1]);
    const exists = favIds.includes(id);
    favIds = exists ? favIds.filter((f) => f !== id) : [...favIds, id];
    return ok(config, { isFavourite: !exists });
  }
  const locDetail = path.match(/^\/locations\/(\d+)$/);
  if (method === "get" && locDetail) {
    const id = Number(locDetail[1]);
    const found = MOCK_MOBILE_LOCATIONS.find((l) => l.id === id);
    if (!found) throw fail(config, 404, "Không tìm thấy địa điểm.");
    return ok(config, { ...found, isFavourite: favIds.includes(found.id) });
  }

  if (method === "get" && path === "/booking/available-rooms") {
    return ok(config, { availableRooms: 3, maxQuantity: 5 });
  }
  if (method === "get" && path === "/booking/me") {
    return ok(config, { data: bookings, items: bookings });
  }
  if (method === "post" && path === "/booking") {
    const code = `SHB-${new Date().toISOString().slice(0, 10).replace(/-/g, "")}-${Math.floor(10 + Math.random() * 89)}`;
    const newBooking = {
      id: Date.now(),
      bookingCode: code,
      locationId: Number(body.locationId || 1),
      location: {
        id: 1,
        name: MOCK_MOBILE_LOCATIONS[0].name,
        address: MOCK_MOBILE_LOCATIONS[0].address.fullAddress,
        thumbnailUrl: MOCK_MOBILE_LOCATIONS[0].thumbnailMedia.url,
      },
      bookingType: String(body.bookingType || "NIGHTLY"),
      startDate: String(body.startDate || "2026-12-23"),
      endDate: String(body.endDate || "2026-12-24"),
      guestCount: Number(body.guestCount || 2),
      roomNumber: Number(body.quantity || 1),
      totalAmount: 890000,
      depositAmount: 133500,
      status: "CREATED",
      paymentStatus: "UNPAID",
      createdAt: new Date().toISOString(),
    };
    bookings = [newBooking, ...bookings];
    return ok(config, newBooking, 201);
  }
  const ticketMatch = path.match(/^\/booking\/([^/]+)\/ticket$/);
  if (method === "get" && ticketMatch) {
    return ok(config, {
      bookingCode: ticketMatch[1],
      qrToken: `STH-QR.${ticketMatch[1]}.MOCKSIG`,
      status: "CONFIRMED",
    });
  }

  if (method === "post" && path === "/transactions/checkout") {
    return ok(config, {
      orderCode: Math.floor(100000 + Math.random() * 899999),
      bookingCode: String(body.bookingCode || ""),
      amount: 133500,
      qrCode: "00020101021238570010A000000727012700069704220113STAYHUBMOCK6304MOCK",
      expiredAt: new Date(Date.now() + 10 * 60 * 1000).toISOString(),
    });
  }
  if (method === "post" && path === "/transactions/cancel-booking") {
    return ok(config, { message: "Đã hủy đơn (Mock)." });
  }

  if (method === "get" && path.startsWith("/location-reviews/location/")) {
    return ok(config, { data: reviews, items: reviews, total: reviews.length });
  }
  if (method === "post" && path === "/location-reviews") {
    const item = {
      id: Date.now(),
      locationId: Number(body.locationId || 1),
      userId: MOCK_MOBILE_USER.id,
      userFullName: MOCK_MOBILE_USER.fullName,
      rating: Number(body.rating || 5),
      comment: String(body.comment || ""),
      createdAt: new Date().toISOString(),
    };
    reviews = [item, ...reviews];
    return ok(config, item, 201);
  }
  const reportMatch = path.match(/^\/location-reviews\/(\d+)\/report$/);
  if (method === "post" && reportMatch) {
    reports.push({
      id: Date.now(),
      reviewId: Number(reportMatch[1]),
      reason: String(body.reason || "SPAM"),
      note: body.note ? String(body.note) : undefined,
    });
    return ok(config, { message: "Đã gửi báo cáo đánh giá (Mock)." }, 201);
  }

  return ok(config, { data: [], message: "OK (Mock)" });
};
