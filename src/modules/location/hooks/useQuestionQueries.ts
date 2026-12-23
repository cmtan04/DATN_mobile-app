import { useInfiniteQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { questionService } from "../services/questionService";

export const questionsRootKey = ["location-questions"] as const;
const questionsKey = (locationId: number) => [...questionsRootKey, locationId] as const;

/** The server also returns the caller's own waiting questions, so each user has a cache. */
export const useLocationQuestions = (locationId: number, userId: number | null) =>
  useInfiniteQuery({
    queryKey: [...questionsKey(locationId), userId],
    queryFn: ({ pageParam }) =>
      questionService.getLocationQuestions(locationId, pageParam),
    initialPageParam: 1,
    // A guest often opens the place from "your question was answered".
    refetchOnMount: "always",
    getNextPageParam: ({ meta }) =>
      meta.page < meta.totalPages ? meta.page + 1 : undefined,
  });

export const useAskQuestion = (locationId: number) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (content: string) =>
      questionService.createQuestion(locationId, content),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: questionsKey(locationId) }),
  });
};
