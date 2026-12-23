import { beforeEach, describe, expect, it, jest } from "@jest/globals";
import React from "react";
import { Alert, Image, Linking, Modal } from "react-native";
import { resolveMediaUrl } from "@/shared/utils/media";
import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react-native";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { bookingService } from "@/modules/booking/services/bookingService";
import { paymentService } from "@/modules/payment/services/paymentService";
import { GetUserBookingsResponse, UserBookingItem } from "@/shared/types";
import { ticketCache } from "@/modules/booking/utils/ticketUtils";
import { MyBookingsScreen } from "./MyBookingsScreen";

const futureDate = (days: number) =>
  new Date(Date.now() + days * 86_400_000).toISOString().slice(0, 10);

const makeBooking = (over: Partial<UserBookingItem> = {}): UserBookingItem => ({
  id: 9,
  bookingCode: "BK-9",
  bookingType: "NIGHTLY",
  startDate: futureDate(10),
  endDate: futureDate(11),
  roomNumber: 1,
  status: 3,
  totalAmount: 2000000,
  currency: "VND",
  createdAt: new Date().toISOString(),
  paymentStatus: 5,
  depositAmount: 300000,
  refundAmount: 300000,
  location: { id: 2, name: "Villa 9", price: 2000000, priceUnit: "đêm", area: 50, address: "DN", thumbnailUrl: "" },
  ...over,
});

const listOf = (data: UserBookingItem[], page = 1, totalPages = 1): GetUserBookingsResponse => ({
  data,
  meta: { page, limit: 20, total: data.length, totalPages },
  summary: { allCount: data.length, confirmedCount: 0, completedCount: 0, cancelledCount: 0 },
});

const fillAccount = async () => {
  fireEvent.press(await screen.findByLabelText("Chọn ngân hàng Vietcombank"));
  fireEvent.changeText(screen.getByLabelText("Số tài khoản nhận tiền"), "0123456789");
  fireEvent.changeText(screen.getByLabelText("Tên chủ tài khoản"), "Nguyen Van A");
};

/** The test Modal never reports its native dismissal. */
const finishSheetDismissal = () =>
  act(() => {
    screen.UNSAFE_getAllByType(Modal).forEach((m) => m.props.onDismiss?.());
  });

const renderScreen = (navigation = { navigate: jest.fn() }) => {
  const qc = new QueryClient({
    defaultOptions: {
      queries: { retry: false, gcTime: 0 },
      mutations: { retry: false, gcTime: 0 },
    },
  });
  const ui = (params?: { refreshedAt?: number }) => (
    <QueryClientProvider client={qc}>
      <MyBookingsScreen
        navigation={navigation as never}
        route={{ key: "mb", name: "MyBookings", params }}
      />
    </QueryClientProvider>
  );
  const view = render(ui());
  return {
    navigation,
    ...view,
    setParams: (params: { refreshedAt: number }) => view.rerender(ui(params)),
  };
};

describe("MyBookingsScreen (UC-04.3–UC-04.5)", () => {
  beforeEach(() => {
    jest.restoreAllMocks();
    jest.spyOn(paymentService, "getBanks").mockResolvedValue([]);
    jest.spyOn(Alert, "alert").mockImplementation(() => {});
  });

  it("shows CREATED tab, detail modal for all statuses, hides bank fields for unpaid cancel, and omits them on submit", async () => {
    jest.spyOn(bookingService, "getMyBookings").mockResolvedValue({
      data: [
        {
          id: 1,
          bookingCode: "BK-M-0",
          bookingType: "NIGHTLY",
          startDate: futureDate(5),
          endDate: futureDate(6),
          roomNumber: 1,
          status: 0,
          totalAmount: 1000000,
          currency: "VND",
          createdAt: new Date().toISOString(),
          holdExpiresAt: new Date(Date.now() + 9 * 60_000).toISOString(),
          paymentStatus: 0,
          depositAmount: 150000,
          location: { id: 1, name: "Villa Zero", price: 1000000, priceUnit: "đêm", area: 40, address: "HN", thumbnailUrl: "" },
        },
      ],
      meta: { page: 1, limit: 20, total: 1, totalPages: 1 },
      summary: { allCount: 1, pendingCount: 1, confirmedCount: 0, completedCount: 0, cancelledCount: 0 },
    });
    const cancelSpy = jest.spyOn(paymentService, "cancelBooking").mockResolvedValue({
      bookingCode: "BK-M-0",
      bookingStatus: 3,
      paymentStatus: 3,
      refundAmount: 0,
      cancellationFee: 0,
      refundPercentage: 0,
      refundRequestId: null,
      message: "Đã hủy",
    });

    const { getAllByText, getByText, queryByPlaceholderText } = renderScreen();

    await waitFor(() => {
      expect(getByText("Villa Zero")).toBeTruthy();
    });
    expect(getAllByText("Mới tạo").length).toBeGreaterThanOrEqual(1);
    expect(getByText("Xem chi tiết")).toBeTruthy();
    expect(getByText("Tiếp tục thanh toán")).toBeTruthy();

    fireEvent.press(getByText("Hủy đơn"));
    await waitFor(() => {
      expect(getByText("Đơn chưa thanh toán (hủy không mất phí).")).toBeTruthy();
    });
    expect(queryByPlaceholderText("Số tài khoản nhận tiền")).toBeNull();

    fireEvent.press(getByText("Xác nhận hủy phòng"));
    await waitFor(() => {
      expect(cancelSpy).toHaveBeenCalledWith({
        bookingCode: "BK-M-0",
        reason: "Khách hàng yêu cầu hủy",
      });
    });
  });

  it("blocks paid >=72h cancel when bank fields are missing and surfaces continue-payment error", async () => {
    jest.spyOn(bookingService, "getMyBookings").mockResolvedValue({
      data: [
        {
          id: 2,
          bookingCode: "BK-M-PAID",
          bookingType: "NIGHTLY",
          startDate: futureDate(10),
          endDate: futureDate(11),
          roomNumber: 1,
          status: 2,
          totalAmount: 2000000,
          currency: "VND",
          createdAt: new Date().toISOString(),
          paymentStatus: 1,
          depositAmount: 300000,
          location: { id: 2, name: "Villa Paid", price: 2000000, priceUnit: "đêm", area: 50, address: "DN", thumbnailUrl: "" },
        },
      ],
      meta: { page: 1, limit: 20, total: 1, totalPages: 1 },
      summary: { allCount: 1, pendingCount: 0, confirmedCount: 1, completedCount: 0, cancelledCount: 0 },
    });
    const cancelSpy = jest.spyOn(paymentService, "cancelBooking");

    const { getByText, getByPlaceholderText } = renderScreen();
    await waitFor(() => {
      expect(getByText("Villa Paid")).toBeTruthy();
    });

    fireEvent.press(getByText("Hủy đơn"));
    await waitFor(() => {
      expect(getByPlaceholderText("Số tài khoản nhận tiền")).toBeTruthy();
    });
    fireEvent.press(getByText("Xác nhận hủy phòng"));
    expect(cancelSpy).not.toHaveBeenCalled();
    expect(Alert.alert).toHaveBeenCalledWith(
      "Thiếu thông tin",
      expect.stringContaining("ngân hàng")
    );
  });
});

describe("MyBookingsScreen refunds", () => {
  beforeEach(() => {
    jest.restoreAllMocks();
    jest.spyOn(Alert, "alert").mockImplementation(() => {});
    jest
      .spyOn(paymentService, "getBanks")
      .mockResolvedValue([{ bin: "970436", name: "Vietcombank" }]);
  });

  const paid = { status: 2, paymentStatus: 1, refundAmount: null } as const;

  it("cancels with the chosen bank code", async () => {
    jest.spyOn(bookingService, "getMyBookings").mockResolvedValue(listOf([makeBooking(paid)]));
    const removeTicket = jest.spyOn(ticketCache, "remove").mockResolvedValue();
    let finish!: () => void;
    const cancel = jest
      .spyOn(paymentService, "cancelBooking")
      .mockReturnValue(
        new Promise((resolve) => {
          finish = () => resolve({ message: "Đã hủy" } as never);
        })
      );
    renderScreen();
    fireEvent.press(await screen.findByText("Hủy đơn"));
    await fillAccount();
    const confirm = screen.getByText("Xác nhận hủy phòng");
    fireEvent.press(confirm);
    fireEvent.press(confirm);
    await waitFor(() => expect(cancel).toHaveBeenCalledTimes(1));
    expect(cancel).toHaveBeenCalledWith({
      bookingCode: "BK-9",
      reason: "Khách hàng yêu cầu hủy",
      bankBin: "970436",
      accountNumber: "0123456789",
      accountHolder: "NGUYEN VAN A",
    });
    finish();
    await waitFor(() => expect(screen.queryByText("Xác nhận hủy phòng")).toBeNull());
    expect(removeTicket).toHaveBeenCalledWith("BK-9");
  });

  it.each([
    [400, true],
    [404, false],
    [409, false],
  ])("reloads when cancelling fails with %i; form stays open: %p", async (status, stays) => {
    const list = jest
      .spyOn(bookingService, "getMyBookings")
      .mockResolvedValue(listOf([makeBooking(paid)]));
    jest.spyOn(paymentService, "cancelBooking").mockRejectedValue({
      response: { status, data: { message: "Không hủy được" } },
    });
    renderScreen();
    fireEvent.press(await screen.findByText("Hủy đơn"));
    await fillAccount();
    fireEvent.press(screen.getByText("Xác nhận hủy phòng"));
    await waitFor(() => expect(list).toHaveBeenCalledTimes(2));
    expect(Alert.alert).toHaveBeenCalledWith("Hủy thất bại", "Không hủy được");
    expect(Boolean(screen.queryByText("Xác nhận hủy phòng"))).toBe(stays);
  });

  it("shows why a refund was rejected, who cancelled, and opens Zalo", async () => {
    const open = jest.spyOn(Linking, "openURL").mockResolvedValue(true);
    jest.spyOn(bookingService, "getMyBookings").mockResolvedValue(
      listOf([
        makeBooking({
          refundStatus: "REJECTED",
          refundRejectReason: "Đã nhận phòng",
          supportZalo: "0912345678",
          cancelledByAdmin: true,
          cancelReason: "Phòng gặp sự cố",
        }),
      ])
    );
    renderScreen();
    expect(await screen.findByText(/Đã từ chối hoàn tiền/)).toBeTruthy();
    expect(screen.getByText("Lý do từ chối: Đã nhận phòng")).toBeTruthy();
    expect(screen.getByText("Quản trị viên đã hủy đơn: Phòng gặp sự cố")).toBeTruthy();
    expect(screen.queryByText("Cập nhật tài khoản nhận tiền")).toBeNull();
    fireEvent.press(screen.getByText("Zalo hỗ trợ: 0912345678"));
    expect(open).toHaveBeenCalledWith("https://zalo.me/0912345678");
  });

  const needsBank = {
    refundStatus: "NEEDS_BANK_INFO",
    refundBankUpdateReason: "Sai tên",
  };

  it("drops loaded pages and refetches after an account update from page 2", async () => {
    const list = jest
      .spyOn(bookingService, "getMyBookings")
      .mockImplementation(async (params) =>
        params?.page === 2
          ? listOf([makeBooking({ id: 10, bookingCode: "BK-10", ...needsBank })], 2, 2)
          : listOf([makeBooking()], 1, 2)
      );
    jest
      .spyOn(paymentService, "updateRefundAccount")
      .mockResolvedValue({ bookingCode: "BK-10", refundStatus: "PENDING" });
    renderScreen();
    fireEvent.press(await screen.findByText("Tải thêm"));
    fireEvent.press(await screen.findByText("Cập nhật tài khoản nhận tiền"));
    expect(await screen.findByText("Lý do: Sai tên")).toBeTruthy();
    await fillAccount();
    fireEvent.press(screen.getByLabelText("Gửi tài khoản nhận tiền"));
    await waitFor(() =>
      expect(list).toHaveBeenLastCalledWith(expect.objectContaining({ page: 1 }))
    );
    expect(await screen.findByText("#BK-9")).toBeTruthy();
    expect(screen.queryByText("#BK-10")).toBeNull();
  });

  it("closes the detail before opening the account form", async () => {
    jest
      .spyOn(bookingService, "getMyBookings")
      .mockResolvedValue(listOf([makeBooking(needsBank)]));
    renderScreen();
    fireEvent.press(await screen.findByText("Xem chi tiết"));
    const sheet = within(screen.getByTestId("booking-detail"));
    fireEvent.press(sheet.getByText("Cập nhật tài khoản nhận tiền"));
    expect(screen.queryByTestId("booking-detail")).toBeNull();
    expect(screen.queryByText("Tài khoản nhận tiền hoàn")).toBeNull();
    finishSheetDismissal();
    expect(await screen.findByText("Tài khoản nhận tiền hoàn")).toBeTruthy();
  });
});

describe("MyBookingsScreen no-show", () => {
  beforeEach(() => {
    jest.restoreAllMocks();
    jest.spyOn(Alert, "alert").mockImplementation(() => {});
  });

  it("filters by no-show and claims arrival while the server allows it, even past the deadline", async () => {
    const list = jest.spyOn(bookingService, "getMyBookings").mockResolvedValue(
      listOf([
        makeBooking({
          status: 6,
          paymentStatus: 1,
          noShowState: "WAITING_GUEST",
          guestDeadline: "2020-01-01T17:30:00.000Z",
          canClaimArrival: true,
        }),
      ])
    );
    const claim = jest
      .spyOn(bookingService, "claimArrival")
      .mockResolvedValue({ bookingCode: "BK-9", status: 6, noShowState: "DISPUTED" });
    renderScreen();
    await screen.findByText("Villa 9");
    expect(screen.getAllByText("Khách không đến").length).toBe(2);
    fireEvent.press(screen.getAllByText("Khách không đến")[0]);
    await waitFor(() =>
      expect(list).toHaveBeenLastCalledWith(expect.objectContaining({ status: 6 }))
    );
    expect(await screen.findByText("Đang chờ bạn phản hồi")).toBeTruthy();
    expect(screen.getByText("Hạn phản hồi: 00:30 02/01/2020")).toBeTruthy();

    fireEvent.press(screen.getByText("Tôi đã đến"));
    fireEvent.changeText(await screen.findByLabelText("Mô tả việc bạn đã đến"), "Đã đến");
    const calls = list.mock.calls.length;
    fireEvent.press(screen.getByLabelText("Gửi phản hồi đã đến"));
    await waitFor(() => expect(claim).toHaveBeenCalledWith("BK-9", "Đã đến"));
    await waitFor(() => expect(list.mock.calls.length).toBeGreaterThan(calls));
  });

  it.each<[UserBookingItem["noShowState"], string]>([
    ["DISPUTED", "Đang chờ quản trị viên xem xét"],
    ["CLOSED", "Đã chốt là khách không đến"],
    [null, "Đã chốt là khách không đến"],
  ])("explains %s and offers no claim", async (noShowState, label) => {
    jest.spyOn(bookingService, "getMyBookings").mockResolvedValue(
      listOf([
        makeBooking({
          status: 6,
          noShowState,
          canClaimArrival: false,
          guestDeadline: "2020-01-01T17:30:00.000Z",
        }),
      ])
    );
    renderScreen();
    expect(await screen.findByText(label)).toBeTruthy();
    expect(screen.queryByText("Tôi đã đến")).toBeNull();
    expect(screen.queryByText(/Hạn phản hồi/)).toBeNull();
  });
});

describe("MyBookingsScreen freshness and hours", () => {
  beforeEach(() => {
    jest.restoreAllMocks();
    jest.spyOn(Alert, "alert").mockImplementation(() => {});
  });

  it("forgets the saved ticket when a 502 still cancelled the booking", async () => {
    const removeTicket = jest.spyOn(ticketCache, "remove").mockResolvedValue();
    jest
      .spyOn(bookingService, "getMyBookings")
      .mockResolvedValueOnce(listOf([makeBooking({ status: 1, paymentStatus: 0 })]))
      .mockResolvedValue(listOf([makeBooking()]));
    jest
      .spyOn(paymentService, "cancelBooking")
      .mockRejectedValue({ response: { status: 502, data: {} } });
    renderScreen();
    fireEvent.press(await screen.findByText("Hủy đơn"));
    fireEvent.press(screen.getByText("Xác nhận hủy phòng"));
    await waitFor(() => expect(removeTicket).toHaveBeenCalledWith("BK-9"));
    expect(Alert.alert).toHaveBeenCalledWith("Đã hủy đơn", expect.any(String));
  });

  it("forgets saved tickets of bookings the list shows as over", async () => {
    const removeTicket = jest.spyOn(ticketCache, "remove").mockResolvedValue();
    jest.spyOn(bookingService, "getMyBookings").mockResolvedValue(
      listOf([
        makeBooking({ id: 1, bookingCode: "BK-GONE", status: 3 }),
        makeBooking({ id: 2, bookingCode: "BK-LIVE", status: 2 }),
        makeBooking({ id: 3, bookingCode: "BK-NOSHOW", status: 6 }),
      ])
    );
    renderScreen();
    await screen.findByText("#BK-GONE");
    expect(removeTicket).toHaveBeenCalledWith("BK-GONE", "BK-NOSHOW");
  });

  it.each([
    ["forgets", 400, 1],
    ["keeps", 200, 0],
  ])(
    "%s the saved ticket of a booking that left a filtered list when the server answers %i",
    async (_verb, status, removals) => {
      const removeTicket = jest.spyOn(ticketCache, "remove").mockResolvedValue();
      jest.spyOn(ticketCache, "savedCodes").mockResolvedValue(["BK-LEFT"]);
      const getTicket = jest.spyOn(bookingService, "getBookingTicket");
      if (status === 200) getTicket.mockResolvedValue({} as never);
      else getTicket.mockRejectedValue({ response: { status } });
      jest
        .spyOn(bookingService, "getMyBookings")
        .mockResolvedValueOnce(
          listOf([
            makeBooking({ id: 1, bookingCode: "BK-LEFT", status: 2 }),
            makeBooking({ id: 2, bookingCode: "BK-UNSAVED", status: 2 }),
          ])
        )
        .mockResolvedValue(
          listOf([makeBooking({ id: 3, bookingCode: "BK-STAYS", status: 2 })])
        );
      const { setParams } = renderScreen();
      await screen.findByText("#BK-LEFT");
      setParams({ refreshedAt: 5 });
      expect(await screen.findByText("#BK-STAYS")).toBeTruthy();
      expect(screen.queryByText("#BK-LEFT")).toBeNull();
      await waitFor(() => expect(getTicket).toHaveBeenCalledTimes(1));
      expect(getTicket).toHaveBeenCalledWith("BK-LEFT");
      expect(removeTicket).toHaveBeenCalledTimes(removals);
    }
  );

  it("checks the saved ticket after a cancel the server refused", async () => {
    const removeTicket = jest.spyOn(ticketCache, "remove").mockResolvedValue();
    jest.spyOn(ticketCache, "savedCodes").mockResolvedValue(["BK-9"]);
    jest
      .spyOn(bookingService, "getBookingTicket")
      .mockRejectedValue({ response: { status: 400 } });
    jest
      .spyOn(bookingService, "getMyBookings")
      .mockResolvedValue(listOf([makeBooking({ status: 2, paymentStatus: 0 })]));
    jest
      .spyOn(paymentService, "cancelBooking")
      .mockRejectedValue({ response: { status: 409, data: {} } });
    renderScreen();
    fireEvent.press(await screen.findByText("Hủy đơn"));
    fireEvent.press(screen.getByText("Xác nhận hủy phòng"));
    await waitFor(() =>
      expect(bookingService.getBookingTicket).toHaveBeenCalledWith("BK-9")
    );
    await waitFor(() => expect(removeTicket).toHaveBeenLastCalledWith("BK-9"));
  });

  it("reloads from page 1 and closes the detail when a notification reopens it", async () => {
    const list = jest
      .spyOn(bookingService, "getMyBookings")
      .mockImplementation(async (params) =>
        params?.page === 2
          ? listOf([makeBooking({ id: 10, bookingCode: "BK-10" })], 2, 2)
          : listOf([makeBooking()], 1, 2)
      );
    const { setParams } = renderScreen();
    fireEvent.press(await screen.findByText("Tải thêm"));
    await screen.findByText("#BK-10");
    fireEvent.press(screen.getAllByText("Xem chi tiết")[0]);
    expect(screen.getByTestId("booking-detail")).toBeTruthy();

    setParams({ refreshedAt: 123 });
    await waitFor(() =>
      expect(list).toHaveBeenLastCalledWith(expect.objectContaining({ page: 1 }))
    );
    expect(await screen.findByText("#BK-9")).toBeTruthy();
    expect(screen.queryByTestId("booking-detail")).toBeNull();
    expect(screen.queryByText("#BK-10")).toBeNull();
  });

  it("shows the hours of an hourly booking in the list and the detail", async () => {
    jest.spyOn(bookingService, "getMyBookings").mockResolvedValue(
      listOf([
        makeBooking({
          bookingType: "HOURLY",
          startTime: "2026-12-23T15:00:00.000Z",
          endTime: "2026-12-23T19:00:00.000Z",
        }),
      ])
    );
    renderScreen();
    expect(
      await screen.findByText("22:00 23/12/2026 – 02:00 24/12/2026")
    ).toBeTruthy();
    fireEvent.press(screen.getByText("Xem chi tiết"));
    expect(screen.getByText("Nhận phòng: 22:00 23/12/2026")).toBeTruthy();
    expect(screen.getByText("Trả phòng: 02:00 24/12/2026")).toBeTruthy();
  });

  it("offers the saved tickets instead of claiming there are no bookings when offline", async () => {
    jest.spyOn(bookingService, "getMyBookings").mockRejectedValue(new Error("Network Error"));
    jest.spyOn(ticketCache, "savedCodes").mockResolvedValue(["BK-7", "BK-BROKEN"]);
    jest.spyOn(ticketCache, "get").mockImplementation(async (code) =>
      code === "BK-7"
        ? ({ bookingCode: "BK-7", location: { name: "Villa 7" } } as never)
        : null
    );
    const { navigation } = renderScreen();

    fireEvent.press(await screen.findByLabelText("Mở vé BK-7, Villa 7"));

    expect(navigation.navigate).toHaveBeenCalledWith("BookingTicket", { bookingCode: "BK-7" });
    expect(screen.queryByText("Chưa có đơn đặt phòng nào")).toBeNull();
    expect(screen.queryByLabelText(/BK-BROKEN/)).toBeNull();

    jest.spyOn(bookingService, "getMyBookings").mockResolvedValue(listOf([makeBooking()]));
    fireEvent.press(screen.getByText("Thử lại"));
    expect(await screen.findByText("Villa 9")).toBeTruthy();
    expect(screen.queryByLabelText("Mở vé BK-7, Villa 7")).toBeNull();
  });

  it("loads a photo stored on our own server", async () => {
    const booking = makeBooking();
    jest.spyOn(bookingService, "getMyBookings").mockResolvedValue(
      listOf([
        { ...booking, location: { ...booking.location, thumbnailUrl: "uploads/villa.jpg" } },
      ])
    );
    renderScreen();
    await screen.findByText("Villa 9");
    expect(screen.UNSAFE_getAllByType(Image)[0].props.source).toEqual({
      uri: resolveMediaUrl("uploads/villa.jpg"),
    });
  });
});
