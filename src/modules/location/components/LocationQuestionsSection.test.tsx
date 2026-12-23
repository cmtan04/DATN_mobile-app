import React from "react";
import { beforeEach, describe, expect, it, jest } from "@jest/globals";
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react-native";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useAuthStore } from "@/shared/stores/authStore";
import { GetLocationQuestionsResponse, LocationQuestion } from "@/shared/types";
import { questionService } from "../services/questionService";
import { LocationQuestionsSection } from "./LocationQuestionsSection";

const makeQuestion = (over: Partial<LocationQuestion> = {}): LocationQuestion => ({
  id: 1,
  content: "Có bếp không?",
  answer: "Có, đủ dụng cụ.",
  answeredAt: "2026-12-20T03:00:00.000Z",
  createdAt: "2026-12-19T03:00:00.000Z",
  isMine: false,
  asker: { fullName: "Lan", avatarUrl: null },
  ...over,
});
const pageOf = (
  data: LocationQuestion[],
  page = 1,
  totalPages = 1
): GetLocationQuestionsResponse => ({
  data,
  meta: { page, limit: 10, total: data.length, totalPages },
});

const onSignIn = jest.fn();
const makeClient = () =>
  new QueryClient({
    defaultOptions: {
      queries: { retry: false, gcTime: 0 },
      mutations: { gcTime: 0 },
    },
  });
const renderSection = (isOwner = false, client = makeClient()) =>
  render(
    <QueryClientProvider client={client}>
      <LocationQuestionsSection locationId={12} isOwner={isOwner} onSignIn={onSignIn} />
    </QueryClientProvider>
  );
const input = () => screen.getByLabelText("Nội dung câu hỏi");
const submit = () => fireEvent.press(screen.getByLabelText("Gửi câu hỏi"));
const signIn = (isAuthenticated: boolean) =>
  act(() =>
    useAuthStore.setState({
      user: isAuthenticated ? { id: 7, email: "a@b.vn", userRole: 2 } : null,
      isAuthenticated,
      isLoading: false,
    })
  );

describe("LocationQuestionsSection", () => {
  it("loads the newest answers when opened again, even from a fresh cache", async () => {
    signIn(true);
    jest
      .spyOn(questionService, "getLocationQuestions")
      .mockResolvedValueOnce(pageOf([makeQuestion({ answer: null, isMine: true })]))
      .mockResolvedValue(pageOf([makeQuestion({ isMine: true })]));
    const client = new QueryClient({
      defaultOptions: { queries: { retry: false, staleTime: 300_000 } },
    });
    renderSection(false, client);
    expect(await screen.findByText("Có bếp không?")).toBeTruthy();
    expect(screen.queryByText("Có, đủ dụng cụ.")).toBeNull();
    screen.unmount();

    renderSection(false, client);
    expect(await screen.findByText("Có, đủ dụng cụ.")).toBeTruthy();
    client.clear();
  });

  beforeEach(() => {
    jest.restoreAllMocks();
    onSignIn.mockClear();
    signIn(true);
  });

  it("lets a guest read, and asks them to sign in before asking", async () => {
    signIn(false);
    jest.spyOn(questionService, "getLocationQuestions").mockResolvedValue(pageOf([makeQuestion()]));
    renderSection();
    expect(await screen.findByText("Có bếp không?")).toBeTruthy();
    expect(screen.getByText("Có, đủ dụng cụ.")).toBeTruthy();
    expect(screen.queryByLabelText("Nội dung câu hỏi")).toBeNull();
    fireEvent.press(screen.getByText("Hỏi chủ phòng"));
    expect(onSignIn).toHaveBeenCalledTimes(1);
  });

  it("sends a question once, clears the box and shows it as waiting", async () => {
    const list = jest
      .spyOn(questionService, "getLocationQuestions")
      .mockResolvedValueOnce(pageOf([]))
      .mockResolvedValue(
        pageOf([makeQuestion({ id: 2, content: "Có chỗ đỗ xe?", answer: null, isMine: true })])
      );
    let finish!: () => void;
    const create = jest.spyOn(questionService, "createQuestion").mockReturnValue(
      new Promise((resolve) => {
        finish = () => resolve(makeQuestion({ id: 2 }));
      })
    );
    renderSection();
    expect(await screen.findByText("Chưa có câu hỏi nào.")).toBeTruthy();
    expect(input().props.maxLength).toBe(500);
    submit();
    expect(create).not.toHaveBeenCalled();

    fireEvent.changeText(input(), "  Có chỗ đỗ xe? ");
    submit();
    submit();
    await waitFor(() => expect(create.mock.calls).toEqual([[12, "Có chỗ đỗ xe?"]]));
    finish();
    expect(await screen.findByText("Đang chờ trả lời")).toBeTruthy();
    expect(screen.getByText("Câu hỏi của bạn")).toBeTruthy();
    expect(input().props.value).toBe("");
    expect(list).toHaveBeenCalledTimes(2);
  });

  it("keeps the text when the server refuses it", async () => {
    jest.spyOn(questionService, "getLocationQuestions").mockResolvedValue(pageOf([]));
    jest.spyOn(questionService, "createQuestion").mockRejectedValue({
      response: { status: 400, data: { message: "Không ghi thông tin liên hệ" } },
    });
    renderSection();
    fireEvent.changeText(input(), "Gọi 0912345678");
    submit();
    expect(await screen.findByText("Không ghi thông tin liên hệ")).toBeTruthy();
    expect(input().props.value).toBe("Gọi 0912345678");
  });

  it("loads more without repeating a question that moved between pages", async () => {
    jest
      .spyOn(questionService, "getLocationQuestions")
      .mockImplementation(async (_id, page) =>
        page === 2
          ? pageOf([makeQuestion(), makeQuestion({ id: 3, content: "Mấy giờ nhận phòng?" })], 2, 2)
          : pageOf([makeQuestion()], 1, 2)
      );
    renderSection();
    fireEvent.press(await screen.findByText("Xem thêm câu hỏi"));
    expect(await screen.findByText("Mấy giờ nhận phòng?")).toBeTruthy();
    expect(screen.getAllByText("Có bếp không?")).toHaveLength(1);
    expect(screen.queryByText("Xem thêm câu hỏi")).toBeNull();
  });

  it("offers a retry when loading fails", async () => {
    jest
      .spyOn(questionService, "getLocationQuestions")
      .mockRejectedValueOnce(new Error("Network Error"))
      .mockResolvedValue(pageOf([makeQuestion()]));
    renderSection();
    fireEvent.press(await screen.findByLabelText("Tải lại câu hỏi"));
    expect(await screen.findByText("Có bếp không?")).toBeTruthy();
  });

  it("does not let owners ask about their own place", async () => {
    jest.spyOn(questionService, "getLocationQuestions").mockResolvedValue(pageOf([makeQuestion()]));
    renderSection(true);
    expect(await screen.findByText("Có bếp không?")).toBeTruthy();
    expect(screen.queryByLabelText("Nội dung câu hỏi")).toBeNull();
    expect(screen.queryByText("Hỏi chủ phòng")).toBeNull();
  });
});
