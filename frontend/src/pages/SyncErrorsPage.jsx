import { useEffect, useState } from "react";
import {
  Activity,
  AlertCircle,
  Eye,
  RefreshCw,
  RotateCw,
  Search,
} from "lucide-react";
import StatusToast from "../components/receipt/StatusToast";
import SyncStatusBadge from "../components/sync/SyncStatusBadge";
import SyncEditModal from "../components/sync/SyncEditModal";
import CommandStatusModal from "../components/sync/CommandStatusModal";
import Pagination from "../components/Pagination";
import { useResendEntity, useSyncErrors } from "../hooks/useSyncEngine";

const PAGE_SIZE = 20;

const ENTITY_LABELS = {
  CUSTOMER: "Party",
  SUPPLIER: "Party",
  ITEM: "Item",
  VOUCHER: "Voucher",
};

function formatDateTime(value) {
  if (!value) return "—";

  try {
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return "—";

    return date.toLocaleString("en-IN", {
      timeZone: "Asia/Kolkata",
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return "—";
  }
}

export default function SyncErrorsPage({ companyId }) {
  const [editingEntry, setEditingEntry] = useState(null);
  const [resendingId, setResendingId] = useState(null);
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [page, setPage] = useState(1);
  const [statusTracking, setStatusTracking] = useState(null);
  const [toast, setToast] = useState({
    visible: false,
    message: "",
    error: false,
  });

  // Server-side search: debounce the query and jump back to page 1.
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search.trim());
      setPage(1);
    }, 400);

    return () => clearTimeout(timer);
  }, [search]);

  const { data, isLoading, isFetching, isError, error, refetch } =
    useSyncErrors(companyId, {
      search: debouncedSearch,
      page,
      limit: PAGE_SIZE,
    });

  const errors = data?.items ?? [];
  const total = data?.total ?? 0;
  const totalPages = data?.totalPages || Math.ceil(total / PAGE_SIZE);

  const resendMutation = useResendEntity(companyId);

  const showToast = (message, isError = false) =>
    setToast({ visible: true, message, error: isError });

  const handleResend = async (entry) => {
    setResendingId(entry.entityId);

    try {
      const result = await resendMutation.mutateAsync({
        entityType: entry.entityType,
        entityId: entry.entityId,
        payload: entry.payload || {},
      });
      showToast("Entity re-queued for sync successfully.");

      // Resend se naya command bana — usko track karne ke liye modal kholo.
      if (result?.commandId) {
        setStatusTracking({
          commandId: result.commandId,
          name: entry.name || entry.entityId,
          entityType: entry.entityType,
        });
      }
    } catch (err) {
      showToast(err?.message || "Failed to resend the entity.", true);
    } finally {
      setResendingId(null);
    }
  };

  return (
    <div
      style={{
        width: "100%",
        minHeight: "calc(100vh - 64px)",
        background: "#eef3f8",
      }}
    >
      <div className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-6">
        {/* HEADER */}
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-red-50 text-red-600">
              <AlertCircle className="h-5 w-5" />
            </span>
            <div>
              <h1 className="text-lg font-semibold text-slate-800">
                Sync Dashboard
              </h1>
              <p className="text-xs text-slate-500">
                Entities that are rejected by Tally kindly edit & resend.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => refetch()}
            disabled={isFetching}
            className="inline-flex h-10 items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 text-sm font-medium text-slate-600 transition hover:bg-slate-50 disabled:cursor-wait disabled:opacity-60"
          >
            <RefreshCw
              className={`h-4 w-4 ${isFetching ? "animate-spin" : ""}`}
            />
            Refresh
          </button>
        </div>

        {/* SEARCH */}
        <div className="mb-4 flex flex-wrap items-center justify-end gap-3">
          <div className="relative w-full sm:w-72">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search by name..."
              className="h-10 w-full rounded-lg border border-slate-200 bg-white pl-9 pr-3 text-sm text-slate-700 outline-none focus:border-emerald-400 focus:ring-1 focus:ring-emerald-200"
            />
          </div>
        </div>

        {/* BODY */}
        <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
          {isLoading ? (
            <div className="flex min-h-[220px] items-center justify-center text-sm text-slate-500">
              <span className="mr-2 h-4 w-4 animate-spin rounded-full border-2 border-slate-300 border-t-slate-600" />
              Loading sync errors...
            </div>
          ) : isError ? (
            <div className="px-5 py-10 text-center text-sm text-red-600">
              {error?.message || "Failed to load sync errors."}
            </div>
          ) : errors.length === 0 ? (
            <div className="px-5 py-14 text-center text-sm text-slate-500">
              {debouncedSearch
                ? `No failed entries found for "${debouncedSearch}".`
                : "No failed entries. Everything is in sync."}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[900px] text-left text-sm">
                <thead className="bg-slate-50 text-xs font-semibold uppercase text-slate-500">
                  <tr>
                    <th className="px-4 py-3">Entity Type</th>
                    <th className="px-4 py-3">Name / Identifier</th>
                    <th className="px-4 py-3">Error Message</th>
                    <th className="px-4 py-3">Last Attempted</th>
                    <th className="px-4 py-3 text-center">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {errors.map((entry) => {
                    const rowKey = `${entry.entityType}:${entry.entityId}`;
                    const isResending = resendingId === entry.entityId;

                    return (
                      <tr
                        key={rowKey}
                        className="align-top text-xs text-slate-700 transition hover:bg-slate-50"
                      >
                        <td className="px-4 py-3">
                          <div className="flex flex-col gap-1">
                            <span className="font-semibold text-slate-700">
                              {ENTITY_LABELS[entry.entityType] ||
                                entry.entityType}
                            </span>
                            <SyncStatusBadge status={entry.syncStatus} />
                          </div>
                        </td>

                        <td className="px-4 py-3">
                          <div className="font-medium text-slate-800">
                            {entry.name || "—"}
                          </div>
                          {entry.identifier ? (
                            <div className="mt-0.5 text-[10px] text-slate-400">
                              {entry.identifier}
                            </div>
                          ) : null}
                        </td>

                        <td className="max-w-[320px] px-4 py-3">
                          <span className="whitespace-pre-wrap break-words text-red-600">
                            {entry.errorMessage || "Unknown Tally error"}
                          </span>
                        </td>

                        <td className="whitespace-nowrap px-4 py-3 text-slate-500">
                          {formatDateTime(entry.updatedAt)}
                        </td>

                        <td className="px-4 py-3">
                          <div className="flex items-center justify-center gap-2">
                            <button
                              type="button"
                              onClick={() => setEditingEntry(entry)}
                              className="inline-flex h-8 items-center gap-1.5 rounded-md border border-sky-200 bg-sky-50 px-3 text-xs font-semibold text-sky-700 transition hover:bg-sky-100"
                            >
                              <Eye className="h-3.5 w-3.5" />
                              View Details
                            </button>

                            {entry.commandId ? (
                              <button
                                type="button"
                                onClick={() =>
                                  setStatusTracking({
                                    commandId: entry.commandId,
                                    name: entry.name || entry.entityId,
                                    entityType: entry.entityType,
                                  })
                                }
                                className="inline-flex h-8 items-center gap-1.5 rounded-md border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-600 transition hover:border-slate-300 hover:bg-slate-50"
                              >
                                <Activity className="h-3.5 w-3.5" />
                                View Status
                              </button>
                            ) : null}

                            <button
                              type="button"
                              onClick={() => handleResend(entry)}
                              disabled={isResending}
                              className="inline-flex h-8 items-center gap-1.5 rounded-md border border-emerald-200 bg-emerald-50 px-3 text-xs font-semibold text-emerald-700 transition hover:bg-emerald-100 disabled:cursor-wait disabled:opacity-60"
                            >
                              {isResending ? (
                                <RefreshCw className="h-3.5 w-3.5 animate-spin" />
                              ) : (
                                <RotateCw className="h-3.5 w-3.5" />
                              )}
                              {isResending ? "Resending..." : "Resend"}
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          {!isLoading && !isError && errors.length > 0 && (
            <Pagination
              page={page}
              totalPages={totalPages}
              totalItems={total}
              pageSize={PAGE_SIZE}
              isLoading={isFetching}
              onPageChange={setPage}
            />
          )}
        </section>

        <p className="mt-3 text-xs text-slate-400">
          Showing{" "}
          <span className="font-semibold text-slate-500">{errors.length}</span>{" "}
          of <span className="font-semibold text-slate-500">{total}</span>{" "}
          failed entr{total === 1 ? "y" : "ies"}.
        </p>
      </div>

      {editingEntry && (
        <SyncEditModal
          open={!!editingEntry}
          entry={editingEntry}
          companyId={companyId}
          onClose={() => setEditingEntry(null)}
          onSuccess={() => {
            setEditingEntry(null);
            showToast("Entity re-queued for sync successfully.");
          }}
        />
      )}

      {statusTracking && (
        <CommandStatusModal
          open={!!statusTracking}
          commandId={statusTracking.commandId}
          title="Sync Status"
          subtitle={`${ENTITY_LABELS[statusTracking.entityType] || statusTracking.entityType} · ${statusTracking.name}`}
          onClose={() => setStatusTracking(null)}
        />
      )}

      <StatusToast
        visible={toast.visible}
        message={toast.message}
        isError={toast.error}
        onClose={() => setToast((current) => ({ ...current, visible: false }))}
      />
    </div>
  );
}
