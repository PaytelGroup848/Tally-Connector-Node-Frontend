import { useEffect, useState } from "react";
import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import useAuthStore from "../store/authStore";
import {
  createTopupRequest,
  fetchPaymentQrObjectUrl,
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

/**
 * Loads the authenticated payment QR image as an object URL and revokes it on
 * unmount to avoid leaking blob URLs.
 */
export function usePaymentQr() {
  const accessToken = useAuthStore((state) => state.accessToken);
  const [qrUrl, setQrUrl] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!accessToken) return undefined;

    let isMounted = true;
    let objectUrl = "";

    setIsLoading(true);
    setError("");

    fetchPaymentQrObjectUrl(accessToken)
      .then((url) => {
        if (!isMounted) {
          URL.revokeObjectURL(url);
          return;
        }
        objectUrl = url;
        setQrUrl(url);
      })
      .catch((err) => {
        if (isMounted) setError(err?.message || "Failed to load QR code");
      })
      .finally(() => {
        if (isMounted) setIsLoading(false);
      });

    return () => {
      isMounted = false;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [accessToken]);

  return { qrUrl, isLoading, error };
}
