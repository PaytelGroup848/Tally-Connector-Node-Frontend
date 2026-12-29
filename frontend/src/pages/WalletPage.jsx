import { useEffect, useState } from "react";
import {
  ArrowDownLeft,
  ArrowUpRight,
  Clock,
  Coins,
  History,
  LayoutDashboard,
  Loader2,
  PlusCircle,
  ReceiptText,
  RefreshCw,
  Search,
  Wallet as WalletIcon,
} from "lucide-react";
import Pagination from "../components/Pagination";
import StatusToast from "../components/receipt/StatusToast";
import {
  useCreateTopupRequest,
  useTopupRequests,
  useWalletOverview,
  useWalletPricing,
  useWalletTransactions,
} from "../hooks/useWallet";

const TABS = [
  { id: "overview", label: "Overview", icon: LayoutDashboard },
  { id: "topup", label: "Top Up Wallet", icon: PlusCircle },
  { id: "transactions", label: "Transaction History", icon: History },
  { id: "requests", label: "Payment Requests", icon: ReceiptText },
];

const PAGE_SIZE = 10;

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

const formatCoins = (value) => `${Number(value || 0).toLocaleString("en-IN")}`;

const formatINR = (value) => `₹${Number(value || 0).toLocaleString("en-IN")}`;

const formatINR2 = (value) =>
  `₹${Number(value || 0).toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;

const GST_RATE = 18;

const roundHalfUp = (value) => Math.floor(value + 0.5);

const computeGstBreakdown = (grossINR, gstRate = GST_RATE) => {
  const grossPaise = Math.round(Number(grossINR) * 100);
  if (!Number.isFinite(grossPaise) || grossPaise <= 0) return null;

  const taxablePaise = Math.round(grossPaise / (1 + gstRate / 100));
  const gstPaise = grossPaise - taxablePaise;
  const coins = roundHalfUp(taxablePaise / 100);

  return {
    gross: grossPaise / 100,
    taxable: taxablePaise / 100,
    gst: gstPaise / 100,
    coins,
  };
};

const REQUEST_STATUS_STYLES = {
  PENDING: "bg-amber-50 text-amber-700 border-amber-200",
  APPROVED: "bg-emerald-50 text-emerald-700 border-emerald-200",
  REJECTED: "bg-red-50 text-red-700 border-red-200",
};

const TXN_TYPE_STYLES = {
  CREDIT: "bg-emerald-50 text-emerald-700 border-emerald-200",
  DEBIT: "bg-red-50 text-red-700 border-red-200",
  REFUND: "bg-blue-50 text-blue-700 border-blue-200",
  ADJUSTMENT: "bg-slate-100 text-slate-700 border-slate-200",
};

function StatCard({ icon: Icon, label, value, hint }) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex items-center justify-between">
        <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
          {label}
        </p>
        <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600">
          <Icon className="h-4 w-4" size={18} strokeWidth={2} />
        </span>
      </div>
      <p className="mt-3 text-2xl font-bold text-slate-900">{value}</p>
      {hint ? <p className="mt-1 text-xs text-slate-500">{hint}</p> : null}
    </div>
  );
}

function OverviewSection() {
  const { data, isLoading, isError, refetch, isFetching } = useWalletOverview();

  if (isLoading) {
    return (
      <div className="flex items-center justify-center gap-2 py-16 text-sm text-slate-500">
        <Loader2 className="h-4 w-4 animate-spin" /> Loading wallet overview…
      </div>
    );
  }

  if (isError) {
    return (
      <div className="rounded-xl border border-red-200 bg-red-50 p-6 text-sm text-red-700">
        Unable to load wallet overview.
        <button
          type="button"
          onClick={() => refetch()}
          className="ml-3 inline-flex items-center gap-1 font-semibold underline"
        >
          Retry
        </button>
      </div>
    );
  }

  const overview = data || {};

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-bold text-slate-900">Wallet Overview</h2>
          {/* <p className="text-sm text-slate-500">
            {overview.company?.name || "Wallet"} · 1 Coin = ₹
            {overview.conversionRate ?? 1}
          </p> */}
        </div>
        <button
          type="button"
          onClick={() => refetch()}
          disabled={isFetching}
          className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-600 transition hover:border-emerald-300 hover:bg-emerald-50 disabled:opacity-50"
        >
          <RefreshCw
            className={`h-3.5 w-3.5 ${isFetching ? "animate-spin" : ""}`}
          />
          Refresh
        </button>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <StatCard
          icon={WalletIcon}
          label="Available Balance"
          value={formatCoins(overview.balanceCoins)}
          hint="Coins ready to use"
        />
        <StatCard
          icon={Coins}
          label="Wallet Value"
          value={formatINR(overview.balanceINR)}
          hint="Equivalent in INR"
        />
        <StatCard
          icon={ArrowDownLeft}
          label="Total Coins Credited"
          value={formatCoins(overview.totalCreditedCoins)}
          hint="Lifetime credits"
        />
        <StatCard
          icon={ArrowUpRight}
          label="Total Coins Used"
          value={formatCoins(overview.totalUsedCoins)}
          hint="Lifetime debits"
        />
        <StatCard
          icon={Clock}
          label="Total Pending Top-ups"
          value={formatCoins(overview.pendingTopups?.count)}
          hint={`${formatINR(overview.pendingTopups?.amountINR)} awaiting approval`}
        />
      </div>
    </div>
  );
}

function TopUpSection({ onToast }) {
  const createTopup = useCreateTopupRequest();

  const [amount, setAmount] = useState("");
  const [utrNumber, setUtrNumber] = useState("");
  const [paymentNote, setPaymentNote] = useState("");

  const minTopup = 118;
  const companyName = "PAYTEL FINANCIAL TECHNOLOGIES PVT. LTD.";

  const numericAmount = Number(amount);
  const hasAmountInput =
    amount.trim() !== "" && Number.isFinite(numericAmount) && numericAmount > 0;
  const isValidAmount = hasAmountInput && numericAmount >= minTopup;
  const breakdown = hasAmountInput ? computeGstBreakdown(numericAmount) : null;
  const coins = breakdown?.coins ?? 0;

  const canSubmit =
    isValidAmount &&
    Number.isInteger(numericAmount) &&
    utrNumber.trim().length >= 6 &&
    !createTopup.isPending;

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (!isValidAmount) {
      onToast(`Minimum top-up amount is ₹${minTopup}`, true);
      return;
    }

    try {
      await createTopup.mutateAsync({
        amountINR: numericAmount,
        utrNumber: utrNumber.trim(),
        paymentNote: paymentNote.trim(),
      });

      setAmount("");
      setUtrNumber("");
      setPaymentNote("");
      onToast(
        "Payment request submitted. Coins will be credited after verification.",
        false,
      );
    } catch (error) {
      onToast(error?.message || "Failed to submit top-up request", true);
    }
  };

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
      <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="text-base font-bold text-slate-900">
          Step 1 · Pay &amp; Submit Reference
        </h2>
        <p className="mt-1 text-sm text-slate-500">
          Scan the QR code and complete the payment, then submit the UTR / UPI
          reference below for verification.
        </p>

        <div className="mt-5 flex flex-col items-center gap-3 rounded-xl border border-slate-200 bg-[#eef3f8] p-5">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
            Pay to
          </p>
          <p className="text-center text-sm font-bold text-slate-900">
            {companyName}
          </p>

          <img
            src="/QR-CODE.jpeg"
            alt="Wallet top-up payment QR code"
            className="h-52 w-52 rounded-lg border border-slate-200 bg-white object-contain p-2"
          />

          <div className="w-full rounded-lg border border-slate-200 bg-white px-4 py-3">
            <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
              UPI ID
            </p>
            <p className="mt-0.5 break-all text-sm font-semibold text-slate-900">
              yespay.bizsbiz26748@yesbankltd
            </p>
          </div>

          <p className="text-center text-xs text-slate-500">
            Scan with any UPI app to pay the exact amount entered on the right.
          </p>
        </div>
      </div>

      <form
        onSubmit={handleSubmit}
        className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm"
      >
        <h2 className="text-base font-bold text-slate-900">
          Step 2 · Top Up Details
        </h2>

        <div className="mt-5 space-y-4">
          <label className="block">
            <span className="text-xs font-semibold text-slate-600">
              Top-up Amount (INR, incl. GST)
            </span>
            <input
              type="number"
              min={minTopup}
              step="1"
              inputMode="numeric"
              value={amount}
              onChange={(event) => setAmount(event.target.value)}
              placeholder={`Minimum ₹${minTopup} (incl. GST)`}
              className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-900 outline-none transition focus:border-emerald-400 focus:ring-2 focus:ring-emerald-100"
            />
            <span className="mt-1 block text-xs text-slate-400">
              Amount is inclusive of {GST_RATE}% GST. Coins are credited on the
              taxable value (excl. GST).
            </span>
          </label>

          {numericAmount > 0 && numericAmount < minTopup ? (
            <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700">
              Minimum top-up amount is ₹{minTopup} (incl. GST).
            </p>
          ) : null}

          {breakdown ? (
            <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3">
              <p className="text-[10px] font-bold uppercase tracking-wider text-emerald-700">
                Payment Summary
              </p>
              <dl className="mt-2 space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <dt className="text-slate-600">Top-up Amount (incl. GST)</dt>
                  <dd className="font-semibold text-slate-800">
                    {formatINR2(breakdown.gross)}
                  </dd>
                </div>
                <div className="flex items-center justify-between text-xs">
                  <dt className="text-slate-600">GST @ {GST_RATE}%</dt>
                  <dd className="font-semibold text-slate-800">
                    {formatINR2(breakdown.gst)}
                  </dd>
                </div>
                <div className="flex items-center justify-between text-xs">
                  <dt className="text-slate-600">
                    Taxable Value (Wallet Credit)
                  </dt>
                  <dd className="font-semibold text-slate-800">
                    {formatINR2(breakdown.taxable)}
                  </dd>
                </div>
                <div className="mt-1 flex items-center justify-between border-t border-emerald-200 pt-2">
                  <dt className="text-xs font-semibold text-emerald-700">
                    You will receive
                  </dt>
                  <dd className="text-lg font-bold text-emerald-700">
                    {formatCoins(coins)} Coins
                  </dd>
                </div>
              </dl>
            </div>
          ) : (
            <div className="rounded-lg border border-slate-200 bg-slate-50 px-4 py-3 text-center text-xs text-slate-500">
              Enter an amount to see the GST &amp; coin breakdown.
            </div>
          )}

          <label className="block">
            <span className="text-xs font-semibold text-slate-600">
              UTR / UPI Reference Number
            </span>
            <input
              type="text"
              value={utrNumber}
              onChange={(event) =>
                setUtrNumber(event.target.value.toUpperCase())
              }
              placeholder="e.g. 123456789012"
              className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm uppercase tracking-wide text-slate-900 outline-none transition focus:border-emerald-400 focus:ring-2 focus:ring-emerald-100"
            />
          </label>

          <label className="block">
            <span className="text-xs font-semibold text-slate-600">
              Payment Note (optional)
            </span>
            <textarea
              value={paymentNote}
              onChange={(event) => setPaymentNote(event.target.value)}
              rows={3}
              maxLength={500}
              placeholder="Any note for the verification team"
              className="mt-1 w-full resize-none rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-900 outline-none transition focus:border-emerald-400 focus:ring-2 focus:ring-emerald-100"
            />
          </label>

          <button
            type="submit"
            disabled={!canSubmit}
            className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {createTopup.isPending ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <PlusCircle className="h-4 w-4" />
            )}
            Submit Payment Request
          </button>

          <p className="text-center text-xs text-slate-400">
            Coins are credited only after our team verifies your payment.
          </p>
        </div>
      </form>
    </div>
  );
}

function TransactionsSection() {
  const [page, setPage] = useState(1);
  const [type, setType] = useState("");
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search.trim());
      setPage(1);
    }, 400);

    return () => clearTimeout(timer);
  }, [search]);

  const { data, isLoading, isFetching, isError, refetch } =
    useWalletTransactions({
      type,
      q: debouncedSearch,
      page,
      limit: PAGE_SIZE,
    });

  const items = data?.items ?? [];
  const total = data?.total ?? 0;
  const totalPages =
    data?.totalPages || Math.max(1, Math.ceil(total / PAGE_SIZE));

  return (
    <div className="rounded-xl border border-slate-200 bg-white shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-6 py-4">
        <div>
          <h2 className="text-base font-bold text-slate-900">
            Transaction History
          </h2>
          <p className="text-xs text-slate-500">
            Immutable record of every coin credit and debit.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />

            <input
              type="text"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search Ref ID / description / UTR"
              aria-label="Search transactions"
              className="w-60 rounded-lg border border-slate-200 bg-white py-2 pl-9 pr-3 text-xs text-slate-700 outline-none transition focus:border-emerald-400"
            />
          </div>

          <select
            value={type}
            onChange={(event) => {
              setType(event.target.value);
              setPage(1);
            }}
            className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-600 outline-none transition focus:border-emerald-400"
          >
            <option value="">All Types</option>
            <option value="CREDIT">Credit</option>
            <option value="DEBIT">Debit</option>
            <option value="REFUND">Refund</option>
            <option value="ADJUSTMENT">Adjustment</option>
          </select>
        </div>
      </div>

      {isLoading ? (
        <div className="flex items-center justify-center gap-2 py-16 text-sm text-slate-500">
          <Loader2 className="h-4 w-4 animate-spin" />
          Loading transactions…
        </div>
      ) : isError ? (
        <div className="p-6 text-sm text-red-600">
          Unable to load transactions.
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
          No wallet transactions found.
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
              <tr>
                <th className="px-6 py-3 font-semibold">Date</th>
                <th className="px-6 py-3 font-semibold">Type</th>
                <th className="px-6 py-3 font-semibold">Category</th>
                <th className="px-6 py-3 text-right font-semibold">Coins</th>
                <th className="px-6 py-3 text-right font-semibold">
                  Balance After
                </th>
                <th className="px-6 py-3 font-semibold">Description</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-slate-100">
              {items.map((txn) => {
                const isCredit =
                  txn.transactionType === "CREDIT" ||
                  txn.transactionType === "REFUND";

                return (
                  <tr key={txn._id} className="hover:bg-slate-50/60">
                    <td className="whitespace-nowrap px-6 py-3 text-slate-600">
                      {formatDateTime(txn.createdAt)}
                    </td>

                    <td className="px-6 py-3">
                      <span
                        className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
                          TXN_TYPE_STYLES[txn.transactionType] ||
                          "bg-slate-100 text-slate-700 border-slate-200"
                        }`}
                      >
                        {txn.transactionType}
                      </span>
                    </td>

                    <td className="px-6 py-3 text-slate-600">
                      {txn.transactionCategory || "—"}
                    </td>

                    <td
                      className={`px-6 py-3 text-right font-semibold ${
                        isCredit ? "text-emerald-600" : "text-red-600"
                      }`}
                    >
                      {`${isCredit ? "+" : "-"} ${formatCoins(txn.amountCoins)} Coin(s)`}
                    </td>

                    <td className="px-6 py-3 text-right text-slate-700">
                      {formatCoins(txn.balanceAfter)}
                    </td>

                    <td className="px-6 py-3 text-slate-500">
                      {txn.description || txn.serviceName || "—"}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {items.length > 0 && (
        <Pagination
          page={data?.page || page}
          totalPages={totalPages}
          totalItems={total}
          pageSize={PAGE_SIZE}
          isLoading={isFetching}
          onPageChange={setPage}
        />
      )}
    </div>
  );
}

function RequestsSection() {
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState("");
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");

  // Debounce the search input (400ms) and reset to the first page.
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search.trim());
      setPage(1);
    }, 400);

    return () => clearTimeout(timer);
  }, [search]);

  const { data, isLoading, isFetching, isError, refetch } = useTopupRequests({
    status,
    q: debouncedSearch,
    page,
    limit: PAGE_SIZE,
  });

  const items = data?.items ?? [];
  const total = data?.total ?? 0;
  const totalPages =
    data?.totalPages || Math.max(1, Math.ceil(total / PAGE_SIZE));

  return (
    <div className="rounded-xl border border-slate-200 bg-white shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-6 py-4">
        <div>
          <h2 className="text-base font-bold text-slate-900">
            Payment Requests
          </h2>
          <p className="text-xs text-slate-500">
            Track the status of your submitted top-up payments.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <input
            type="text"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search UTR / note"
            className="w-44 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-700 outline-none transition focus:border-emerald-400"
          />
          <select
            value={status}
            onChange={(event) => {
              setStatus(event.target.value);
              setPage(1);
            }}
            className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-600 outline-none transition focus:border-emerald-400"
          >
            <option value="">All Statuses</option>
            <option value="PENDING">Pending</option>
            <option value="APPROVED">Approved</option>
            <option value="REJECTED">Rejected</option>
          </select>
        </div>
      </div>

      {isLoading ? (
        <div className="flex items-center justify-center gap-2 py-16 text-sm text-slate-500">
          <Loader2 className="h-4 w-4 animate-spin" /> Loading requests…
        </div>
      ) : isError ? (
        <div className="p-6 text-sm text-red-600">
          Unable to load payment requests.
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
          No top-up requests yet.
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
              <tr>
                <th className="px-6 py-3 font-semibold">Date</th>
                <th className="px-6 py-3 text-right font-semibold">Amount</th>
                <th className="px-6 py-3 text-right font-semibold">Coins</th>
                <th className="px-6 py-3 font-semibold">UTR</th>
                <th className="px-6 py-3 font-semibold">Status</th>
                <th className="px-6 py-3 font-semibold">Remarks</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {items.map((request) => (
                <tr key={request._id} className="hover:bg-slate-50/60">
                  <td className="whitespace-nowrap px-6 py-3 text-slate-600">
                    {formatDateTime(request.createdAt)}
                  </td>
                  <td className="px-6 py-3 text-right font-semibold text-slate-800">
                    {formatINR(request.amountINR)}
                  </td>
                  <td className="px-6 py-3 text-right text-slate-700">
                    {formatCoins(
                      request.approvedCoins || request.expectedCoins,
                    )}
                  </td>
                  <td className="px-6 py-3 font-mono text-xs text-slate-600">
                    {request.utrNumber}
                  </td>
                  <td className="px-6 py-3">
                    <span
                      className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
                        REQUEST_STATUS_STYLES[request.status] ||
                        "bg-slate-100 text-slate-700 border-slate-200"
                      }`}
                    >
                      {request.status}
                    </span>
                  </td>
                  <td className="px-6 py-3 text-slate-500">
                    {request.status === "REJECTED"
                      ? request.rejectionReason || "—"
                      : request.paymentNote || "—"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {items.length > 0 && (
        <Pagination
          page={data?.page || page}
          totalPages={totalPages}
          totalItems={total}
          pageSize={PAGE_SIZE}
          isLoading={isFetching}
          onPageChange={setPage}
        />
      )}
    </div>
  );
}

export default function WalletPage() {
  const [activeTab, setActiveTab] = useState("overview");
  const [toast, setToast] = useState({
    visible: false,
    message: "",
    error: false,
  });

  const showToast = (message, error = false) =>
    setToast({ visible: true, message, error });

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-6 sm:px-6 lg:px-8">
      <StatusToast
        visible={toast.visible}
        message={toast.message}
        isError={toast.error}
        onClose={() => setToast((prev) => ({ ...prev, visible: false }))}
      />

      <header className="flex items-center gap-3">
        <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
          <WalletIcon className="h-5 w-5" />
        </span>
        <div>
          <h1 className="text-xl font-bold text-slate-900">Wallet</h1>
          <p className="text-sm text-slate-500">
            Manage your coins, top-ups and payment history. 1 Coin = ₹ 1
          </p>
        </div>
      </header>

      <nav className="mt-6 flex flex-wrap gap-2 border-b border-slate-200">
        {TABS.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;

          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`-mb-px inline-flex items-center gap-2 border-b-2 px-4 py-2.5 text-sm font-semibold transition ${
                isActive
                  ? "border-emerald-600 text-emerald-700"
                  : "border-transparent text-slate-500 hover:text-slate-700"
              }`}
            >
              <Icon className="h-4 w-4" />
              {tab.label}
            </button>
          );
        })}
      </nav>

      <div className="mt-6">
        {activeTab === "overview" && <OverviewSection />}
        {activeTab === "topup" && <TopUpSection onToast={showToast} />}
        {activeTab === "transactions" && <TransactionsSection />}
        {activeTab === "requests" && <RequestsSection />}
      </div>
    </div>
  );
}
