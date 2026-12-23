import { describe, it, expect, jest, beforeEach } from "@jest/globals";
import React from "react";
import { Alert } from "react-native";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, fireEvent, render, renderHook, screen, waitFor } from "@testing-library/react-native";
import { LocationCard } from "./LocationCard";
import { useFavoriteAction } from "@/shared/hooks/useFavoriteAction";
import {
  LOCATION_CATALOG_KEYS,
  locationCatalog,
} from "@/shared/api/locationCatalog";
import { useAuthStore, setLogoutCleanupHandler } from "@/shared/stores/authStore";
import { BASE_URL } from "@/shared/api/axiosClient";

const mockNavigate = jest.fn();

jest.mock("@react-navigation/native", () => ({
  useNavigation: () => ({ navigate: mockNavigate }),
}));

jest.mock("@/shared/api/locationCatalog", () => {
  const actual = jest.requireActual(
    "@/shared/api/locationCatalog"
  ) as typeof import("@/shared/api/locationCatalog");
  return {
    ...actual,
    locationCatalog: {
      ...actual.locationCatalog,
      toggleFavorite: jest.fn(),
    },
  };
});

describe("LocationCard & useFavoriteAction", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    act(() => {
      useAuthStore.setState({
        user: null,
        isAuthenticated: false,
        isLoading: false,
      });
    });
  });

  it("renders 'Chưa có đánh giá', resolves relative thumbnail URL, and shows 'Hiện không khả dụng' badge with enabled heart button", () => {
    const onToggleFavorite = jest.fn();
    render(
      <LocationCard
        variant="list"
        location={{
          id: 7,
          name: "Locked Villa",
          price: 900000,
          averageRating: 0,
          isFavourite: true,
          isActive: false,
          isLocked: true,
          thumbnailMedia: { id: 1, type: "IMAGE", url: "/uploads/cover.jpg" },
        }}
        onPress={jest.fn()}
        onToggleFavorite={onToggleFavorite}
      />
    );

    expect(screen.getByText("Chưa có đánh giá")).toBeTruthy();
    expect(screen.queryByText("5.0")).toBeNull();
    expect(screen.getByText("Hiện không khả dụng")).toBeTruthy();

    const img = screen.getByTestId("location-card-image");
    expect(img.props.source.uri).toBe(`${BASE_URL}/uploads/cover.jpg`);

    fireEvent.press(screen.getByTestId("location-card-heart-btn"));
    expect(onToggleFavorite).toHaveBeenCalledTimes(1);
  });

  it("names the unit the listed price is for", () => {
    const place = { id: 7, name: "Phòng họp", price: 150000 };
    const card = (priceUnit: string) => (
      <LocationCard
        location={{ ...place, priceUnit }}
        onPress={jest.fn()}
        onToggleFavorite={jest.fn()}
      />
    );
    const { rerender } = render(card("VND/giờ"));
    expect(screen.getByText(/\/ giờ/)).toBeTruthy();
    rerender(card("VND"));
    expect(screen.getByText(/\/ đêm/)).toBeTruthy();
  });

  it("guest favorite tap shows reminder alert and navigates to Auth -> SignIn with 0 API calls (Q-02=A)", () => {
    const alertSpy = jest.spyOn(Alert, "alert").mockImplementation(() => {});
    const qc = new QueryClient();
    const wrapper = ({ children }: { children: React.ReactNode }) => (
      <QueryClientProvider client={qc}>{children}</QueryClientProvider>
    );

    const { result } = renderHook(() => useFavoriteAction(), { wrapper });

    act(() => {
      result.current.toggleFavorite(12);
    });

    expect(locationCatalog.toggleFavorite).not.toHaveBeenCalled();
    expect(alertSpy).toHaveBeenCalledWith(
      "Yêu cầu đăng nhập",
      expect.stringContaining("đăng nhập")
    );
    expect(mockNavigate).toHaveBeenCalledWith("Auth", { screen: "SignIn" });
    alertSpy.mockRestore();
  });

  it("optimistically updates cached locations, rolls back on API failure, and clears cached flags on logout", async () => {
    const alertSpy = jest.spyOn(Alert, "alert").mockImplementation(() => {});
    act(() => {
      useAuthStore.setState({
        user: { id: 1, email: "a@b.com", role: "USER" } as any,
        isAuthenticated: true,
        isLoading: false,
      });
    });

    const qc = new QueryClient({
      defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
    });
    setLogoutCleanupHandler(() => qc.clear());

    const listKey = LOCATION_CATALOG_KEYS.list({ limit: 6 });
    qc.setQueryData(listKey, {
      data: [{ id: 12, name: "Pine Villa", price: 500000, isFavourite: false }],
      meta: { page: 1, limit: 6, total: 1, totalPages: 1 },
    });

    let rejectToggle: (err: unknown) => void;
    (locationCatalog.toggleFavorite as jest.Mock<any>).mockReturnValueOnce(
      new Promise((_, reject) => {
        rejectToggle = reject;
      })
    );

    const wrapper = ({ children }: { children: React.ReactNode }) => (
      <QueryClientProvider client={qc}>{children}</QueryClientProvider>
    );

    const { result } = renderHook(() => useFavoriteAction(), { wrapper });

    act(() => {
      result.current.toggleFavorite(12);
    });

    // Optimistic flip true
    await waitFor(() => {
      const updated = qc.getQueryData<any>(listKey);
      expect(updated.data[0].isFavourite).toBe(true);
    });

    // Reject -> rollback back to false
    await act(async () => {
      rejectToggle!({ response: { data: { message: "Lỗi cập nhật tim" } } });
    });

    await waitFor(() => {
      const rolledBack = qc.getQueryData<any>(listKey);
      expect(rolledBack.data[0].isFavourite).toBe(false);
    });
    expect(alertSpy).toHaveBeenCalledWith("Lỗi", "Lỗi cập nhật tim");

    // Logout clears cached isFavourite data
    await act(async () => {
      await useAuthStore.getState().logout();
    });
    expect(qc.getQueryData(listKey)).toBeUndefined();
    alertSpy.mockRestore();
  });
});
