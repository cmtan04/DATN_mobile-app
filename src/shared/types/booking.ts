// ==========================================
// BOOKING TYPES & ENUMS
// ==========================================

export const BookingStatus = {
  CREATED: 0,
  PENDING_PAYMENT: 1,
  CONFIRMED: 2,
  CANCELLED: 3,
  COMPLETED: 4,
  CHECKED_IN: 5,
  NO_SHOW: 6,
} as const;

export type BookingStatusType = (typeof BookingStatus)[keyof typeof BookingStatus];

export type BookingStatusString =
  | "CREATED"
  | "PENDING_PAYMENT"
  | "CONFIRMED"
  | "CHECKED_IN"
  | "CANCELLED"
  | "EXPIRED"
  | "COMPLETED"
  | "NO_SHOW";

export interface BookingTicketResponse {
  bookingId: number;
  bookingCode: string;
  qrTicketToken: string;
  status: BookingStatusType;
  bookingType: BookingType;
  startDate: string | null;
  endDate: string | null;
  startTime: string | null;
  endTime: string | null;
  roomNumber: number;
  totalAmount: number;
  depositAmount: number;
  checkedInAt: string | null;
  checkedOutAt: string | null;
  location: {
    id: number;
    name: string;
    address: string;
  };
  guest: {
    id: number;
    fullName: string;
    phoneNumber: string | null;
    email: string;
  };
  owner?: { fullName: string | null; phoneNumber: string | null } | null;
  /** When the server starts returning the host's phone number. */
  contactOpensAt?: string | null;
}

export type BookingType = "HOURLY" | "NIGHTLY";

export interface GetAvailableRoomsRequest {
  locationId: number | string;
  bookingType?: BookingType;
  startDate?: string; // YYYY-MM-DD
  endDate?: string; // YYYY-MM-DD
  startTime?: string; // HH:mm or ISO timestamp
  endTime?: string; // HH:mm or ISO timestamp
  roomCount?: number;
}

export interface GetAvailableRoomsResponse {
  availableRooms: number;
  bookingType?: BookingType;
  unitPrice?: number;
  durationUnits?: number;
  roomCount?: number;
  estimatedTotal?: number;
  depositAmount?: number;
}

export interface CreateBookingRequest {
  locationId: number;
  bookingType?: BookingType;
  startDate?: string;
  endDate?: string;
  startTime?: string;
  endTime?: string;
  roomNumber: number;
  note?: string;
  totalAmount?: number;
  currency?: string;
}

export interface CreateBookingResponse {
  id?: number;
  bookingCode: string;
  bookingType?: BookingType;
  locationId: number;
  startDate?: string;
  endDate?: string;
  startTime?: string | null;
  endTime?: string | null;
  roomNumber: number;
  note?: string | null;
  status: BookingStatusString | number;
  totalAmount: number;
  depositAmount?: number;
  holdExpiresAt?: string | null;
  currency: string;
}

export interface Booking {
  id: number;
  bookingCode: string;
  locationId: number;
  startDate: string;
  endDate: string;
  roomNumber: number;
  note?: string;
  status: BookingStatusString;
  totalAmount: number;
  currency: string;
}

export interface LocationSummary {
  id: number;
  name: string;
  price: number;
  priceUnit: string;
  area: number;
  address: string;
  thumbnailUrl: string;
}

export type RefundStatus =
  | "PENDING"
  | "PROCESSING"
  | "MANUAL"
  | "FAILED"
  | "NEEDS_BANK_INFO"
  | "COMPLETED"
  | "REJECTED"
  | "CANCELLED";

export type NoShowState = "WAITING_GUEST" | "DISPUTED" | "CLOSED";

export interface UserBookingItem {
  id: number;
  bookingCode: string;
  bookingType?: BookingType;
  startDate: string;
  endDate: string;
  startTime?: string | null;
  endTime?: string | null;
  roomNumber: number;
  note?: string;
  status: BookingStatusType;
  totalAmount: number;
  currency: string;
  createdAt: string;
  holdExpiresAt?: string | null;
  paymentStatus?: number | null;
  depositAmount?: number | null;
  paidAt?: string | null;
  refundStatus?: RefundStatus | (string & {}) | null;
  refundAmount?: number | null;
  refundRejectReason?: string | null;
  refundBankUpdateReason?: string | null;
  supportZalo?: string | null;
  cancelledByAdmin?: boolean;
  cancelReason?: string | null;
  noShowState?: NoShowState | null;
  guestDeadline?: string | null;
  canClaimArrival?: boolean;
  location: LocationSummary;
}

export interface ArrivalClaimResponse {
  bookingCode: string;
  status: BookingStatusType;
  noShowState: NoShowState;
}

export interface BookingSummaryDto {
  allCount: number;
  pendingCount?: number;
  confirmedCount: number;
  completedCount: number;
  cancelledCount: number;
  noShowCount?: number;
}

export interface BookingMetaDto {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface GetUserBookingsParams {
  page?: number;
  limit?: number;
  status?: BookingStatusType;
  search?: string;
}

export interface GetUserBookingsResponse {
  data: UserBookingItem[];
  meta: BookingMetaDto;
  summary: BookingSummaryDto;
}
