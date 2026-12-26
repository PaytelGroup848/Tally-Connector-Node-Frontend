import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import useAuthStore from "../store/authStore";
import {
  createTopupRequest,
  fetchTopupRequests,
  fetchWalletOverview,
  fetchWalletPricing,
  fetchWalletTransactionDetails,
  fetchWalletTransactions,
} from "../services/walletApi";

export function useWalletOverview() {
  const accessToken = useAuthStore((state) => state.accessToken);

  return useQuery({
    queryKey: ["walletOverview"],
    queryFn: () => fetchWalletOverview(accessToken),
    enabled: !!accessToken,
  });
}

/**
 * Reusable wallet balance query shared by Collect Payments, My E-Way Bill and
 * the Wallet page. Reuses the single ["walletOverview"] cache entry so every
 * module reads the same backend-computed balance and stays in sync after any
 * debit / top-up / refund / adjustment invalidation.
 */
export function useWalletBalance() {
  const accessToken = useAuthStore((state) => state.accessToken);

  return useQuery({
    queryKey: ["walletOverview"],
    queryFn: () => fetchWalletOverview(accessToken),
    enabled: !!accessToken,
    select: (overview) => {
      const coins = Number(overview?.balanceCoins) || 0;
      return {
        coins,
        balance: coins,
        currency: "INR",
        balanceINR: Number(overview?.balanceINR) || coins,
        isSufficient: coins > 0,
      };
    },
  });
}

export function useWalletPricing() {
  const accessToken = useAuthStore((state) => state.accessToken);

  return useQuery({
    queryKey: ["walletPricing"],
    queryFn: () => fetchWalletPricing(accessToken),
    enabled: !!accessToken,
    staleTime: 5 * 60 * 1000,
  });
}

export function useTopupRequests(filters = {}) {
  const accessToken = useAuthStore((state) => state.accessToken);
  const { status = "", q = "", page = 1, limit = 10 } = filters;

  return useQuery({
    queryKey: ["walletTopupRequests", status, q, page, limit],
    queryFn: () => fetchTopupRequests(accessToken, { status, q, page, limit }),
    enabled: !!accessToken,
    placeholderData: keepPreviousData,
  });
}

export function useWalletTransactions(filters = {}) {
  const accessToken = useAuthStore((state) => state.accessToken);
  const { type = "", service = "", page = 1, limit = 10 } = filters;

  return useQuery({
    queryKey: ["walletTransactions", type, service, page, limit],
    queryFn: () => fetchWalletTransactions(accessToken, { type, service, page, limit }),
    enabled: !!accessToken,
    placeholderData: keepPreviousData,
  });
}

export function useWalletTransactionDetails(id) {
  const accessToken = useAuthStore((state) => state.accessToken);

  return useQuery({
    queryKey: ["walletTransaction", id],
    queryFn: () => fetchWalletTransactionDetails(accessToken, id),
    enabled: !!accessToken && !!id,
  });
}

export function useCreateTopupRequest() {
  const accessToken = useAuthStore((state) => state.accessToken);
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload) => createTopupRequest(accessToken, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["walletOverview"] });
      queryClient.invalidateQueries({ queryKey: ["walletTopupRequests"] });
    },
  });
}

