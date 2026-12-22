import { useCallback, useEffect, useRef, useState } from "react";
import {
  Activity,
  AlertCircle,
  CheckCircle2,
  Clock3,
  FileText,
  Inbox,
  Layers,
  Package,
  Pencil,
  RefreshCw,
  RotateCw,
  Search,
  Users,
  X,
} from "lucide-react";
import StatusToast from "../components/receipt/StatusToast";
import SyncStatusBadge from "../components/sync/SyncStatusBadge";
import SyncEditModal from "../components/sync/SyncEditModal";
import CommandStatusModal from "../components/sync/CommandStatusModal";
import Pagination from "../components/Pagination";
import { useAllEntries, useResendEntity } from "../hooks/useSyncEngine";

const PAGE_SIZE = 20;

const ENTITY_META = {
  CUSTOMER: { label: "Party", Icon: Users, tone: "bg-sky-50 text-sky-700" },
  SUPPLIER: { label: "Party", Icon: Users, tone: "bg-sky-50 text-sky-700" },
  ITEM: { label: "Item", Icon: Package, tone: "bg-violet-50 text-violet-700" },
  VOUCHER: {
    label: "Voucher",
    Icon: FileText,
    tone: "bg-amber-50 text-amber-700",
  },
};

const TABS = [
  {
    key: "ALL",
    label: "All",
    status: "",
    Icon: Layers,
    active: "text-slate-800",
  },
  {
    key: "PENDING",
    label: "Pending",
    status: "PENDING",
    Icon: Clock3,
    active: "text-amber-600",
  },
  {
    key: "FAILED",
    label: "Failed",
    status: "FAILED",
    Icon: AlertCircle,
    active: "text-red-600",
  },
  {
    key: "SYNCED",
    label: "Synced",
    status: "SYNCED",
    Icon: CheckCircle2,
    active: "text-emerald-600",
  },
];

const EMPTY_COPY = {
  ALL: {
    title: "No entries yet",
    hint: "Parties, items and vouchers will show up here once they sync.",
  },
  PENDING: {
    title: "Nothing waiting",
    hint: "No entries are waiting to be sent to Tally.",
  },
  FAILED: {
    title: "No failed entries",
    hint: "Everything is in sync with Tally.",
  },
  SYNCED: {
    title: "No synced entries yet",
    hint: "Entries appear here after Tally accepts them.",
  },
};

function toDate(value) {
  if (!value) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

function formatDateTime(value) {
  const date = toDate(value);
  if (!date) return "—";

  return date.toLocaleString("en-IN", {
    timeZone: "Asia/Kolkata",
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function formatRelative(value) {
  const date = toDate(value);
  if (!date) return "—";

  const diff = Math.round((Date.now() - date.getTime()) / 1000);
  if (diff < 45) return "Just now";
  if (diff < 3600) return `${Math.max(1, Math.round(diff / 60))} min ago`;
  if (diff < 86400) return `${Math.round(diff / 3600)} hr ago`;
  if (diff < 86400 * 7) return `${Math.round(diff / 86400)} d ago`;

  return date.toLocaleDateString("en-IN", {
    timeZone: "Asia/Kolkata",
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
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

function statusKind(status) {
  const value = String(status || "").toUpperCase();
  if (value.includes("FAIL")) return "FAILED";
  if (value.includes("PEND")) return "PENDING";
  if (value.includes("SYNC")) return "SYNCED";
  return "OTHER";
}

// Pehle cell pe inset shadow = left status patti (pseudo-element tr pe extra column bana deta tha)
const ROW_ACCENT = {
  FAILED: "shadow-[inset_3px_0_0_0_#ef4444]",
  PENDING: "shadow-[inset_3px_0_0_0_#fbbf24]",
  SYNCED: "shadow-[inset_3px_0_0_0_#10b981]",
  OTHER: "shadow-[inset_3px_0_0_0_#cbd5e1]",
};

function SkeletonRows() {
  return (
    <div className="divide-y divide-slate-100" aria-hidden="true">
      {Array.from({ length: 6 }).map((_, index) => (
        <div key={index} className="flex items-center gap-4 px-5 py-4">
          <div className="h-8 w-8 animate-pulse rounded-lg bg-slate-100" />
          <div className="flex-1 space-y-2">
            <div className="h-3 w-1/3 animate-pulse rounded bg-slate-100" />
            <div className="h-2.5 w-1/5 animate-pulse rounded bg-slate-100" />
          </div>
          <div className="h-5 w-20 animate-pulse rounded-full bg-slate-100" />
          <div className="h-8 w-28 animate-pulse rounded-md bg-slate-100" />
        </div>
      ))}
    </div>
  );
}

export default function AllEntriesPage({ companyId }) {
  const [activeTab, setActiveTab] = useState(getInitialTab);
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [page, setPage] = useState(1);
  const [editingEntry, setEditingEntry] = useState(null);
  const [resendingId, setResendingId] = useState(null);
  const [statusTracking, setStatusTracking] = useState(null);
  const [toast, setToast] = useState({
    visible: false,
    message: "",
    error: false,
  });
  const searchRef = useRef(null);

  const activeStatus = TABS.find((tab) => tab.key === activeTab)?.status || "";

  // Server-side search: debounce the query and jump back to page 1.
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search.trim());
      setPage(1);
    }, 400);

    return () => clearTimeout(timer);
  }, [search]);

  // "/" dabate hi search focus ho jaye.
  useEffect(() => {
    const onKeyDown = (event) => {
      const tag = document.activeElement?.tagName;
      if (event.key === "/" && tag !== "INPUT" && tag !== "TEXTAREA") {
        event.preventDefault();
        searchRef.current?.focus();
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const { data, isLoading, isFetching, isError, error, refetch } =
    useAllEntries(companyId, {
      status: activeStatus,
      search: debouncedSearch,
      page,
      limit: PAGE_SIZE,
    });

  const resendMutation = useResendEntity(companyId);

  const entries = data?.items ?? [];
  const total = data?.total ?? 0;
  const totalPages = data?.totalPages || Math.ceil(total / PAGE_SIZE);

  // Optional: agar backend `counts: { ALL, PENDING, FAILED, SYNCED }` bhejta hai
  // to tabs pe numbers dikhenge, warna sirf active tab ka total dikhega.
  const counts = data?.counts;

  const showToast = useCallback(
    (message, isErr = false) =>
      setToast({ visible: true, message, error: isErr }),
    [],
  );

  const changeTab = (key) => {
    setActiveTab(key);
    setPage(1);

    if (typeof window !== "undefined") {
      const url = new URL(window.location.href);
      if (key === "ALL") url.searchParams.delete("status");
      else url.searchParams.set("status", key);
      window.history.replaceState(null, "", url);
    }
  };

  const handleResend = async (entry) => {
    if (statusKind(entry.syncStatus) === "SYNCED") return;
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

  const empty = EMPTY_COPY[activeTab];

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
          <div>
            <h1 className="text-xl font-semibold tracking-tight text-slate-900">
              Sync entries
            </h1>
            <p className="mt-0.5 text-sm text-slate-500">
              Track every party, item and voucher sent to Tally. Fix rejected
              entries and send them again.
            </p>
          </div>

          <button
            type="button"
            onClick={() => refetch()}
            disabled={isFetching}
            className="inline-flex h-10 items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 text-sm font-medium text-slate-600 shadow-sm transition hover:bg-slate-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300 disabled:cursor-wait disabled:opacity-60"
          >
            <RefreshCw
              className={`h-4 w-4 ${isFetching ? "animate-spin" : ""}`}
            />
            Refresh
          </button>
        </div>

        {/* TABS + SEARCH */}
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div
            role="tablist"
            aria-label="Filter by sync status"
            className="flex flex-wrap items-center gap-1 rounded-xl border border-slate-200 bg-white p-1 shadow-sm"
          >
            {TABS.map((tab) => {
              const isActive = activeTab === tab.key;
              const count =
                counts?.[tab.key] ?? (isActive && !isLoading ? total : null);

              return (
                <button
                  key={tab.key}
                  role="tab"
                  aria-selected={isActive}
                  type="button"
                  onClick={() => changeTab(tab.key)}
                  className={`inline-flex h-9 items-center gap-2 rounded-lg px-3.5 text-sm font-medium transition focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300 ${
                    isActive
                      ? `bg-slate-100 ${tab.active}`
                      : "text-slate-500 hover:bg-slate-50 hover:text-slate-700"
                  }`}
                >
                  <tab.Icon className="h-4 w-4" />
                  {tab.label}
                  {count !== null && count !== undefined ? (
                    <span
                      className={`rounded-full px-1.5 text-[11px] font-semibold tabular-nums ${
                        isActive
                          ? "bg-white text-slate-600 shadow-sm"
                          : "bg-slate-100 text-slate-500"
                      }`}
                    >
                      {count}
                    </span>
                  ) : null}
                </button>
              );
            })}
          </div>

          <div className="relative w-full sm:w-80">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              ref={searchRef}
              type="text"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search by name…"
              aria-label="Search entries by name"
              className="h-10 w-full rounded-lg border border-slate-200 bg-white pl-9 pr-9 text-sm text-slate-700 shadow-sm outline-none transition focus:border-emerald-400 focus:ring-2 focus:ring-emerald-100"
            />
            {search ? (
              <button
                type="button"
                onClick={() => setSearch("")}
                aria-label="Clear search"
                className="absolute right-2 top-1/2 flex h-6 w-6 -translate-y-1/2 items-center justify-center rounded-md text-slate-400 transition hover:bg-slate-100 hover:text-slate-600"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            ) : (
              <kbd className="pointer-events-none absolute right-3 top-1/2 hidden -translate-y-1/2 rounded border border-slate-200 bg-slate-50 px-1.5 text-[10px] font-medium text-slate-400 sm:block">
                /
              </kbd>
            )}
          </div>
        </div>

        {/* FAILED HINT */}
        {activeTab === "FAILED" && !isLoading && !isError && total > 0 ? (
          <div className="mb-4 flex items-start gap-3 rounded-xl border border-red-100 bg-red-50/70 px-4 py-3 text-sm text-red-800">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <p>
              Tally rejected {total} {total === 1 ? "entry" : "entries"}. Read
              the error, fix the details with{" "}
              <span className="font-semibold">Edit &amp; resend</span>, or use
              the resend icon to try again as is.
            </p>
          </div>
        ) : null}

        {/* TABLE */}
        <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
          {isLoading ? (
            <SkeletonRows />
          ) : isError ? (
            <div className="flex flex-col items-center gap-3 px-5 py-14 text-center">
              <span className="flex h-11 w-11 items-center justify-center rounded-full bg-red-50 text-red-500">
                <AlertCircle className="h-5 w-5" />
              </span>
              <div>
                <p className="text-sm font-semibold text-slate-800">
                  Couldn’t load entries
                </p>
                <p className="mt-1 text-sm text-red-600">
                  {error?.message || "Something went wrong. Try again."}
                </p>
              </div>
              <button
                type="button"
                onClick={() => refetch()}
                className="inline-flex h-9 items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 text-sm font-medium text-slate-600 transition hover:bg-slate-50"
              >
                <RefreshCw className="h-4 w-4" />
                Try again
              </button>
            </div>
          ) : entries.length === 0 ? (
            <div className="flex flex-col items-center gap-3 px-5 py-16 text-center">
              <span className="flex h-12 w-12 items-center justify-center rounded-full bg-slate-100 text-slate-400">
                {activeTab === "FAILED" ? (
                  <CheckCircle2 className="h-6 w-6 text-emerald-500" />
                ) : (
                  <Inbox className="h-6 w-6" />
                )}
              </span>
              {debouncedSearch ? (
                <div>
                  <p className="text-sm font-semibold text-slate-800">
                    No match for “{debouncedSearch}”
                  </p>
                  <p className="mt-1 text-sm text-slate-500">
                    Check the spelling or clear the search.
                  </p>
                </div>
              ) : (
                <div>
                  <p className="text-sm font-semibold text-slate-800">
                    {empty.title}
                  </p>
                  <p className="mt-1 text-sm text-slate-500">{empty.hint}</p>
                </div>
              )}
            </div>
          ) : (
            <div
              className={`overflow-x-auto transition-opacity ${
                isFetching ? "opacity-70" : "opacity-100"
              }`}
            >
              <table className="w-full min-w-[860px] text-left text-sm">
                <thead className="border-b border-slate-100 bg-slate-50/80 text-xs font-medium text-slate-500">
                  <tr>
                    <th className="px-5 py-3">Name</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3">Last updated</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {entries.map((entry) => {
                    const kind = statusKind(entry.syncStatus);
                    const isFailed = kind === "FAILED";
                    const meta = ENTITY_META[entry.entityType] || {
                      label: entry.entityType,
                      Icon: FileText,
                      tone: "bg-slate-100 text-slate-600",
                    };
                    const isResending = resendingId === entry.entityId;
                    // Synced entry ko dobara edit/resend nahi karna.
                    const canResend = kind !== "SYNCED";

                    return (
                      <tr
                        key={`${entry.entityType}:${entry.entityId}`}
                        className="group align-top transition-colors hover:bg-slate-50/70"
                      >
                        {/* NAME + TYPE + ERROR */}
                        <td className={`px-5 py-3.5 ${ROW_ACCENT[kind]}`}>
                          <div className="flex items-start gap-3">
                            <span
                              className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${meta.tone}`}
                              title={meta.label}
                            >
                              <meta.Icon className="h-4 w-4" />
                            </span>

                            <div className="min-w-0">
                              <div className="flex flex-wrap items-center gap-x-2">
                                <span className="truncate font-medium text-slate-900">
                                  {entry.name || "—"}
                                </span>
                                <span className="text-xs text-slate-400">
                                  {meta.label}
                                </span>
                              </div>

                              {entry.identifier ? (
                                <div className="mt-0.5 text-xs text-slate-400">
                                  {entry.identifier}
                                </div>
                              ) : null}

                              {isFailed ? (
                                <p className="mt-2 max-w-md whitespace-pre-wrap break-words rounded-md border border-red-100 bg-red-50 px-2.5 py-1.5 text-xs leading-relaxed text-red-700">
                                  {entry.errorMessage || "Unknown Tally error"}
                                </p>
                              ) : null}
                            </div>
                          </div>
                        </td>

                        {/* STATUS */}
                        <td className="px-4 py-3.5">
                          <SyncStatusBadge
                            status={entry.syncStatus}
                            size="md"
                          />
                        </td>

                        {/* UPDATED */}
                        <td className="whitespace-nowrap px-4 py-3.5">
                          <div
                            className="text-xs font-medium text-slate-700"
                            title={formatDateTime(entry.updatedAt)}
                          >
                            {formatRelative(entry.updatedAt)}
                          </div>
                          <div className="mt-0.5 text-[11px] text-slate-400">
                            {formatDateTime(entry.updatedAt)}
                          </div>
                        </td>

                        {/* ACTIONS */}
                        <td className="px-4 py-3.5">
                          <div className="flex items-center justify-end gap-1.5">
                            {entry.commandId ? (
                              <button
                                type="button"
                                title="View sync status"
                                aria-label="View sync status"
                                onClick={() =>
                                  setStatusTracking({
                                    commandId: entry.commandId,
                                    name: entry.name || entry.entityId,
                                    entityType: entry.entityType,
                                  })
                                }
                                className="inline-flex h-8 items-center justify-center gap-1.5 rounded-md border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-600 transition hover:border-slate-300 hover:bg-slate-50 hover:text-slate-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300"
                              >
                                <Activity className="h-3.5 w-3.5" />
                                <span>View Details</span>
                              </button>
                            ) : null}

                            {canResend ? (
                              <>
                                <button
                                  type="button"
                                  onClick={() => setEditingEntry(entry)}
                                  className={`inline-flex h-8 items-center gap-1.5 rounded-md px-3 text-xs font-semibold transition focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300 ${
                                    isFailed
                                      ? "bg-emerald-600 text-white shadow-sm hover:bg-emerald-700"
                                      : "border border-slate-200 bg-white text-slate-600 hover:border-emerald-200 hover:bg-emerald-50 hover:text-emerald-700"
                                  }`}
                                >
                                  <Pencil className="h-3.5 w-3.5" />
                                  {isFailed ? "Edit & resend" : "Edit / Resend"}
                                </button>
                              </>
                            ) : !entry.commandId ? (
                              <span className="px-2 text-xs text-slate-300">
                                —
                              </span>
                            ) : null}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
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

        {!isLoading && !isError && entries.length > 0 ? (
          <p className="mt-3 text-xs text-slate-400">
            Showing{" "}
            <span className="font-semibold text-slate-500">
              {entries.length}
            </span>{" "}
            of <span className="font-semibold text-slate-500">{total}</span>{" "}
            {total === 1 ? "entry" : "entries"}.
          </p>
        ) : null}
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
          subtitle={`${
            ENTITY_META[statusTracking.entityType]?.label ||
            statusTracking.entityType
          } · ${statusTracking.name}`}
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
