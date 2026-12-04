import { useEffect, useState } from "react";
import { List, Pencil, RefreshCw, Search } from "lucide-react";
import StatusToast from "../components/receipt/StatusToast";
import SyncStatusBadge from "../components/sync/SyncStatusBadge";
import SyncEditModal from "../components/sync/SyncEditModal";
import Pagination from "../components/Pagination";
import { useAllEntries } from "../hooks/useSyncEngine";

const PAGE_SIZE = 20;

const ENTITY_LABELS = {
  CUSTOMER: "Party",
  SUPPLIER: "Party",
  ITEM: "Item",
  VOUCHER: "Voucher",
};

const TABS = [
  { key: "ALL", label: "All", status: "" },
  { key: "PENDING", label: "Pending", status: "PENDING" },
  { key: "FAILED", label: "Failed", status: "FAILED" },
  { key: "SYNCED", label: "Synced", status: "SYNCED" },
];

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

// URL se pre-applied status filter (e.g. /all-entries?status=FAILED)
function getInitialTab() {
  if (typeof window === "undefined") return "ALL";

  const status = new URLSearchParams(window.location.search)
    .get("status")
    ?.toUpperCase();

  if (!status) return "ALL";

  if (status.includes("FAILED")) return "FAILED";
  if (status.includes("PENDING")) return "PENDING";
  if (status.includes("SYNCED")) return "SYNCED";

  return "ALL";
}

export default function AllEntriesPage({ companyId }) {
  const [activeTab, setActiveTab] = useState(getInitialTab);
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [page, setPage] = useState(1);
  const [editingEntry, setEditingEntry] = useState(null);
  const [toast, setToast] = useState({
    visible: false,
    message: "",
    error: false,
  });

  const activeStatus = TABS.find((tab) => tab.key === activeTab)?.status || "";

  // Server-side search: debounce the query and jump back to page 1.
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search.trim());
      setPage(1);
    }, 400);

    return () => clearTimeout(timer);
  }, [search]);

  const { data, isLoading, isFetching, isError, error, refetch } = useAllEntries(
    companyId,
    { status: activeStatus, search: debouncedSearch, page, limit: PAGE_SIZE },
  );

  const entries = data?.items ?? [];
  const total = data?.total ?? 0;
  const totalPages = data?.totalPages || Math.ceil(total / PAGE_SIZE);

  return (
    <div style={{ width: "100%", minHeight: "calc(100vh - 64px)", background: "#eef3f8" }}>
      <div className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-6">
        {/* HEADER */}
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
              <List className="h-5 w-5" />
            </span>
            <div>
              <h1 className="text-lg font-semibold text-slate-800">
                All Entries
              </h1>
              <p className="text-xs text-slate-500">
                Parties, Items aur Vouchers ka sync status ek jagah.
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

        {/* TABS + SEARCH */}
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1 rounded-lg border border-slate-200 bg-white p-1">
            {TABS.map((tab) => (
              <button
                key={tab.key}
                type="button"
                onClick={() => {
                  setActiveTab(tab.key);
                  setPage(1);
                }}
                className={`h-8 rounded-md px-4 text-sm font-medium transition ${
                  activeTab === tab.key
                    ? "bg-emerald-600 text-white shadow-sm"
                    : "text-slate-600 hover:bg-slate-50"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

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

        {/* TABLE */}
        <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
          {isLoading ? (
            <div className="flex min-h-[220px] items-center justify-center text-sm text-slate-500">
              <span className="mr-2 h-4 w-4 animate-spin rounded-full border-2 border-slate-300 border-t-slate-600" />
              Loading entries...
            </div>
          ) : isError ? (
            <div className="px-5 py-10 text-center text-sm text-red-600">
              {error?.message || "Failed to load entries."}
            </div>
          ) : entries.length === 0 ? (
            <div className="px-5 py-14 text-center text-sm text-slate-500">
              {search
                ? `No entries found for "${search}".`
                : "No entries found for this filter."}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[820px] text-left text-sm">
                <thead className="bg-slate-50 text-xs font-semibold uppercase text-slate-500">
                  <tr>
                    <th className="px-4 py-3">Entity Type</th>
                    <th className="px-4 py-3">Name</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3">Last Updated</th>
                    <th className="px-4 py-3 text-center">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {entries.map((entry) => (
                    <tr
                      key={`${entry.entityType}:${entry.entityId}`}
                      className="text-xs text-slate-700 transition hover:bg-slate-50"
                    >
                      <td className="px-4 py-3 font-semibold text-slate-600">
                        {ENTITY_LABELS[entry.entityType] || entry.entityType}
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

                      <td className="px-4 py-3">
                        <SyncStatusBadge status={entry.syncStatus} size="md" />
                      </td>

                      <td className="whitespace-nowrap px-4 py-3 text-slate-500">
                        {formatDateTime(entry.updatedAt)}
                      </td>

                      <td className="px-4 py-3 text-center">
                        <button
                          type="button"
                          onClick={() => setEditingEntry(entry)}
                          className="inline-flex h-8 items-center gap-1.5 rounded-md border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-600 transition hover:border-emerald-200 hover:bg-emerald-50 hover:text-emerald-700"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                          Edit / Resend
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {!isLoading && !isError && entries.length > 0 && (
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
      </div>

      {editingEntry && (
        <SyncEditModal
          open={!!editingEntry}
          entry={editingEntry}
          companyId={companyId}
          onClose={() => setEditingEntry(null)}
          onSuccess={() => {
            setEditingEntry(null);
            setToast({
              visible: true,
              message: "Entity re-queued for sync successfully.",
              error: false,
            });
          }}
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
