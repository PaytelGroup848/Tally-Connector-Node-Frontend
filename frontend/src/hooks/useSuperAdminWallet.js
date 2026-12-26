import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import useAuthStore from "../store/authStore";
import {
  adjustWallet,
  approveTopupRequest,
  fetchAllTopupRequests,
  fetchOrganizationTransactions,
  fetchOrganizationWallet,
  fetchOrganizationWallets,
  fetchTopupRequestDetails,
  fetchWalletStats,
  rejectTopupRequest,
} from "../services/superAdminWalletApi";

export function useWalletStats() {
  const accessToken = useAuthStore((state) => state.accessToken);

  return useQuery({
    queryKey: ["superAdminWalletStats"],
    queryFn: () => fetchWalletStats(accessToken),
    enabled: !!accessToken,
  });
}

export function useAllTopupRequests(filters = {}) {
  const accessToken = useAuthStore((state) => state.accessToken);
  const {
    status = "",
    organizationId = "",
    from = "",
    to = "",
    minAmount = "",
    maxAmount = "",
    utr = "",
    requestId = "",
    q = "",
    page = 1,
    limit = 10,
  } = filters;

  return useQuery({
    queryKey: [
      "superAdminTopupRequests",
      status,
      organizationId,
      from,
      to,
      minAmount,
      maxAmount,
      utr,
      requestId,
      q,
      page,
      limit,
    ],
    queryFn: () =>
      fetchAllTopupRequests(accessToken, {
        status,
        organizationId,
        from,
        to,
        minAmount,
        maxAmount,
        utr,
        requestId,
        q,
        page,
        limit,
      }),
    enabled: !!accessToken,
    placeholderData: keepPreviousData,
  });
}

export function useTopupRequestDetails(id) {
  const accessToken = useAuthStore((state) => state.accessToken);

  return useQuery({
    queryKey: ["superAdminTopupRequest", id],
    queryFn: () => fetchTopupRequestDetails(accessToken, id),
    enabled: !!accessToken && !!id,
  });
}

function useInvalidateWallet() {
  const queryClient = useQueryClient();

  return () => {
    queryClient.invalidateQueries({ queryKey: ["superAdminWalletStats"] });
    queryClient.invalidateQueries({ queryKey: ["superAdminTopupRequests"] });
    queryClient.invalidateQueries({ queryKey: ["superAdminOrganizationWallets"] });
  };
}

export function useApproveTopup() {
  const accessToken = useAuthStore((state) => state.accessToken);
  const invalidate = useInvalidateWallet();

  return useMutation({
    mutationFn: (id) => approveTopupRequest(accessToken, id),
    onSuccess: invalidate,
  });
}

export function useRejectTopup() {
  const accessToken = useAuthStore((state) => state.accessToken);
  const invalidate = useInvalidateWallet();

  return useMutation({
    mutationFn: ({ id, reason }) => rejectTopupRequest(accessToken, id, reason),
    onSuccess: invalidate,
  });
}

export function useOrganizationWallets(filters = {}) {
  const accessToken = useAuthStore((state) => state.accessToken);
  const { q = "", page = 1, limit = 10 } = filters;

  return useQuery({
    queryKey: ["superAdminOrganizationWallets", q, page, limit],
    queryFn: () => fetchOrganizationWallets(accessToken, { q, page, limit }),
    enabled: !!accessToken,
    placeholderData: keepPreviousData,
  });
}

export function useOrganizationWallet(organizationId) {
  const accessToken = useAuthStore((state) => state.accessToken);

  return useQuery({
    queryKey: ["superAdminOrganizationWallet", organizationId],
    queryFn: () => fetchOrganizationWallet(accessToken, organizationId),
    enabled: !!accessToken && !!organizationId,
  });
}

export function useOrganizationTransactions(organizationId, filters = {}) {
  const accessToken = useAuthStore((state) => state.accessToken);
  const { type = "", page = 1, limit = 10 } = filters;

  return useQuery({
    queryKey: [
      "superAdminOrganizationTransactions",
      organizationId,
      type,
      page,
      limit,
    ],
    queryFn: () =>
      fetchOrganizationTransactions(accessToken, organizationId, {
        type,
        page,
        limit,
      }),
    enabled: !!accessToken && !!organizationId,
    placeholderData: keepPreviousData,
  });
}

export function useAdjustWallet() {
  const accessToken = useAuthStore((state) => state.accessToken);
  const invalidate = useInvalidateWallet();

  return useMutation({
    mutationFn: (payload) => adjustWallet(accessToken, payload),
    onSuccess: invalidate,
  });
}
