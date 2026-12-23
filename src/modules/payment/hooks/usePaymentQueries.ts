import { useMutation, useQuery } from "@tanstack/react-query";
import { UpdateRefundAccountRequest } from "@/shared/types";
import { paymentService } from "../services/paymentService";

export const useBanks = () =>
  useQuery({
    queryKey: ["banks"],
    queryFn: () => paymentService.getBanks(),
    staleTime: 24 * 3_600_000,
  });

export const useUpdateRefundAccount = () =>
  useMutation({
    mutationFn: (payload: UpdateRefundAccountRequest) =>
      paymentService.updateRefundAccount(payload),
  });
