import {
  Bank,
  BookingStatus,
  LocationQuestion,
  NotificationItem,
  UserBookingItem,
} from "@/shared/types";

export const MOCK_OTP = "123456";

export const MOCK_MOBILE_USER = {
  id: 101,
  email: "customer@stayhub.vn",
  fullName: "Nguyễn Minh Anh",
  phoneNumber: "0912345678",
  avatarUrl: null,
  role: 2,
  status: "ACTIVE",
  isEmailVerified: true,
};

export const MOCK_MOBILE_LOCATION_TYPES = [
  { id: 1, name: "Khách sạn Boutique", code: "HOTEL", typeUnit: "phòng", canHaveMultiRoom: true },
  { id: 2, name: "Căn hộ Studio", code: "STUDIO", typeUnit: "căn", canHaveMultiRoom: true },
  { id: 3, name: "Villa nghỉ dưỡng", code: "VILLA", typeUnit: "căn", canHaveMultiRoom: false },
  { id: 4, name: "Homestay", code: "HOMESTAY", typeUnit: "phòng", canHaveMultiRoom: true },
  { id: 5, name: "Workspace", code: "WORKSPACE", typeUnit: "chỗ", canHaveMultiRoom: true },
];

export const MOCK_MOBILE_SERVICES = [
  { id: 1, name: "Wi-Fi tốc độ cao", icon: "wifi", isActive: true },
  { id: 2, name: "Điều hòa 2 chiều", icon: "snow", isActive: true },
  { id: 3, name: "Bãi đỗ xe miễn phí", icon: "car", isActive: true },
  { id: 4, name: "Hồ bơi vô cực", icon: "water", isActive: true },
  { id: 5, name: "Tự nhận phòng 24/7", icon: "key", isActive: true },
];

export const MOCK_MOBILE_LOCATIONS = [
  {
    id: 1,
    name: "The Coastal Teal Suite — Hồ Tây",
    description: "Không gian boutique hướng Hồ Tây, đặt linh hoạt theo giờ hoặc theo đêm.",
    price: 890000,
    hourlyPrice: 220000,
    nightlyPrice: 890000,
    minHours: 2,
    bufferMinutes: 30,
    priceUnit: "đêm",
    area: 42,
    maxGuestCount: 3,
    quantity: 6,
    averageRating: 4.9,
    isFavourite: true,
    isActive: true,
    isLocked: false,
    address: {
      id: 1,
      fullAddress: "28 Quảng An, Tây Hồ, Hà Nội",
      province: "Hà Nội",
      district: "Tây Hồ",
      lat: 21.0641,
      lng: 105.8256,
      region: "north",
    },
    type: MOCK_MOBILE_LOCATION_TYPES[0],
    thumbnailMedia: { id: 11, type: "image", url: "https://images.unsplash.com/photo-1566073771259-6a8506099945?w=800" },
    media: [
      { id: 11, type: "image", url: "https://images.unsplash.com/photo-1566073771259-6a8506099945?w=800" },
      { id: 12, type: "image", url: "https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?w=800" },
    ],
    services: MOCK_MOBILE_SERVICES.map((s) => ({ ...s, isFree: true })),
    owner: { id: 102, fullName: "Trần Quốc Bảo", avatarUrl: null },
    createdAt: "2026-11-01T08:00:00.000Z",
  },
  {
    id: 2,
    name: "Sơn Trà Breeze Studio — Mỹ Khê",
    description: "Studio tối giản cách bãi biển Mỹ Khê 3 phút đi bộ, ban công đón gió biển.",
    price: 720000,
    hourlyPrice: 180000,
    nightlyPrice: 720000,
    minHours: 2,
    bufferMinutes: 30,
    priceUnit: "đêm",
    area: 36,
    maxGuestCount: 2,
    quantity: 4,
    averageRating: 4.8,
    isFavourite: false,
    isActive: true,
    isLocked: false,
    address: {
      id: 2,
      fullAddress: "112 Võ Nguyên Giáp, Sơn Trà, Đà Nẵng",
      province: "Đà Nẵng",
      district: "Sơn Trà",
      lat: 16.0605,
      lng: 108.2463,
      region: "central",
    },
    type: MOCK_MOBILE_LOCATION_TYPES[1],
    thumbnailMedia: { id: 21, type: "image", url: "https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?w=800" },
    media: [
      { id: 21, type: "image", url: "https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?w=800" },
    ],
    services: MOCK_MOBILE_SERVICES.map((s) => ({ ...s, isFree: true })),
    owner: { id: 102, fullName: "Trần Quốc Bảo", avatarUrl: null },
    createdAt: "2026-11-05T08:00:00.000Z",
  },
  {
    id: 3,
    name: "Saigon Horizon Loft — Quận 1",
    description: "Căn loft hiện đại trung tâm Quận 1, phù hợp công tác hoặc nghỉ trưa theo giờ.",
    price: 1150000,
    hourlyPrice: 280000,
    nightlyPrice: 1150000,
    minHours: 2,
    bufferMinutes: 30,
    priceUnit: "đêm",
    area: 54,
    maxGuestCount: 4,
    quantity: 5,
    averageRating: 4.7,
    isFavourite: true,
    isActive: true,
    isLocked: false,
    address: {
      id: 3,
      fullAddress: "45 Lý Tự Trọng, Quận 1, TP. Hồ Chí Minh",
      province: "TP. Hồ Chí Minh",
      district: "Quận 1",
      lat: 10.7769,
      lng: 106.7009,
      region: "south",
    },
    type: MOCK_MOBILE_LOCATION_TYPES[1],
    thumbnailMedia: { id: 31, type: "image", url: "https://images.unsplash.com/photo-1502672260266-1c1ef2d93688?w=800" },
    media: [
      { id: 31, type: "image", url: "https://images.unsplash.com/photo-1502672260266-1c1ef2d93688?w=800" },
    ],
    services: MOCK_MOBILE_SERVICES.map((s) => ({ ...s, isFree: true })),
    owner: { id: 102, fullName: "Trần Quốc Bảo", avatarUrl: null },
    createdAt: "2026-11-08T08:00:00.000Z",
  },
];

export const MOCK_BANKS: Bank[] = [
  { bin: "970436", name: "Vietcombank" },
  { bin: "970415", name: "VietinBank" },
  { bin: "970407", name: "Techcombank" },
  { bin: "970406", name: "Đông Á Bank" },
];

/** An instant `days` from now at the given UTC hour, so the demo never goes out of date. */
const at = (days: number, utcHour: number): string => {
  const date = new Date(Date.now() + days * 86_400_000);
  date.setUTCHours(utcHour, 0, 0, 0);
  return date.toISOString();
};
const day = (days: number) => at(days, 0).slice(0, 10);

const summaryOf = (location: (typeof MOCK_MOBILE_LOCATIONS)[number]) => ({
  id: location.id,
  name: location.name,
  price: location.price,
  priceUnit: location.priceUnit,
  area: location.area,
  address: location.address.fullAddress,
  thumbnailUrl: location.thumbnailMedia.url,
});

const makeBooking = (
  id: number,
  locationIndex: number,
  over: Partial<UserBookingItem>
): UserBookingItem => ({
  id,
  bookingCode: `SHB-DEMO-${id}`,
  bookingType: "NIGHTLY",
  // Always more than 24 hours away, so cancelling still refunds part of the deposit.
  startDate: day(2),
  endDate: day(3),
  roomNumber: 1,
  status: BookingStatus.CONFIRMED,
  totalAmount: 890000,
  depositAmount: 133500,
  currency: "VND",
  paymentStatus: 1,
  createdAt: at(-2, 7),
  location: summaryOf(MOCK_MOBILE_LOCATIONS[locationIndex]),
  ...over,
});

export const MOCK_MOBILE_BOOKINGS: UserBookingItem[] = [
  makeBooking(501, 0, {}),
  makeBooking(503, 2, {
    status: BookingStatus.CANCELLED,
    paymentStatus: 5,
    refundStatus: "NEEDS_BANK_INFO",
    refundAmount: 133500,
    refundBankUpdateReason: "Sai tên chủ tài khoản",
  }),
  makeBooking(504, 1, {
    startDate: day(-1),
    endDate: day(0),
    status: BookingStatus.NO_SHOW,
    noShowState: "WAITING_GUEST",
    guestDeadline: at(1, 5),
    canClaimArrival: true,
  }),
  makeBooking(502, 1, {
    bookingType: "HOURLY",
    startDate: day(-8),
    endDate: day(-8),
    startTime: at(-8, 7),
    endTime: at(-8, 10),
    status: BookingStatus.COMPLETED,
    totalAmount: 540000,
    depositAmount: 81000,
  }),
];

export const MOCK_MOBILE_QUESTIONS: LocationQuestion[] = [
  {
    id: 1,
    content: "Chỗ ở có chỗ đỗ ô tô không?",
    answer: "Có, bãi đỗ miễn phí ngay trước nhà.",
    answeredAt: at(-1, 3),
    createdAt: at(-2, 3),
    isMine: false,
    asker: { fullName: "Lê Hoàng Nam", avatarUrl: null },
  },
];

const makeNotification = (
  id: number,
  type: string,
  title: string,
  message: string,
  isRead = false
): NotificationItem => ({
  id,
  userId: 101,
  type,
  title,
  message,
  isRead,
  createdAt: at(-1, 7),
  updatedAt: at(-1, 7),
});

export const MOCK_MOBILE_NOTIFICATIONS: NotificationItem[] = [
  makeNotification(
    3,
    "REFUND_BANK_INFO_REQUIRED",
    "Cần cập nhật tài khoản nhận tiền",
    "Đơn SHB-DEMO-503 cần tài khoản nhận tiền đúng tên chủ tài khoản."
  ),
  makeNotification(
    1,
    "BOOKING_NO_SHOW",
    "Bạn bị ghi nhận không đến",
    "Đơn SHB-DEMO-504 đang chờ phản hồi của bạn."
  ),
  makeNotification(
    2,
    "PAYMENT_SUCCEEDED",
    "Thanh toán VietQR hoàn tất",
    "Giao dịch cọc 133.500đ qua PayOS đã được xác nhận.",
    true
  ),
];

export const MOCK_MOBILE_REVIEWS = [
  {
    id: 1,
    locationId: 1,
    userId: 101,
    userFullName: "Nguyễn Minh Anh",
    rating: 5,
    comment: "Phòng sạch đẹp, view Hồ Tây thư giãn, check-in QR nhanh.",
    createdAt: "2026-12-10T10:00:00.000Z",
  },
];
