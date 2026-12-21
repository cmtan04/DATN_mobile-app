import React from "react";
import { afterEach, describe, expect, it, jest } from "@jest/globals";
import { fireEvent, render, waitFor } from "@testing-library/react-native";
import { axiosClient } from "@/shared/api/axiosClient";
import { useAuthStore } from "@/shared/stores/authStore";
import { LocationReviewsSection } from "@/modules/location/components/LocationReviewsSection";

describe("UC-06 offline E2E: reviews breakdown, filter, and report", () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it("loads reviews, applies star filter, and submits report", async () => {
    useAuthStore.setState({ isAuthenticated: true });
    const getSpy = jest.spyOn(axiosClient, "get").mockResolvedValue({
      data: {
        items: [
          {
            id: 12,
            userId: 5,
            locationId: 10,
            bookingId: 99,
            rating: 4,
            comment: "Rất ổn",
            ownerReply: null,
            repliedAt: null,
            isHidden: false,
            createdAt: "2026-12-20T08:00:00.000Z",
            updatedAt: "2026-12-20T08:00:00.000Z",
            userFullName: "Khach E2E",
            userAvatarUrl: null,
          },
        ],
        total: 1,
        page: 1,
        limit: 10,
        averageRating: 4,
        ratingBreakdown: { 1: 0, 2: 0, 3: 0, 4: 1, 5: 0 },
      },
    });
    const postSpy = jest.spyOn(axiosClient, "post").mockResolvedValueOnce({
      data: { id: 1, status: "PENDING" },
    });

    const { findByText, getByLabelText, getByPlaceholderText, getByText } = render(
      <LocationReviewsSection locationId={10} />
    );

    expect(await findByText("Rất ổn")).toBeTruthy();
    expect(getByText("4★: 1")).toBeTruthy();

    fireEvent.press(getByText("4 sao"));
    await waitFor(() => {
      expect(getSpy).toHaveBeenCalledWith("/location-reviews/location/10", {
        params: { page: 1, limit: 10, rating: 4 },
      });
    });

    fireEvent.press(getByLabelText("Báo cáo đánh giá"));
    fireEvent.changeText(
      getByPlaceholderText("Mô tả lý do vi phạm hoặc spam..."),
      "Nghi vấn spam"
    );
    fireEvent.press(getByText("Gửi báo cáo"));
    await waitFor(() => {
      expect(postSpy).toHaveBeenCalledWith("/location-reviews/12/report", {
        reason: "Nghi vấn spam",
      });
    });
  });
});
