import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import useAuthStore from "../store/authStore";
import {
  fetchAllEntries,
  fetchSyncErrors,
  resendEntity,
} from "../services/syncEngineApi";

// Failed entities (syncStatus = FAILED) list (server-side paginated + search)
export function useSyncErrors(companyId, filters = {}) {
  const accessToken = useAuthStore((state) => state.accessToken);
  const search = filters.search || "";
  const page = filters.page || 1;
  const limit = filters.limit || 20;

  return useQuery({
    queryKey: ["syncErrors", companyId, search, page, limit],
    queryFn: () =>
      fetchSyncErrors(accessToken, companyId, { search, page, limit }),
    enabled: !!accessToken && !!companyId,
    placeholderData: keepPreviousData,
  });
}

// Combined Party/Item/Voucher list with syncStatus (server-side paginated)
export function useAllEntries(companyId, filters = {}) {
  const accessToken = useAuthStore((state) => state.accessToken);
  const status = filters.status || "";
  const search = filters.search || "";
  const entityType = filters.entityType || "";
  const page = filters.page || 1;
  const limit = filters.limit || 20;

  return useQuery({
    queryKey: [
      "allEntries",
      companyId,
      status,
      search,
      entityType,
      page,
      limit,
    ],
    queryFn: () =>
      fetchAllEntries(accessToken, companyId, {
        status,
        search,
        entityType,
        page,
        limit,
      }),
    enabled: !!accessToken && !!companyId,
    placeholderData: keepPreviousData,
  });
}

// Resend an entity to Tally
export function useResendEntity(companyId) {
  const accessToken = useAuthStore((state) => state.accessToken);
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ entityType, entityId, payload }) =>
      resendEntity(accessToken, companyId, entityType, entityId, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["syncErrors", companyId] });
      queryClient.invalidateQueries({ queryKey: ["allEntries", companyId] });
    },
  });
}
