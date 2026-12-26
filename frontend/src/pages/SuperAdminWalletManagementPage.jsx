import { useEffect, useRef, useState } from "react";
import {
  BadgeCheck,
  Building2,
  CheckCircle2,
  Coins,
  Eye,
  Loader2,
  Pencil,
  RefreshCw,
  Search,
  SlidersHorizontal,
  Wallet as WalletIcon,
  X,
  XCircle,
} from "lucide-react";
import Pagination from "../components/Pagination";
import StatusToast from "../components/receipt/StatusToast";
import {
  useAdjustWallet,
  useAllTopupRequests,
  useApproveTopup,
  useOrganizationTransactions,
  useOrganizationWallet,
  useOrganizationWallets,
  useRejectTopup,
  useTopupRequestDetails,
  useWalletStats,
} from "../hooks/useSuperAdminWallet";

const PAGE_SIZE_OPTIONS = [10, 25, 50, 100];

const formatDateTime = (value) => {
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
};

const formatCoins = (value) => Number(value || 0).toLocaleString("en-IN");
const formatINR = (value) => `₹${Number(value || 0).toLocaleString("en-IN")}`;

const STATUS_STYLES = {
  PENDING: "bg-amber-50 text-amber-700 border-amber-200",
  APPROVED: "bg-emerald-50 text-emerald-700 border-emerald-200",
  REJECTED: "bg-red-50 text-red-700 border-red-200",
};

// text-base on phones stops iOS Safari from zooming in when a field is focused
const INPUT_CLASS =
  "w-full min-w-0 rounded-lg border border-slate-200 bg-white px-3 py-2 text-base text-slate-700 outline-none transition focus:border-emerald-400 focus:ring-2 focus:ring-emerald-100 sm:text-xs";

const SECONDARY_BUTTON =
  "inline-flex min-h-10 items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-600 transition hover:border-emerald-300 hover:bg-emerald-50 sm:min-h-0";

const APPROVE_BUTTON =
  "inline-flex min-h-10 items-center justify-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-700 transition hover:bg-emerald-100 sm:min-h-0";

const REJECT_BUTTON =
  "inline-flex min-h-10 items-center justify-center gap-1.5 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-semibold text-red-700 transition hover:bg-red-100 sm:min-h-0";

const TRANSACTION_STYLES = {
  CREDIT: STATUS_STYLES.APPROVED,
  DEBIT: STATUS_STYLES.REJECTED,
};

function TransactionBadge({ type }) {
  return (
    <span
      className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
        TRANSACTION_STYLES[type] || STATUS_STYLES.PENDING
      }`}
    >
      {type || "—"}
    </span>
  );
}

function Field({ label, value, className = "" }) {
  return (
    <div className={`min-w-0 ${className}`}>
      <dt className="text-[10px] font-bold uppercase tracking-wide text-slate-400">
        {label}
      </dt>
      <dd className="mt-0.5 break-words text-xs text-slate-700">{value}</dd>
    </div>
  );
}

function PageSizeSelect({ value, onChange }) {
  return (
    <label className="flex items-center justify-end gap-2 border-t border-slate-100 px-4 py-3 sm:px-5">
      <span className="text-xs text-slate-500">Rows per page</span>
      <select
        value={value}
        onChange={(event) => onChange(Number(event.target.value))}
        className="rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-base font-semibold text-slate-600 outline-none focus:border-emerald-400 sm:text-xs"
      >
        {PAGE_SIZE_OPTIONS.map((size) => (
          <option key={size} value={size}>
            {size}
          </option>
        ))}
      </select>
    </label>
  );
}

function StatusBadge({ status }) {
  return (
    <span
      className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
        STATUS_STYLES[status] || "bg-slate-100 text-slate-700 border-slate-200"
      }`}
    >
      {status}
    </span>
  );
}

function Modal({
  open,
  title,
  onClose,
  children,
  footer,
  width = "sm:max-w-lg",
}) {
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  // Close on Escape and stop the page behind from scrolling
  useEffect(() => {
    if (!open) return undefined;

    const handleKeyDown = (event) => {
      if (event.key === "Escape") onCloseRef.current();
    };
    const previousOverflow = document.body.style.overflow;

    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [open]);

  if (!open) return null;

  return (
    // Bottom sheet on phones, centred dialog from "sm" upwards
    <div className="fixed inset-0 z-[120] flex items-end justify-center sm:items-center sm:p-4">
      <button
        type="button"
        aria-label="Close dialog"
        onClick={onClose}
        className="absolute inset-0 cursor-default bg-slate-900/40"
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className={`relative z-10 flex max-h-[92dvh] w-full ${width} flex-col rounded-t-2xl border border-slate-200 bg-white shadow-2xl sm:max-h-[90dvh] sm:rounded-2xl`}
      >
        <div className="flex shrink-0 items-center justify-between gap-3 border-b border-slate-100 px-4 py-3 sm:px-5 sm:py-4">
          <h3 className="min-w-0 truncate text-sm font-bold text-slate-900">
            {title}
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 sm:h-8 sm:w-8"
            aria-label="Close"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-4 sm:px-5">
          {children}
        </div>

        {footer ? (
          <div className="flex shrink-0 flex-col-reverse gap-2 border-t border-slate-100 px-4 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:flex-row sm:justify-end sm:px-5 sm:py-4">
            {footer}
          </div>
        ) : null}
      </div>
    </div>
  );
}

function StatsHeader() {
  const { data, isLoading } = useWalletStats();

  const stats = data || {};

  const cards = [
    {
      label: "Total Requests",
      value: formatCoins(stats.totalRequests),
      tint: "bg-slate-100 text-slate-600",
      icon: WalletIcon,
    },
    {
      label: "Pending",
      value: formatCoins(stats.pending),
      tint: "bg-amber-50 text-amber-600",
      icon: RefreshCw,
    },
    {
      label: "Approved",
      value: formatCoins(stats.approved),
      tint: "bg-emerald-50 text-emerald-600",
      icon: CheckCircle2,
    },
    {
      label: "Rejected",
      value: formatCoins(stats.rejected),
      tint: "bg-red-50 text-red-600",
      icon: XCircle,
    },
    {
      label: "Amount Received",
      value: formatINR(stats.totalAmountReceived),
      tint: "bg-blue-50 text-blue-600",
      icon: BadgeCheck,
    },
    {
      label: "Coins Credited",
      value: formatCoins(stats.totalCoinsCredited),
      tint: "bg-emerald-50 text-emerald-600",
      icon: Coins,
    },
  ];

  return (
    <div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 2xl:grid-cols-6">
      {cards.map((card) => {
        const Icon = card.icon;
        return (
          <div
            key={card.label}
            className="min-w-0 rounded-xl border border-slate-200 bg-white p-3 shadow-sm sm:p-4"
          >
            <div className="flex items-center justify-between gap-2">
              <p className="text-[10px] font-bold uppercase tracking-wide text-slate-500">
                {card.label}
              </p>
              <span
                className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg ${card.tint}`}
              >
                <Icon className="h-3.5 w-3.5" />
              </span>
            </div>
            <p className="mt-2 break-words text-lg font-bold text-slate-900 sm:text-xl">
              {isLoading ? "—" : card.value}
            </p>
          </div>
        );
      })}
    </div>
  );
}

function RequestDetailsModal({ requestId, open, onClose }) {
  const { data, isLoading, isError } = useTopupRequestDetails(
    open ? requestId : null,
  );

  const rows = [
    ["Request ID", data?._id || "—"],
    ["Organization", data?.organizationName || "—"],
    ["Requested By", data?.requestedByEmail || "—"],
    ["Amount (INR)", data ? formatINR(data.amountINR) : "—"],
    ["Expected Coins", data ? formatCoins(data.expectedCoins) : "—"],
    ["Approved Coins", data ? formatCoins(data.approvedCoins) : "—"],
    ["UTR / Reference", data?.utrNumber || "—"],
    ["Status", data?.status || "—"],
    ["Payment Note", data?.paymentNote || "—"],
    ["Submitted At", formatDateTime(data?.createdAt)],
    ["Reviewed By", data?.reviewedByEmail || "—"],
    ["Reviewed At", formatDateTime(data?.reviewedAt)],
    ["Rejection Reason", data?.rejectionReason || "—"],
  ];

  return (
    <Modal
      open={open}
      title="Top-up Request Details"
      onClose={onClose}
      width="sm:max-w-xl"
    >
      {isLoading ? (
        <div className="flex items-center justify-center gap-2 py-10 text-sm text-slate-500">
          <Loader2 className="h-4 w-4 animate-spin" /> Loading…
        </div>
      ) : isError ? (
        <p className="py-10 text-center text-sm text-red-600">
          Unable to load request details.
        </p>
      ) : (
        <dl className="divide-y divide-slate-100">
          {rows.map(([label, value]) => (
            <div
              key={label}
              className="grid grid-cols-1 gap-1 py-2.5 sm:grid-cols-3 sm:gap-3"
            >
              <dt className="text-xs font-semibold text-slate-500">{label}</dt>
              <dd className="min-w-0 break-words text-sm text-slate-800 sm:col-span-2">
                {label === "Status" && data ? (
                  <StatusBadge status={data.status} />
                ) : (
                  value
                )}
              </dd>
            </div>
          ))}
        </dl>
      )}
    </Modal>
  );
}

function ApproveModal({ request, open, onClose, onConfirm, isPending }) {
  return (
    <Modal
      open={open}
      title="Approve Top-up Request"
      onClose={onClose}
      footer={
        <>
          <button
            type="button"
            onClick={onClose}
            className="min-h-10 rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-600 transition hover:bg-slate-50"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={isPending}
            className="inline-flex min-h-10 items-center justify-center gap-2 rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-emerald-700 disabled:opacity-50"
          >
            {isPending ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <CheckCircle2 className="h-3.5 w-3.5" />
            )}
            Confirm &amp; Credit Coins
          </button>
        </>
      }
    >
      <div className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-800">
        Please verify that the payment has actually been received before
        approving. Coins are credited immediately and this action is logged.
      </div>

      <div className="mt-4 space-y-2 break-words text-sm text-slate-700">
        <p>
          <span className="font-semibold text-slate-500">Organization: </span>
          {request?.organizationName || "—"}
        </p>
        <p>
          <span className="font-semibold text-slate-500">Amount: </span>
          {formatINR(request?.amountINR)}
        </p>
        <p>
          <span className="font-semibold text-slate-500">
            Coins to credit:{" "}
          </span>
          {formatCoins(request?.expectedCoins)}
        </p>
        <p>
          <span className="font-semibold text-slate-500">UTR: </span>
          {request?.utrNumber || "—"}
        </p>
      </div>
    </Modal>
  );
}

function RejectModal({ open, onClose, onConfirm, isPending }) {
  const [reason, setReason] = useState("");

  useEffect(() => {
    if (open) setReason("");
  }, [open]);

  return (
    <Modal
      open={open}
      title="Reject Top-up Request"
      onClose={onClose}
      footer={
        <>
          <button
            type="button"
            onClick={onClose}
            className="min-h-10 rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-600 transition hover:bg-slate-50"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => onConfirm(reason.trim())}
            disabled={isPending || reason.trim().length < 3}
            className="inline-flex min-h-10 items-center justify-center gap-2 rounded-lg bg-red-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-red-700 disabled:opacity-50"
          >
            {isPending ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <XCircle className="h-3.5 w-3.5" />
            )}
            Reject Request
          </button>
        </>
      }
    >
      <label className="block">
        <span className="text-xs font-semibold text-slate-600">
          Rejection Reason (mandatory)
        </span>
        <textarea
          value={reason}
          onChange={(event) => setReason(event.target.value)}
          rows={3}
          placeholder="Enter the reason for rejection"
          className="mt-1 w-full resize-none rounded-lg border border-slate-200 bg-white px-3 py-2 text-base text-slate-900 sm:text-sm outline-none transition focus:border-red-400 focus:ring-2 focus:ring-red-100"
        />
      </label>
    </Modal>
  );
}

function TopupRequestsSection({ onToast }) {
  const [statusTab, setStatusTab] = useState("");
  const [search, setSearch] = useState("");
  const [utr, setUtr] = useState("");
  const [requestId, setRequestId] = useState("");
  const [minAmount, setMinAmount] = useState("");
  const [maxAmount, setMaxAmount] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);

  const [detailsId, setDetailsId] = useState(null);
  const [approveTarget, setApproveTarget] = useState(null);
  const [rejectTarget, setRejectTarget] = useState(null);

  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [debouncedUtr, setDebouncedUtr] = useState("");
  const [debouncedRequestId, setDebouncedRequestId] = useState("");
  const [showFilters, setShowFilters] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search.trim());
      setDebouncedUtr(utr.trim());
      setDebouncedRequestId(requestId.trim());
      setPage(1);
    }, 400);
    return () => clearTimeout(timer);
  }, [search, utr, requestId]);

  // Filters that apply immediately must also go back to page 1
  const updateFilter = (setter) => (event) => {
    setter(event.target.value);
    setPage(1);
  };

  const activeFilterCount = [
    utr,
    requestId,
    minAmount,
    maxAmount,
    from,
    to,
  ].filter(Boolean).length;

  const clearFilters = () => {
    setSearch("");
    setUtr("");
    setRequestId("");
    setMinAmount("");
    setMaxAmount("");
    setFrom("");
    setTo("");
    setPage(1);
  };

  const { data, isLoading, isFetching, isError, refetch } = useAllTopupRequests(
    {
      status: statusTab,
      utr: debouncedUtr,
      requestId: debouncedRequestId,
      q: debouncedSearch,
      minAmount,
      maxAmount,
      from: from ? `${from}T00:00:00` : "",
      to: to ? `${to}T23:59:59` : "",
      page,
      limit,
    },
  );

  const approveMutation = useApproveTopup();
  const rejectMutation = useRejectTopup();

  const items = data?.items ?? [];
  const total = data?.total ?? 0;
  const totalPages = data?.totalPages || Math.max(1, Math.ceil(total / limit));

  const handleApprove = async () => {
    if (!approveTarget) return;
    try {
      await approveMutation.mutateAsync(approveTarget._id);
      onToast("Top-up approved and coins credited.", false);
      setApproveTarget(null);
    } catch (error) {
      onToast(error?.message || "Failed to approve request", true);
    }
  };

  const handleReject = async (reason) => {
    if (!rejectTarget) return;
    try {
      await rejectMutation.mutateAsync({ id: rejectTarget._id, reason });
      onToast("Top-up request rejected.", false);
      setRejectTarget(null);
    } catch (error) {
      onToast(error?.message || "Failed to reject request", true);
    }
  };

  const STATUS_TABS = [
    { id: "", label: "All" },
    { id: "PENDING", label: "Pending" },
    { id: "APPROVED", label: "Approved" },
    { id: "REJECTED", label: "Rejected" },
  ];

  return (
    <div className="rounded-xl border border-slate-200 bg-white shadow-sm">
      <div className="border-b border-slate-100 px-4 py-4 sm:px-5">
        <h2 className="text-sm font-bold text-slate-900">Top-up Requests</h2>
        <p className="text-xs text-slate-500">
          Review, approve or reject wallet top-up payments from organizations.
        </p>

        <div className="mt-4 grid grid-cols-4 gap-2 sm:flex sm:flex-wrap">
          {STATUS_TABS.map((tab) => (
            <button
              key={tab.id || "all"}
              type="button"
              onClick={() => {
                setStatusTab(tab.id);
                setPage(1);
              }}
              className={`min-h-9 rounded-full border px-1 py-1.5 text-xs font-semibold transition sm:min-h-0 sm:px-3 ${
                statusTab === tab.id
                  ? "border-emerald-600 bg-emerald-600 text-white"
                  : "border-slate-200 bg-white text-slate-600 hover:border-emerald-300 hover:bg-emerald-50"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="mt-3 flex gap-2">
          <div className="relative min-w-0 flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Organization / note"
              aria-label="Search organization or note"
              className={`${INPUT_CLASS} pl-9`}
            />
          </div>
          <button
            type="button"
            onClick={() => setShowFilters((value) => !value)}
            aria-expanded={showFilters}
            className={`${SECONDARY_BUTTON} shrink-0 lg:hidden`}
          >
            <SlidersHorizontal className="h-3.5 w-3.5" />
            Filters{activeFilterCount ? ` (${activeFilterCount})` : ""}
          </button>
        </div>

        {/* Collapsible on phones and tablets, always visible on large screens */}
        <div
          className={`${showFilters ? "grid" : "hidden"} mt-3 grid-cols-2 gap-3 lg:grid lg:grid-cols-3 2xl:grid-cols-6`}
        >
          {[
            [
              "UTR / Reference",
              "text",
              utr,
              (event) => setUtr(event.target.value),
            ],
            [
              "Request ID",
              "text",
              requestId,
              (event) => setRequestId(event.target.value),
            ],
            ["Min ₹", "number", minAmount, updateFilter(setMinAmount)],
            ["Max ₹", "number", maxAmount, updateFilter(setMaxAmount)],
            ["From date", "date", from, updateFilter(setFrom)],
            ["To date", "date", to, updateFilter(setTo)],
          ].map(([label, type, value, onChange]) => (
            <label key={label} className="block min-w-0">
              <span className="mb-1 block text-xs font-semibold text-slate-500">
                {label}
              </span>
              <input
                type={type}
                value={value}
                onChange={onChange}
                className={`${INPUT_CLASS} min-h-10`}
              />
            </label>
          ))}
        </div>

        {(search || activeFilterCount > 0) && (
          <button
            type="button"
            onClick={clearFilters}
            className="mt-3 text-xs font-semibold text-emerald-700 underline"
          >
            Clear filters
          </button>
        )}
      </div>

      {isLoading ? (
        <div className="flex items-center justify-center gap-2 py-16 text-sm text-slate-500">
          <Loader2 className="h-4 w-4 animate-spin" /> Loading requests…
        </div>
      ) : isError ? (
        <div className="p-6 text-sm text-red-600">
          Unable to load requests.
          <button
            type="button"
            onClick={() => refetch()}
            className="ml-2 font-semibold underline"
          >
            Retry
          </button>
        </div>
      ) : items.length === 0 ? (
        <div className="p-10 text-center text-sm text-slate-500">
          No top-up requests found.
        </div>
      ) : (
        <>
          {/* Cards: phones, tablets and small laptops */}
          <ul className="grid grid-cols-1 gap-3 p-3 sm:p-4 md:grid-cols-2 xl:hidden">
            {items.map((request) => (
              <li
                key={request._id}
                className="flex min-w-0 flex-col rounded-xl border border-slate-200 p-4"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="break-words text-sm font-semibold text-slate-800">
                      {request.organizationName}
                    </p>
                    <p className="break-all text-xs text-slate-500">
                      {request.requestedByEmail}
                    </p>
                  </div>
                  <StatusBadge status={request.status} />
                </div>

                <dl className="mb-4 mt-3 grid grid-cols-2 gap-3">
                  <Field label="Amount" value={formatINR(request.amountINR)} />
                  <Field
                    label="Coins"
                    value={formatCoins(
                      request.approvedCoins || request.expectedCoins,
                    )}
                  />
                  <Field label="UTR" value={request.utrNumber || "—"} />
                  <Field
                    label="Date"
                    value={formatDateTime(request.createdAt)}
                  />
                </dl>

                <div className="mt-auto flex gap-2">
                  <button
                    type="button"
                    onClick={() => setDetailsId(request._id)}
                    className={`${SECONDARY_BUTTON} flex-1`}
                  >
                    <Eye className="h-3.5 w-3.5" /> View
                  </button>
                  {request.status === "PENDING" && (
                    <>
                      <button
                        type="button"
                        onClick={() => setApproveTarget(request)}
                        className={`${APPROVE_BUTTON} flex-1`}
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" /> Approve
                      </button>
                      <button
                        type="button"
                        onClick={() => setRejectTarget(request)}
                        className={`${REJECT_BUTTON} flex-1`}
                      >
                        <XCircle className="h-3.5 w-3.5" /> Reject
                      </button>
                    </>
                  )}
                </div>
              </li>
            ))}
          </ul>

          {/* Table: wide screens */}
          <div className="hidden overflow-x-auto xl:block">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-3 py-3 font-semibold">Organization</th>
                  <th className="px-3 py-3 text-right font-semibold">Amount</th>
                  <th className="px-3 py-3 text-right font-semibold">Coins</th>
                  <th className="px-3 py-3 font-semibold">UTR</th>
                  <th className="px-3 py-3 font-semibold">Status</th>
                  <th className="px-3 py-3 font-semibold">Date</th>
                  <th className="px-3 py-3 text-right font-semibold">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {items.map((request) => (
                  <tr key={request._id} className="hover:bg-slate-50/60">
                    {/* w-full gives this column all the spare width */}
                    <td className="w-full min-w-[220px] px-3 py-3">
                      <p className="break-words font-semibold text-slate-800">
                        {request.organizationName}
                      </p>
                      <p className="break-all text-xs text-slate-500">
                        {request.requestedByEmail}
                      </p>
                    </td>
                    <td className="whitespace-nowrap px-3 py-3 text-right font-semibold text-slate-800">
                      {formatINR(request.amountINR)}
                    </td>
                    <td className="px-3 py-3 text-right text-slate-700">
                      {formatCoins(
                        request.approvedCoins || request.expectedCoins,
                      )}
                    </td>
                    <td className="whitespace-nowrap px-3 py-3 font-mono text-xs text-slate-600">
                      {request.utrNumber}
                    </td>
                    <td className="px-3 py-3">
                      <StatusBadge status={request.status} />
                    </td>
                    <td className="whitespace-nowrap px-3 py-3 text-xs text-slate-600">
                      {formatDateTime(request.createdAt)}
                    </td>
                    <td className="px-3 py-3">
                      <div className="flex items-center justify-end gap-1.5 whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => setDetailsId(request._id)}
                          className={SECONDARY_BUTTON}
                        >
                          <Eye className="h-3.5 w-3.5" /> View
                        </button>
                        {request.status === "PENDING" && (
                          <>
                            <button
                              type="button"
                              onClick={() => setApproveTarget(request)}
                              className={APPROVE_BUTTON}
                            >
                              <CheckCircle2 className="h-3.5 w-3.5" /> Approve
                            </button>
                            <button
                              type="button"
                              onClick={() => setRejectTarget(request)}
                              className={REJECT_BUTTON}
                            >
                              <XCircle className="h-3.5 w-3.5" /> Reject
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}

      {items.length > 0 && (
        <>
          <PageSizeSelect
            value={limit}
            onChange={(size) => {
              setLimit(size);
              setPage(1);
            }}
          />
          <div className="min-w-0 overflow-x-auto">
            <Pagination
              page={data?.page || page}
              totalPages={totalPages}
              totalItems={total}
              pageSize={limit}
              isLoading={isFetching}
              onPageChange={setPage}
            />
          </div>
        </>
      )}

      <RequestDetailsModal
        requestId={detailsId}
        open={!!detailsId}
        onClose={() => setDetailsId(null)}
      />

      <ApproveModal
        request={approveTarget}
        open={!!approveTarget}
        onClose={() => setApproveTarget(null)}
        onConfirm={handleApprove}
        isPending={approveMutation.isPending}
      />

      <RejectModal
        open={!!rejectTarget}
        onClose={() => setRejectTarget(null)}
        onConfirm={handleReject}
        isPending={rejectMutation.isPending}
      />
    </div>
  );
}

function AdjustWalletForm({
  organizationId,
  organizationName,
  onDone,
  onToast,
}) {
  const [type, setType] = useState("CREDIT");
  const [coins, setCoins] = useState("");
  const [reason, setReason] = useState("");
  const adjustMutation = useAdjustWallet();

  const numericCoins = Number(coins);
  const canSubmit =
    Number.isInteger(numericCoins) &&
    numericCoins > 0 &&
    reason.trim().length >= 3 &&
    !adjustMutation.isPending;

  const handleSubmit = async (event) => {
    event.preventDefault();

    try {
      await adjustMutation.mutateAsync({
        organizationId,
        type,
        coins: numericCoins,
        reason: reason.trim(),
      });
      onToast(
        `Wallet ${type === "CREDIT" ? "credited" : "debited"} successfully.`,
        false,
      );
      setCoins("");
      setReason("");
      onDone?.();
    } catch (error) {
      onToast(error?.message || "Failed to adjust wallet", true);
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="mt-4 rounded-xl border border-slate-200 bg-slate-50/60 p-4"
    >
      <div className="flex items-center gap-2">
        <Pencil className="h-3.5 w-3.5 shrink-0 text-slate-500" />
        <h4 className="min-w-0 break-words text-xs font-bold text-slate-700">
          Manual Adjustment · {organizationName}
        </h4>
      </div>

      <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
        <label className="block">
          <span className="text-xs font-semibold text-slate-600">Type</span>
          <select
            value={type}
            onChange={(event) => setType(event.target.value)}
            className={`${INPUT_CLASS} mt-1 min-h-10 font-semibold`}
          >
            <option value="CREDIT">Credit</option>
            <option value="DEBIT">Debit</option>
          </select>
        </label>

        <label className="block">
          <span className="text-xs font-semibold text-slate-600">Coins</span>
          <input
            type="number"
            min="1"
            step="1"
            value={coins}
            onChange={(event) => setCoins(event.target.value)}
            placeholder="e.g. 100"
            className={`${INPUT_CLASS} mt-1 min-h-10`}
          />
        </label>

        <label className="block sm:col-span-2">
          <span className="text-xs font-semibold text-slate-600">
            Reason (mandatory)
          </span>
          <input
            type="text"
            value={reason}
            onChange={(event) => setReason(event.target.value)}
            placeholder="Reason for this adjustment"
            className={`${INPUT_CLASS} mt-1 min-h-10`}
          />
        </label>
      </div>

      <div className="mt-3 flex flex-col sm:flex-row sm:justify-end">
        <button
          type="submit"
          disabled={!canSubmit}
          className="inline-flex min-h-10 items-center justify-center gap-2 rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-emerald-700 disabled:opacity-50"
        >
          {adjustMutation.isPending ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
          ) : (
            <Coins className="h-3.5 w-3.5" />
          )}
          Apply Adjustment
        </button>
      </div>
    </form>
  );
}

function OrganizationWalletDetailModal({
  organization,
  open,
  onClose,
  onToast,
}) {
  const organizationId = organization?.organizationId;
  const [page, setPage] = useState(1);

  const { data: walletData, isLoading } = useOrganizationWallet(
    open ? organizationId : null,
  );
  const {
    data: txns,
    isLoading: isLoadingTxns,
    isFetching,
  } = useOrganizationTransactions(open ? organizationId : null, {
    page,
    limit: 10,
  });

  const items = txns?.items ?? [];
  const total = txns?.total ?? 0;
  const totalPages = txns?.totalPages || Math.max(1, Math.ceil(total / 10));
  const wallet = walletData?.wallet || {};

  return (
    <Modal
      open={open}
      title="Organization Wallet"
      onClose={onClose}
      width="sm:max-w-2xl"
    >
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          ["Balance", formatCoins(wallet.balanceCoins)],
          ["Credited", formatCoins(wallet.totalCreditedCoins)],
          ["Debited", formatCoins(wallet.totalDebitedCoins)],
          ["Value (INR)", formatINR(wallet.balanceCoins)],
        ].map(([label, value]) => (
          <div
            key={label}
            className="min-w-0 rounded-lg border border-slate-200 bg-slate-50/60 p-3"
          >
            <p className="text-[10px] font-bold uppercase tracking-wide text-slate-500">
              {label}
            </p>
            <p className="mt-1 break-words text-base font-bold text-slate-900">
              {isLoading ? "—" : value}
            </p>
          </div>
        ))}
      </div>

      {organizationId ? (
        <AdjustWalletForm
          organizationId={organizationId}
          organizationName={organization?.organizationName || "Organization"}
          onToast={onToast}
        />
      ) : null}

      <div className="mt-5">
        <h4 className="text-xs font-bold text-slate-700">
          Transaction History
        </h4>

        {isLoadingTxns ? (
          <div className="mt-3 flex items-center gap-2 text-xs text-slate-500">
            <Loader2 className="h-3.5 w-3.5 animate-spin" /> Loading
            transactions…
          </div>
        ) : items.length === 0 ? (
          <p className="mt-3 text-xs text-slate-500">No transactions yet.</p>
        ) : (
          <>
            <ul className="mt-3 divide-y divide-slate-100 rounded-lg border border-slate-200 sm:hidden">
              {items.map((txn) => (
                <li key={txn._id} className="p-3">
                  <div className="flex items-center justify-between gap-3">
                    <TransactionBadge type={txn.transactionType} />
                    <span className="text-sm font-semibold text-slate-800">
                      {formatCoins(txn.amountCoins)} coins
                    </span>
                  </div>
                  <dl className="mt-2 grid grid-cols-2 gap-2">
                    <Field
                      className="col-span-2"
                      label="Category"
                      value={txn.transactionCategory || "—"}
                    />
                    <Field label="Date" value={formatDateTime(txn.createdAt)} />
                    <Field
                      label="Balance"
                      value={formatCoins(txn.balanceAfter)}
                    />
                  </dl>
                </li>
              ))}
            </ul>

            <div className="mt-3 hidden overflow-x-auto rounded-lg border border-slate-200 sm:block">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 uppercase tracking-wide text-slate-500">
                  <tr>
                    <th className="px-3 py-2 font-semibold">Date</th>
                    <th className="px-3 py-2 font-semibold">Type</th>
                    <th className="px-3 py-2 font-semibold">Category</th>
                    <th className="px-3 py-2 text-right font-semibold">
                      Coins
                    </th>
                    <th className="px-3 py-2 text-right font-semibold">
                      Balance
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {items.map((txn) => (
                    <tr key={txn._id}>
                      <td className="px-3 py-2 text-slate-600">
                        {formatDateTime(txn.createdAt)}
                      </td>
                      <td className="px-3 py-2">
                        <TransactionBadge type={txn.transactionType} />
                      </td>
                      <td className="break-all px-3 py-2 text-slate-600">
                        {txn.transactionCategory || "—"}
                      </td>
                      <td className="px-3 py-2 text-right font-semibold text-slate-800">
                        {formatCoins(txn.amountCoins)}
                      </td>
                      <td className="px-3 py-2 text-right text-slate-600">
                        {formatCoins(txn.balanceAfter)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}

        {items.length > 0 && (
          <Pagination
            page={txns?.page || page}
            totalPages={totalPages}
            totalItems={total}
            pageSize={10}
            isLoading={isFetching}
            onPageChange={setPage}
          />
        )}
      </div>
    </Modal>
  );
}

function OrganizationWalletsSection({ onToast }) {
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [selected, setSelected] = useState(null);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search.trim());
      setPage(1);
    }, 400);
    return () => clearTimeout(timer);
  }, [search]);

  const { data, isLoading, isFetching, isError, refetch } =
    useOrganizationWallets({
      q: debouncedSearch,
      page,
      limit,
    });

  const items = data?.items ?? [];
  const total = data?.total ?? 0;
  const totalPages = data?.totalPages || Math.max(1, Math.ceil(total / limit));

  return (
    <div className="rounded-xl border border-slate-200 bg-white shadow-sm">
      <div className="flex flex-col gap-3 border-b border-slate-100 px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-5">
        <div>
          <h2 className="text-sm font-bold text-slate-900">
            Organization Wallets
          </h2>
          <p className="text-xs text-slate-500">
            Balances across all organizations. Open a wallet to adjust coins.
          </p>
        </div>

        <div className="relative w-full sm:w-64 sm:shrink-0">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search organization"
            aria-label="Search organization"
            className={`${INPUT_CLASS} pl-9`}
          />
        </div>
      </div>

      {isLoading ? (
        <div className="flex items-center justify-center gap-2 py-16 text-sm text-slate-500">
          <Loader2 className="h-4 w-4 animate-spin" /> Loading wallets…
        </div>
      ) : isError ? (
        <div className="p-6 text-sm text-red-600">
          Unable to load organization wallets.
          <button
            type="button"
            onClick={() => refetch()}
            className="ml-2 font-semibold underline"
          >
            Retry
          </button>
        </div>
      ) : items.length === 0 ? (
        <div className="p-10 text-center text-sm text-slate-500">
          No organization wallets found.
        </div>
      ) : (
        <>
          <ul className="grid grid-cols-1 gap-3 p-3 sm:p-4 md:grid-cols-2 lg:hidden">
            {items.map((wallet) => (
              <li
                key={wallet.organizationId}
                className="min-w-0 rounded-xl border border-slate-200 p-4"
              >
                <p className="break-words text-sm font-semibold text-slate-800">
                  {wallet.organizationName}
                </p>
                <p className="mt-1 break-words text-xl font-bold text-emerald-700">
                  {formatCoins(wallet.balanceCoins)}
                  <span className="ml-1 text-xs font-semibold text-slate-500">
                    coins
                  </span>
                </p>
                <dl className="mb-4 mt-3 grid grid-cols-2 gap-3">
                  <Field
                    label="Credited"
                    value={formatCoins(wallet.totalCreditedCoins)}
                  />
                  <Field
                    label="Debited"
                    value={formatCoins(wallet.totalDebitedCoins)}
                  />
                  <Field
                    className="col-span-2"
                    label="Updated"
                    value={formatDateTime(wallet.updatedAt)}
                  />
                </dl>
                <button
                  type="button"
                  onClick={() => setSelected(wallet)}
                  className={`${SECONDARY_BUTTON} w-full`}
                >
                  <Eye className="h-3.5 w-3.5" /> Manage
                </button>
              </li>
            ))}
          </ul>

          <div className="hidden overflow-x-auto lg:block">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-5 py-3 font-semibold">Organization</th>
                  <th className="px-5 py-3 text-right font-semibold">
                    Balance
                  </th>
                  <th className="px-5 py-3 text-right font-semibold">
                    Credited
                  </th>
                  <th className="px-5 py-3 text-right font-semibold">
                    Debited
                  </th>
                  <th className="px-5 py-3 font-semibold">Updated</th>
                  <th className="px-5 py-3 text-right font-semibold">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {items.map((wallet) => (
                  <tr
                    key={wallet.organizationId}
                    className="hover:bg-slate-50/60"
                  >
                    <td className="px-5 py-3 font-semibold text-slate-800">
                      {wallet.organizationName}
                    </td>
                    <td className="px-5 py-3 text-right font-semibold text-emerald-700">
                      {formatCoins(wallet.balanceCoins)}
                    </td>
                    <td className="px-5 py-3 text-right text-slate-600">
                      {formatCoins(wallet.totalCreditedCoins)}
                    </td>
                    <td className="px-5 py-3 text-right text-slate-600">
                      {formatCoins(wallet.totalDebitedCoins)}
                    </td>
                    <td className="whitespace-nowrap px-5 py-3 text-slate-600">
                      {formatDateTime(wallet.updatedAt)}
                    </td>
                    <td className="px-5 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => setSelected(wallet)}
                        className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2 py-1 text-xs font-semibold text-slate-600 transition hover:border-emerald-300 hover:bg-emerald-50"
                      >
                        <Eye className="h-3.5 w-3.5" /> Manage
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}

      {items.length > 0 && (
        <>
          <PageSizeSelect
            value={limit}
            onChange={(size) => {
              setLimit(size);
              setPage(1);
            }}
          />
          <div className="min-w-0 overflow-x-auto">
            <Pagination
              page={data?.page || page}
              totalPages={totalPages}
              totalItems={total}
              pageSize={limit}
              isLoading={isFetching}
              onPageChange={setPage}
            />
          </div>
        </>
      )}

      {/* key resets the history page and adjustment form for each organization */}
      <OrganizationWalletDetailModal
        key={selected?.organizationId || "closed"}
        organization={selected}
        open={!!selected}
        onClose={() => setSelected(null)}
        onToast={onToast}
      />
    </div>
  );
}

export default function SuperAdminWalletManagementPage() {
  const [activeTab, setActiveTab] = useState("requests");
  const [toast, setToast] = useState({
    visible: false,
    message: "",
    error: false,
  });

  const showToast = (message, error = false) =>
    setToast({ visible: true, message, error });

  const TABS = [
    { id: "requests", label: "Top-up Requests", icon: WalletIcon },
    { id: "wallets", label: "Organization Wallets", icon: Building2 },
  ];

  return (
    <div className="min-w-0 space-y-4 sm:space-y-6">
      <StatusToast
        visible={toast.visible}
        message={toast.message}
        isError={toast.error}
        onClose={() => setToast((prev) => ({ ...prev, visible: false }))}
      />

      <header className="flex items-center gap-3">
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
          <WalletIcon className="h-5 w-5" />
        </span>
        <div>
          <h1 className="text-lg font-bold text-[#17355f]">
            Wallet Management
          </h1>
          <p className="text-sm text-slate-500">
            Verify top-ups, credit coins and manage organization wallets.
          </p>
        </div>
      </header>

      <StatsHeader />

      <nav className="grid grid-cols-2 gap-2 sm:flex">
        {TABS.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;

          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`inline-flex min-h-10 items-center justify-center gap-2 rounded-lg border px-2 sm:px-4 py-2 text-xs font-semibold transition ${
                isActive
                  ? "border-emerald-600 bg-emerald-600 text-white"
                  : "border-slate-200 bg-white text-slate-600 hover:border-emerald-300 hover:bg-emerald-50"
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              {tab.label}
            </button>
          );
        })}
      </nav>

      {activeTab === "requests" && <TopupRequestsSection onToast={showToast} />}
      {activeTab === "wallets" && (
        <OrganizationWalletsSection onToast={showToast} />
      )}
    </div>
  );
}
