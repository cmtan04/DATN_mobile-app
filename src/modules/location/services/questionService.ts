import { axiosClient } from "@/shared/api/axiosClient";
import { GetLocationQuestionsResponse, LocationQuestion } from "@/shared/types";

export const questionService = {
  getLocationQuestions: async (
    locationId: number,
    page = 1
  ): Promise<GetLocationQuestionsResponse> => {
    const response = await axiosClient.get<GetLocationQuestionsResponse>(
      `/location-questions/location/${locationId}`,
      { params: { page, limit: 10 } }
    );
    return response.data;
  },

  createQuestion: async (
    locationId: number,
    content: string
  ): Promise<LocationQuestion> => {
    const response = await axiosClient.post<LocationQuestion>("/location-questions", {
      locationId,
      content,
    });
    return response.data;
  },
};
