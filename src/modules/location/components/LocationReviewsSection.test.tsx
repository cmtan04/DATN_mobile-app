import React from "react";
import { beforeEach, describe, expect, it, jest } from "@jest/globals";
import { fireEvent, render, waitFor } from "@testing-library/react-native";
import { useAuthStore } from "@/shared/stores/authStore";
import { reviewService } from "../services/reviewService";
import { LocationReviewsSection } from "./LocationReviewsSection";

jest.mock("../services/reviewService", () => ({
  reviewService: {
    getLocationReviews: jest.fn(),
    reportReview: jest.fn(),
  },
}));

const getReviewsMock = reviewService.getLocationReviews as jest.MockedFunction<
  typeof reviewService.getLocationReviews
>;
const reportReviewMock = reviewService.reportReview as jest.MockedFunction<
  typeof reviewService.reportReview
>;

describe("LocationReviewsSection (UC-06)", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    useAuthStore.setState({ isAuthenticated: true });
    getReviewsMock.mockResolvedValue({
      items: [
        {
          id: 1,
          userId: 5,
          locationId: 10,
          bookingId: 99,
          rating: 5,
          comment: "Sạch đẹp",
          ownerReply: "Cảm ơn bạn",
          repliedAt: "2026-12-21T08:00:00.000Z",
          isHidden: false,
          createdAt: "2026-12-20T08:00:00.000Z",
          updatedAt: "2026-12-21T08:00:00.000Z",
          userFullName: "Nguyen Van A",
          userAvatarUrl: null,
        },
      ],
      total: 1,
      page: 1,
      limit: 10,
      averageRating: 5,
      ratingBreakdown: { 1: 0, 2: 0, 3: 0, 4: 0, 5: 1 },
    });
  });

  it("renders breakdown, repliedAt, filters by star, and submits report", async () => {
    reportReviewMock.mockResolvedValueOnce({ id: 7, status: "PENDING" });
    const { findByText, getByLabelText, getByPlaceholderText, getByText } = render(
      <LocationReviewsSection locationId={10} initialAverageRating={4.5} />
    );

    expect(await findByText("Sạch đẹp")).toBeTruthy();
    expect(getByText("5★: 1")).toBeTruthy();
    expect(getByText(/Phản hồi của chủ cơ sở · \d{2}:\d{2} 21\/12\/2026/)).toBeTruthy();

    fireEvent.press(getByText("5 sao"));
    await waitFor(() => {
      expect(getReviewsMock).toHaveBeenCalledWith(10, {
        page: 1,
        limit: 10,
        rating: 5,
      });
    });

    fireEvent.press(getByLabelText("Báo cáo đánh giá"));
    fireEvent.changeText(
      getByPlaceholderText("Mô tả lý do vi phạm hoặc spam..."),
      "Spam"
    );
    fireEvent.press(getByText("Gửi báo cáo"));

    await waitFor(() => {
      expect(reportReviewMock).toHaveBeenCalledWith(1, "Spam");
    });
  });
});
