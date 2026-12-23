import { NavigatorScreenParams } from "@react-navigation/native";
import {
  BookingType,
  PaymentQRCodeState,
  PaymentResultState,
  UserBookingItem,
} from "@/shared/types";

export type AuthStackParamList = {
  SignIn: { email?: string } | undefined;
  SignUp: undefined;
  ForgotPassword: { email?: string } | undefined;
  OtpVerify: { email: string; purpose: "REG" | "RESET"; autoSend?: boolean };
  ResetPassword: { resetToken: string; email: string };
  OwnerRegister: undefined;
};

export type MainTabParamList = {
  HomeTab: undefined;
  MapTab:
    | {
        lat?: number;
        lng?: number;
        title?: string;
        locationId?: number;
      }
    | undefined;
  WishlistTab: undefined;
  ProfileTab: undefined;
};

export type RootStackParamList = {
  MainTabs: NavigatorScreenParams<MainTabParamList>;
  Auth: NavigatorScreenParams<AuthStackParamList>;
  LocationList: { keyword?: string; locationTypeId?: number } | undefined;
  LocationDetail: { locationId: number };
  LocationBooking: {
    locationId: number;
    bookingType?: BookingType;
    startDate?: string;
    endDate?: string;
    startTime?: string;
    endTime?: string;
    roomCount?: number;
  };
  PaymentQRCode: PaymentQRCodeState;
  PaymentResult: PaymentResultState;
  BookingTicket: { bookingCode: string; booking?: UserBookingItem };
  /** A new `refreshedAt` makes an open list reload from page 1. */
  MyBookings: { refreshedAt?: number } | undefined;
  EditProfile: undefined;
  ChangePassword: undefined;
  Notifications: undefined;
  Support: undefined;
  OwnerRequest: undefined;
};
