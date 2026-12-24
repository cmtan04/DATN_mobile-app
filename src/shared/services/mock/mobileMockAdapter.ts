import { AxiosAdapter, AxiosError, AxiosResponse, InternalAxiosRequestConfig } from "axios";
import { BookingStatus, BookingTicketResponse, UnlockRequest, UserBookingItem } from "@/shared/types";
import {
  MOCK_BANKS,
  MOCK_MOBILE_BOOKINGS,
  MOCK_MOBILE_LOCATIONS,
  MOCK_MOBILE_LOCATION_TYPES,
  MOCK_MOBILE_NOTIFICATIONS,
  MOCK_MOBILE_QUESTIONS,
  MOCK_MOBILE_REVIEWS,
  MOCK_MOBILE_SERVICES,
  MOCK_MOBILE_USER,
  MOCK_OTP,
} from "./fixtures";

let favIds = MOCK_MOBILE_LOCATIONS.filter((l) => l.isFavourite).map((l) => l.id);
let bookings = [...MOCK_MOBILE_BOOKINGS];
let reviews = [...MOCK_MOBILE_REVIEWS];
let questions = [...MOCK_MOBILE_QUESTIONS];
let notifications = [...MOCK_MOBILE_NOTIFICATIONS];
/** Signing in with this email shows the locked state. */
const LOCKED_EMAIL = "locked@stayhub.vn";
let unlockRequest: UnlockRequest | null = null;
const reports: Array<{ id: number; reviewId: number; reason: string; note?: string }> = [];

export const resetMobileMockData = () => {
  favIds = MOCK_MOBILE_LOCATIONS.filter((l) => l.isFavourite).map((l) => l.id);
  bookings = [...MOCK_MOBILE_BOOKINGS];
  reviews = [...MOCK_MOBILE_REVIEWS];
  questions = [...MOCK_MOBILE_QUESTIONS];
  notifications = [...MOCK_MOBILE_NOTIFICATIONS];
  unlockRequest = null;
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

const fail = (
  config: InternalAxiosRequestConfig,
  status: number,
  message: string,
  extra: object = {}
) =>
  new AxiosError(message, "ERR_BAD_REQUEST", config, undefined, {
    data: { message, statusCode: status, ...extra },
    status,
    statusText: message,
    headers: {},
    config,
  });

/** Applies a change to one booking, or fails like the server when it no longer fits. */
const changeBooking = (
  config: InternalAxiosRequestConfig,
  code: string,
  allowed: (booking: UserBookingItem) => boolean,
  change: Partial<UserBookingItem>
) => {
  const found = bookings.find((b) => b.bookingCode === code);
  if (!found) throw fail(config, 404, "Không tìm thấy đơn đặt phòng.");
  if (!allowed(found)) throw fail(config, 409, "Đơn đã được xử lý.");
  bookings = bookings.map((b) => (b === found ? { ...b, ...change } : b));
};

export const mobileMockAdapter: AxiosAdapter = async (config) => {
  const method = (config.method || "get").toLowerCase();
  const path = getPath(config.url);
  const body = parseBody(config.data);

  if (method === "post" && path === "/auth/sign-in") {
    const email = String(body.email || "").toLowerCase();
    if (email.includes("admin")) {
      throw fail(config, 403, "Tài khoản Admin không được dùng Mobile App.");
    }
    if (email === LOCKED_EMAIL) {
      throw fail(config, 401, "Tài khoản đã bị khóa", {
        code: "AUTH_ACCOUNT_BLOCKED",
        lock: {
          reason: "Tài khoản mẫu để xem màn bị khóa",
          lockedAt: "2026-12-23T03:00:00.000Z",
          unlockRequest,
        },
      });
    }
    return ok(config, {
      accessToken: "mock-mobile-access-token",
      refreshToken: "mock-mobile-refresh-token",
      user: MOCK_MOBILE_USER,
    });
  }
  if (method === "post" && path === "/auth/unlock-requests") {
    if (String(body.email).toLowerCase() !== LOCKED_EMAIL) {
      throw fail(config, 409, "Tài khoản này không bị khóa");
    }
    if (unlockRequest) {
      throw fail(config, 409, "Bạn đã gửi yêu cầu mở khóa. Vui lòng đợi Quản trị viên xử lý.");
    }
    unlockRequest = {
      id: 1,
      message: String(body.message),
      status: "PENDING",
      rejectReason: null,
      createdAt: new Date().toISOString(),
      decidedAt: null,
    };
    return ok(config, unlockRequest, 201);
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
  if (method === "patch" && path === "/notifications/read-all") {
    const updated = notifications.filter((n) => !n.isRead).length;
    notifications = notifications.map((n) => ({ ...n, isRead: true }));
    return ok(config, { updated });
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
    const params = (config.params ?? {}) as { status?: number; search?: string };
    const search = (params.search ?? "").toLowerCase();
    const data = bookings.filter(
      (b) =>
        (params.status === undefined || b.status === params.status) &&
        `${b.bookingCode} ${b.location.name}`.toLowerCase().includes(search)
    );
    const count = (status: number) => bookings.filter((b) => b.status === status).length;
    return ok(config, {
      data,
      meta: { page: 1, limit: 20, total: data.length, totalPages: 1 },
      summary: {
        allCount: bookings.length,
        confirmedCount: count(BookingStatus.CONFIRMED),
        completedCount: count(BookingStatus.COMPLETED),
        cancelledCount: count(BookingStatus.CANCELLED),
        noShowCount: count(BookingStatus.NO_SHOW),
      },
    });
  }
  if (method === "post" && path === "/booking") {
    const code = `SHB-${new Date().toISOString().slice(0, 10).replace(/-/g, "")}-${Math.floor(10 + Math.random() * 89)}`;
    const location =
      MOCK_MOBILE_LOCATIONS.find((l) => l.id === Number(body.locationId)) ??
      MOCK_MOBILE_LOCATIONS[0];
    const today = new Date().toISOString().slice(0, 10);
    const newBooking: UserBookingItem = {
      ...MOCK_MOBILE_BOOKINGS[0],
      id: Date.now(),
      bookingCode: code,
      location: {
        id: location.id,
        name: location.name,
        price: location.price,
        priceUnit: location.priceUnit,
        area: location.area,
        address: location.address.fullAddress,
        thumbnailUrl: location.thumbnailMedia.url,
      },
      bookingType: body.bookingType === "HOURLY" ? "HOURLY" : "NIGHTLY",
      startDate: String(body.startDate || today),
      endDate: String(body.endDate || today),
      startTime: body.startTime ? String(body.startTime) : null,
      endTime: body.endTime ? String(body.endTime) : null,
      roomNumber: Number(body.roomNumber || body.quantity || 1),
      status: BookingStatus.CREATED,
      paymentStatus: 0,
      holdExpiresAt: new Date(Date.now() + 10 * 60_000).toISOString(),
      createdAt: new Date().toISOString(),
    };
    bookings = [newBooking, ...bookings];
    return ok(config, newBooking, 201);
  }
  const ticketMatch = path.match(/^\/booking\/([^/]+)\/ticket$/);
  if (method === "get" && ticketMatch) {
    const found = bookings.find((b) => b.bookingCode === decodeURIComponent(ticketMatch[1]));
    if (!found) throw fail(config, 404, "Không tìm thấy đơn đặt phòng.");
    const ticket: BookingTicketResponse = {
      bookingId: found.id,
      bookingCode: found.bookingCode,
      qrTicketToken: `STH1.${found.bookingCode}.MOCKSIG`,
      status: found.status,
      bookingType: found.bookingType ?? "NIGHTLY",
      startDate: found.startDate,
      endDate: found.endDate,
      startTime: found.startTime ?? null,
      endTime: found.endTime ?? null,
      roomNumber: found.roomNumber,
      totalAmount: found.totalAmount,
      depositAmount: found.depositAmount ?? 0,
      checkedInAt: null,
      checkedOutAt: null,
      location: found.location,
      guest: { ...MOCK_MOBILE_USER },
      owner: { fullName: "Trần Quốc Bảo", phoneNumber: "0987654321" },
      contactOpensAt: new Date(Date.now() - 3_600_000).toISOString(),
    };
    return ok(config, ticket);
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
    changeBooking(
      config,
      String(body.bookingCode),
      (b) => b.status < BookingStatus.CANCELLED,
      {
        status: BookingStatus.CANCELLED,
        ...(body.bankBin ? { paymentStatus: 5, refundStatus: "PENDING" } : {}),
      }
    );
    return ok(config, { message: "Đã hủy đơn (Mock)." });
  }
  if (method === "get" && path === "/banks") {
    return ok(config, MOCK_BANKS);
  }
  if (method === "put" && path === "/transactions/refund-account") {
    changeBooking(
      config,
      String(body.bookingCode),
      (b) => b.refundStatus === "NEEDS_BANK_INFO",
      { refundStatus: "PENDING", refundBankUpdateReason: null }
    );
    return ok(config, { bookingCode: body.bookingCode, refundStatus: "PENDING" });
  }
  const claimMatch = path.match(/^\/booking\/([^/]+)\/arrival-claim$/);
  if (method === "post" && claimMatch) {
    const bookingCode = decodeURIComponent(claimMatch[1]);
    changeBooking(config, bookingCode, (b) => Boolean(b.canClaimArrival), {
      noShowState: "DISPUTED",
      canClaimArrival: false,
    });
    return ok(config, { bookingCode, status: 6, noShowState: "DISPUTED" });
  }
  if (method === "get" && path.startsWith("/location-questions/location/")) {
    return ok(config, {
      data: questions,
      meta: { page: 1, limit: 10, total: questions.length, totalPages: 1 },
    });
  }
  if (method === "post" && path === "/location-questions") {
    const question = {
      id: Date.now(),
      content: String(body.content),
      answer: null,
      answeredAt: null,
      createdAt: new Date().toISOString(),
      isMine: true,
      asker: { fullName: MOCK_MOBILE_USER.fullName, avatarUrl: null },
    };
    questions = [question, ...questions];
    return ok(config, question, 201);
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
