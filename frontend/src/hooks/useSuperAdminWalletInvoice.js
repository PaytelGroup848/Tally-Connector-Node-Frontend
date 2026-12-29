import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import useAuthStore from "../store/authStore";
import {
  downloadWalletInvoicePdf,
  fetchOrganizationWalletLedger,
  fetchWalletGstConfig,
  fetchWalletInvoiceDetails,
  fetchWalletInvoiceTransactions,
  fetchWalletInvoices,
  generateWalletInvoices,
  retryWalletInvoice,
  updateWalletGstConfig,
} from "../services/superAdminWalletInvoiceApi";

export function useWalletInvoices(filters = {}) {
  const accessToken = useAuthStore((state) => state.accessToken);
  const {
    organizationId = "",
    billingPeriod = "",
    month = "",
    year = "",
    status = "",
    q = "",
    sort = "desc",
    page = 1,
    limit = 10,
  } = filters;

  return useQuery({
    queryKey: [
      "superAdminWalletInvoices",
      organizationId,
      billingPeriod,
      month,
      year,
      status,
      q,
      sort,
      page,
      limit,
    ],
    queryFn: () =>
      fetchWalletInvoices(accessToken, {
        organizationId,
        billingPeriod,
        month,
        year,
        status,
        q,
        sort,
        page,
        limit,
      }),
    enabled: !!accessToken,
    placeholderData: keepPreviousData,
  });
}

export function useWalletInvoiceDetails(invoiceId) {
  const accessToken = useAuthStore((state) => state.accessToken);

  return useQuery({
    queryKey: ["superAdminWalletInvoice", invoiceId],
    queryFn: () => fetchWalletInvoiceDetails(accessToken, invoiceId),
    enabled: !!accessToken && !!invoiceId,
  });
}

export function useWalletInvoiceTransactions(invoiceId) {
  const accessToken = useAuthStore((state) => state.accessToken);

  return useQuery({
    queryKey: ["superAdminWalletInvoiceTransactions", invoiceId],
    queryFn: () => fetchWalletInvoiceTransactions(accessToken, invoiceId),
    enabled: !!accessToken && !!invoiceId,
  });
}

export function useOrganizationWalletLedger(organizationId, filters = {}) {
  const accessToken = useAuthStore((state) => state.accessToken);
  const { page = 1, limit = 10 } = filters;

  return useQuery({
    queryKey: ["superAdminOrganizationWalletLedger", organizationId, page, limit],
    queryFn: () =>
      fetchOrganizationWalletLedger(accessToken, organizationId, { page, limit }),
    enabled: !!accessToken && !!organizationId,
    placeholderData: keepPreviousData,
  });
}

export function useWalletGstConfig() {
  const accessToken = useAuthStore((state) => state.accessToken);

  return useQuery({
    queryKey: ["superAdminWalletGstConfig"],
    queryFn: () => fetchWalletGstConfig(accessToken),
    enabled: !!accessToken,
  });
}

function useInvalidateWalletInvoices() {
  const queryClient = useQueryClient();

  return () => {
    queryClient.invalidateQueries({ queryKey: ["superAdminWalletInvoices"] });
    queryClient.invalidateQueries({ queryKey: ["superAdminWalletInvoice"] });
    queryClient.invalidateQueries({
      queryKey: ["superAdminOrganizationWalletLedger"],
    });
  };
}

export function useGenerateWalletInvoices() {
  const accessToken = useAuthStore((state) => state.accessToken);
  const invalidate = useInvalidateWalletInvoices();

  return useMutation({
    mutationFn: (payload) => generateWalletInvoices(accessToken, payload),
    onSuccess: invalidate,
  });
}

export function useRetryWalletInvoice() {
  const accessToken = useAuthStore((state) => state.accessToken);
  const invalidate = useInvalidateWalletInvoices();

  return useMutation({
    mutationFn: (invoiceId) => retryWalletInvoice(accessToken, invoiceId),
    onSuccess: invalidate,
  });
}

export function useUpdateWalletGstConfig() {
  const accessToken = useAuthStore((state) => state.accessToken);
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload) => updateWalletGstConfig(accessToken, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["superAdminWalletGstConfig"] });
    },
  });
}

export function useDownloadWalletInvoicePdf() {
  const accessToken = useAuthStore((state) => state.accessToken);

  return (invoiceId, invoiceNumber) =>
    downloadWalletInvoicePdf(accessToken, invoiceId, invoiceNumber);
}
