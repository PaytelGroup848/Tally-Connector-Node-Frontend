import { useEffect, useMemo, useRef, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  Coins,
  Download,
  Eye,
  FileText,
  Loader2,
  RefreshCw,
  Search,
  Settings,
  SlidersHorizontal,
  X,
  XCircle,
} from "lucide-react";
import Pagination from "../components/Pagination";
import StatusToast from "../components/receipt/StatusToast";
import {
  useDownloadWalletInvoicePdf,
  useGenerateWalletInvoices,
  useOrganizationWalletLedger,
  useRetryWalletInvoice,
  useUpdateWalletGstConfig,
  useWalletGstConfig,
  useWalletInvoiceDetails,
  useWalletInvoiceTransactions,
  useWalletInvoices,
} from "../hooks/useSuperAdminWalletInvoice";

const PAGE_SIZE_OPTIONS = [10, 25, 50, 100];

const fmtINR = (value) =>
  `₹${Number(value || 0).toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;

const fmtCoins = (value) => Number(value || 0).toLocaleString("en-IN");

const fmtDateTime = (value) => {
  if (!value) return "—";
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
};

const fmtDate = (value) => {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

const STATUS_STYLES = {
  ISSUED: "bg-emerald-50 text-emerald-700 border-emerald-200",
  CANCELLED: "bg-red-50 text-red-700 border-red-200",
};

const INPUT_CLASS =
  "w-full min-w-0 rounded-lg border border-slate-200 bg-white px-3 py-2 text-base text-slate-700 outline-none transition focus:border-emerald-400 focus:ring-2 focus:ring-emerald-100 sm:text-xs";

const SECONDARY_BUTTON =
  "inline-flex min-h-10 items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-600 transition hover:border-emerald-300 hover:bg-emerald-50 sm:min-h-0";

const PRIMARY_BUTTON =
  "inline-flex min-h-10 items-center justify-center gap-1.5 rounded-lg bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-emerald-700 disabled:opacity-50 sm:min-h-0";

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

function Modal({ open, title, onClose, children, footer, width = "sm:max-w-lg" }) {
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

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

function Row({ label, value }) {
  return (
    <div className="grid grid-cols-1 gap-1 py-2.5 sm:grid-cols-3 sm:gap-3">
      <dt className="text-xs font-semibold text-slate-500">{label}</dt>
      <dd className="min-w-0 break-words text-sm text-slate-800 sm:col-span-2">
        {value ?? "—"}
      </dd>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Invoice details + underlying transactions (Organization → top-ups → credit)
// ---------------------------------------------------------------------------
function InvoiceDetailsModal({ invoiceId, open, onClose, onToast, onOpenLedger }) {
  const { data, isLoading, isError } = useWalletInvoiceDetails(open ? invoiceId : null);
  const { data: transactions, isLoading: txLoading } = useWalletInvoiceTransactions(
    open ? invoiceId : null,
  );
  const downloadPdf = useDownloadWalletInvoicePdf();
  const [downloading, setDownloading] = useState(false);

  const handleDownload = async () => {
    if (!data) return;
    try {
      setDownloading(true);
      await downloadPdf(data._id, data.invoiceNumber);
    } catch (err) {
      onToast(err.message || "Download failed", true);
    } finally {
      setDownloading(false);
    }
  };

  const lines = Array.isArray(transactions) ? transactions : [];

  return (
    <Modal
      open={open}
      title="Wallet Top-up Invoice Details"
      onClose={onClose}
      width="sm:max-w-3xl"
      footer={
        <>
          {data?.organizationId ? (
            <button
              type="button"
              onClick={() => onOpenLedger(data.organizationId, data.organizationName)}
              className={SECONDARY_BUTTON}
            >
              <Coins className="h-3.5 w-3.5" />
              View Org Ledger
            </button>
          ) : null}
          <button
            type="button"
            onClick={handleDownload}
            disabled={downloading || !data}
            className={PRIMARY_BUTTON}
          >
            {downloading ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Download className="h-3.5 w-3.5" />
            )}
            Download PDF
          </button>
        </>
      }
    >
      {isLoading ? (
        <div className="flex items-center justify-center gap-2 py-10 text-sm text-slate-500">
          <Loader2 className="h-4 w-4 animate-spin" /> Loading…
        </div>
      ) : isError ? (
        <p className="py-10 text-center text-sm text-red-600">
          Unable to load invoice details.
        </p>
      ) : (
        <>
          <dl className="divide-y divide-slate-100">
            <Row label="Invoice Number" value={data?.invoiceNumber} />
            <Row label="Organization" value={data?.organizationName} />
            <Row
              label="Billing Period"
              value={data?.billingPeriodLabel || data?.billingPeriod}
            />
            <Row label="Invoice Date" value={fmtDate(data?.invoiceDate)} />
            <Row label="Status" value={<StatusBadge status={data?.status} />} />
            <Row label="Tax Type" value={data?.taxType} />
            <Row label="Taxable Value" value={fmtINR(data?.taxableAmount)} />
            {data?.taxType === "IGST" ? (
              <Row label="IGST" value={fmtINR(data?.igstAmount)} />
            ) : (
              <>
                <Row label="CGST" value={fmtINR(data?.cgstAmount)} />
                <Row label="SGST" value={fmtINR(data?.sgstAmount)} />
              </>
            )}
            <Row label="Total GST" value={fmtINR(data?.totalGstAmount)} />
            <Row label="Gross Amount" value={fmtINR(data?.grossAmount)} />
            <Row label="Coins Credited" value={fmtCoins(data?.totalCoinsCredited)} />
            <Row
              label="Rounding Adjustment"
              value={fmtINR(data?.roundingAdjustment)}
            />
            <Row label="Total Amount" value={fmtINR(data?.totalInvoiceAmount)} />
            <Row label="Generated At" value={fmtDateTime(data?.generatedAt)} />
          </dl>

          {/* Underlying transactions */}
          <div className="mt-5">
            <h4 className="mb-2 text-xs font-bold uppercase tracking-wide text-slate-500">
              Underlying Top-up Transactions
            </h4>
            {txLoading ? (
              <div className="flex items-center justify-center gap-2 py-6 text-sm text-slate-500">
                <Loader2 className="h-4 w-4 animate-spin" /> Loading…
              </div>
            ) : lines.length === 0 ? (
              <p className="rounded-lg border border-slate-200 bg-slate-50 px-4 py-3 text-xs text-slate-500">
                No underlying transactions found.
              </p>
            ) : (
              <div className="overflow-x-auto rounded-lg border border-slate-200">
                <table className="w-full min-w-[720px] text-xs">
                  <thead className="bg-slate-50 text-slate-500">
                    <tr>
                      <th className="px-3 py-2 text-left font-semibold">Date</th>
                      <th className="px-3 py-2 text-left font-semibold">UTR</th>
                      <th className="px-3 py-2 text-right font-semibold">Gross</th>
                      <th className="px-3 py-2 text-right font-semibold">Taxable</th>
                      <th className="px-3 py-2 text-right font-semibold">GST</th>
                      <th className="px-3 py-2 text-right font-semibold">Coins</th>
                      <th className="px-3 py-2 text-left font-semibold">Approved By</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {lines.map((item, index) => {
                      const line = item.line || {};
                      const reviewer = item.topupRequest?.reviewedBy;
                      return (
                        <tr key={line.topupRequestId || index}>
                          <td className="px-3 py-2 text-slate-600">
                            {fmtDate(line.date || line.creditedAt)}
                          </td>
                          <td className="px-3 py-2 text-slate-600">
                            {line.utrNumber || "—"}
                          </td>
                          <td className="px-3 py-2 text-right text-slate-700">
                            {fmtINR(line.grossAmount)}
                          </td>
                          <td className="px-3 py-2 text-right text-slate-700">
                            {fmtINR(line.taxableAmount)}
                          </td>
                          <td className="px-3 py-2 text-right text-slate-700">
                            {fmtINR(line.gstAmount)}
                          </td>
                          <td className="px-3 py-2 text-right font-semibold text-emerald-700">
                            {fmtCoins(line.coinsCredited)}
                          </td>
                          <td className="px-3 py-2 text-slate-600">
                            {reviewer?.email || "—"}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      )}
    </Modal>
  );
}

// ---------------------------------------------------------------------------
// Organization wallet purchase ledger (drill-down)
// ---------------------------------------------------------------------------
function LedgerModal({ organization, open, onClose }) {
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);

  useEffect(() => {
    if (open) {
      setPage(1);
      setLimit(10);
    }
  }, [open, organization?.id]);

  const { data, isLoading, isError } = useOrganizationWalletLedger(
    open ? organization?.id : null,
    { page, limit },
  );

  const summary = data?.summary || {};
  const wallet = data?.wallet || {};
  const records = data?.records || [];

  return (
    <Modal
      open={open}
      title={`Wallet Ledger — ${organization?.name || ""}`}
      onClose={onClose}
      width="sm:max-w-4xl"
    >
      {isLoading ? (
        <div className="flex items-center justify-center gap-2 py-10 text-sm text-slate-500">
          <Loader2 className="h-4 w-4 animate-spin" /> Loading…
        </div>
      ) : isError ? (
        <p className="py-10 text-center text-sm text-red-600">
          Unable to load organization ledger.
        </p>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {[
              ["Wallet Balance", `${fmtCoins(wallet.balanceCoins)} coins`],
              ["Coins Purchased", fmtCoins(summary.totalCoinsPurchased)],
              ["Total Gross Paid", fmtINR(summary.totalGrossPayments)],
              ["Total Taxable", fmtINR(summary.totalTaxableValue)],
              ["Total GST Paid", fmtINR(summary.totalGstPaid)],
              ["Coins Used", fmtCoins(summary.totalWalletUsageCoins)],
            ].map(([label, value]) => (
              <div
                key={label}
                className="min-w-0 rounded-lg border border-slate-200 bg-white p-3"
              >
                <p className="text-[10px] font-bold uppercase tracking-wide text-slate-400">
                  {label}
                </p>
                <p className="mt-1 break-words text-sm font-bold text-slate-900">
                  {value}
                </p>
              </div>
            ))}
          </div>

          <div className="mt-5 overflow-x-auto rounded-lg border border-slate-200">
            <table className="w-full min-w-[760px] text-xs">
              <thead className="bg-slate-50 text-slate-500">
                <tr>
                  <th className="px-3 py-2 text-left font-semibold">Date</th>
                  <th className="px-3 py-2 text-left font-semibold">UTR</th>
                  <th className="px-3 py-2 text-right font-semibold">Gross</th>
                  <th className="px-3 py-2 text-right font-semibold">GST</th>
                  <th className="px-3 py-2 text-right font-semibold">Coins</th>
                  <th className="px-3 py-2 text-left font-semibold">Invoice</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {records.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-3 py-6 text-center text-slate-500">
                      No wallet purchases found.
                    </td>
                  </tr>
                ) : (
                  records.map((row) => (
                    <tr key={String(row.topupRequestId)}>
                      <td className="px-3 py-2 text-slate-600">{fmtDate(row.date)}</td>
                      <td className="px-3 py-2 text-slate-600">{row.utrNumber || "—"}</td>
                      <td className="px-3 py-2 text-right text-slate-700">
                        {fmtINR(row.grossAmount)}
                      </td>
                      <td className="px-3 py-2 text-right text-slate-700">
                        {fmtINR(row.gstAmount)}
                      </td>
                      <td className="px-3 py-2 text-right font-semibold text-emerald-700">
                        {fmtCoins(row.coinsCredited)}
                      </td>
                      <td className="px-3 py-2 text-slate-600">
                        {row.invoiceNumber || (
                          <span className="text-amber-600">Pending</span>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {data && data.totalPages > 1 ? (
            <div className="mt-3">
              <Pagination
                page={data.currentPage}
                totalPages={data.totalPages}
                totalItems={data.totalRecords}
                pageSize={data.pageSize}
                isLoading={isLoading}
                onPageChange={setPage}
              />
            </div>
          ) : null}
        </>
      )}
    </Modal>
  );
}

// ---------------------------------------------------------------------------
// Generate (manual run) modal
// ---------------------------------------------------------------------------
function GenerateModal({ open, onClose, onConfirm, isPending }) {
  const [billingPeriod, setBillingPeriod] = useState("");
  const [organizationId, setOrganizationId] = useState("");

  useEffect(() => {
    if (open) {
      setBillingPeriod("");
      setOrganizationId("");
    }
  }, [open]);

  return (
    <Modal
      open={open}
      title="Generate Monthly Wallet Invoices"
      onClose={onClose}
      footer={
        <>
          <button type="button" onClick={onClose} className={SECONDARY_BUTTON}>
            Cancel
          </button>
          <button
            type="button"
            disabled={isPending}
            onClick={() =>
              onConfirm({
                billingPeriod: billingPeriod || undefined,
                organizationId: organizationId.trim() || undefined,
              })
            }
            className={PRIMARY_BUTTON}
          >
            {isPending ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <RefreshCw className="h-3.5 w-3.5" />
            )}
            Run Generation
          </button>
        </>
      }
    >
      <div className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-800">
        Generation is idempotent — an organization that already has an invoice for
        the selected month will be skipped. Only approved &amp; credited top-ups are
        included.
      </div>

      <div className="mt-4 space-y-3">
        <label className="block">
          <span className="text-xs font-semibold text-slate-600">
            Billing Period (leave blank for previous month)
          </span>
          <input
            type="month"
            value={billingPeriod}
            onChange={(event) => setBillingPeriod(event.target.value)}
            className={`mt-1 ${INPUT_CLASS}`}
          />
        </label>

        <label className="block">
          <span className="text-xs font-semibold text-slate-600">
            Organization ID (optional — single org run)
          </span>
          <input
            type="text"
            value={organizationId}
            onChange={(event) => setOrganizationId(event.target.value)}
            placeholder="Mongo ObjectId of the organization"
            className={`mt-1 ${INPUT_CLASS}`}
          />
        </label>
      </div>
    </Modal>
  );
}

// ---------------------------------------------------------------------------
// GST config modal
// ---------------------------------------------------------------------------
const GST_FIELDS = [
  ["supplierName", "Supplier Name"],
  ["supplierAddressLine1", "Address Line 1"],
  ["supplierAddressLine2", "Address Line 2"],
  ["supplierCityPincode", "City & Pincode"],
  ["supplierGstin", "Supplier GSTIN"],
  ["supplierStateName", "State Name"],
  ["supplierStateCode", "State Code"],
  ["supplierCin", "CIN"],
  ["supplierEmail", "Email"],
  ["supplierWebsite", "Website"],
  ["jurisdiction", "Jurisdiction"],
  ["bankAccountHolder", "Bank Account Holder"],
  ["bankName", "Bank Name"],
  ["bankAccountNumber", "Bank Account Number"],
  ["bankBranch", "Bank Branch"],
  ["bankIFSC", "IFSC Code"],
  ["sacCode", "SAC Code"],
];

function GstConfigModal({ open, onClose, onToast }) {
  const { data, isLoading } = useWalletGstConfig();
  const updateMutation = useUpdateWalletGstConfig();
  const [form, setForm] = useState({});

  useEffect(() => {
    if (data) {
      setForm({
        ...data,
        gstRate: data.gstRate ?? 18,
        taxType: data.taxType || "AUTO",
        invoiceSeries: data.invoiceSeries || "WLT",
      });
    }
  }, [data]);

  const handleSave = async () => {
    const payload = { ...form };
    payload.gstRate = Number(payload.gstRate) || 18;
    delete payload._id;
    delete payload.createdAt;
    delete payload.updatedAt;
    delete payload.__v;

    try {
      await updateMutation.mutateAsync(payload);
      onToast("GST configuration saved");
      onClose();
    } catch (err) {
      onToast(err.message || "Failed to save GST config", true);
    }
  };

  return (
    <Modal
      open={open}
      title="Wallet Invoice GST Settings"
      onClose={onClose}
      width="sm:max-w-2xl"
      footer={
        <>
          <button type="button" onClick={onClose} className={SECONDARY_BUTTON}>
            Cancel
          </button>
          <button
            type="button"
            onClick={handleSave}
            disabled={updateMutation.isPending}
            className={PRIMARY_BUTTON}
          >
            {updateMutation.isPending ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <CheckCircle2 className="h-3.5 w-3.5" />
            )}
            Save Settings
          </button>
        </>
      }
    >
      {isLoading ? (
        <div className="flex items-center justify-center gap-2 py-10 text-sm text-slate-500">
          <Loader2 className="h-4 w-4 animate-spin" /> Loading…
        </div>
      ) : (
        <div className="space-y-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <label className="block">
              <span className="text-xs font-semibold text-slate-600">GST Rate (%)</span>
              <input
                type="number"
                value={form.gstRate ?? ""}
                onChange={(e) => setForm((p) => ({ ...p, gstRate: e.target.value }))}
                className={`mt-1 ${INPUT_CLASS}`}
              />
            </label>
            <label className="block">
              <span className="text-xs font-semibold text-slate-600">Tax Type</span>
              <select
                value={form.taxType || "AUTO"}
                onChange={(e) => setForm((p) => ({ ...p, taxType: e.target.value }))}
                className={`mt-1 ${INPUT_CLASS}`}
              >
                <option value="AUTO">AUTO (by state)</option>
                <option value="IGST">IGST</option>
                <option value="CGST_SGST">CGST + SGST</option>
              </select>
            </label>
            <label className="block">
              <span className="text-xs font-semibold text-slate-600">
                Invoice Series
              </span>
              <input
                type="text"
                value={form.invoiceSeries ?? ""}
                onChange={(e) =>
                  setForm((p) => ({ ...p, invoiceSeries: e.target.value }))
                }
                className={`mt-1 ${INPUT_CLASS}`}
              />
            </label>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {GST_FIELDS.map(([key, label]) => (
              <label key={key} className="block">
                <span className="text-xs font-semibold text-slate-600">{label}</span>
                <input
                  type="text"
                  value={form[key] ?? ""}
                  onChange={(e) => setForm((p) => ({ ...p, [key]: e.target.value }))}
                  className={`mt-1 ${INPUT_CLASS}`}
                />
              </label>
            ))}
          </div>

          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={!!form.gstConfigured}
              onChange={(e) =>
                setForm((p) => ({ ...p, gstConfigured: e.target.checked }))
              }
              className="h-4 w-4 rounded border-slate-300 text-emerald-600"
            />
            <span className="text-xs font-semibold text-slate-600">
              Mark GST details as verified / configured
            </span>
          </label>
        </div>
      )}
    </Modal>
  );
}

// ---------------------------------------------------------------------------
// Main page
// ---------------------------------------------------------------------------
function SuperAdminWalletInvoicesPage() {
  const [toast, setToast] = useState({ visible: false, message: "", isError: false });

  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [status, setStatus] = useState("");
  const [billingPeriod, setBillingPeriod] = useState("");
  const [sort, setSort] = useState("desc");
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [showFilters, setShowFilters] = useState(false);

  const [detailsId, setDetailsId] = useState(null);
  const [ledgerOrg, setLedgerOrg] = useState(null);
  const [showGenerate, setShowGenerate] = useState(false);
  const [showGst, setShowGst] = useState(false);

  const showToast = (message, isError = false) =>
    setToast({ visible: true, message, isError });

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search.trim());
      setPage(1);
    }, 400);
    return () => clearTimeout(timer);
  }, [search]);

  const setFilterAndReset = (setter) => (value) => {
    setter(value);
    setPage(1);
  };

  const { data, isLoading, isFetching, isError, refetch } = useWalletInvoices({
    status,
    billingPeriod,
    q: debouncedSearch,
    sort,
    page,
    limit,
  });

  const items = data?.items ?? [];
  const total = data?.total ?? 0;

  const generateMutation = useGenerateWalletInvoices();
  const retryMutation = useRetryWalletInvoice();
  const downloadPdf = useDownloadWalletInvoicePdf();
  const [downloadingId, setDownloadingId] = useState(null);

  const activeFilterCount = useMemo(
    () => [status, billingPeriod].filter(Boolean).length,
    [status, billingPeriod],
  );

  const clearFilters = () => {
    setSearch("");
    setStatus("");
    setBillingPeriod("");
    setSort("desc");
    setPage(1);
  };

  const handleDownload = async (invoice) => {
    try {
      setDownloadingId(invoice._id);
      await downloadPdf(invoice._id, invoice.invoiceNumber);
    } catch (err) {
      showToast(err.message || "Download failed", true);
    } finally {
      setDownloadingId(null);
    }
  };

  const handleGenerate = async (payload) => {
    try {
      const result = await generateMutation.mutateAsync(payload);
      showToast(
        `Generation done — ${result?.issuedCount ?? 0} issued, ${
          result?.failedCount ?? 0
        } failed`,
      );
      setShowGenerate(false);
    } catch (err) {
      showToast(err.message || "Generation failed", true);
    }
  };

  const handleRetry = async (invoice) => {
    try {
      await retryMutation.mutateAsync(invoice._id);
      showToast("Invoice regeneration attempted");
    } catch (err) {
      showToast(err.message || "Retry failed", true);
    }
  };

  return (
    <div className="space-y-5">
      <StatusToast
        visible={toast.visible}
        message={toast.message}
        isError={toast.isError}
        onClose={() => setToast((p) => ({ ...p, visible: false }))}
      />

      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-lg font-bold text-slate-900">
            Wallet Top-up Invoices
          </h1>
          <p className="text-xs text-slate-500">
            Monthly consolidated GST invoices for wallet top-ups across all
            organizations.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setShowGst(true)}
            className={SECONDARY_BUTTON}
          >
            <Settings className="h-3.5 w-3.5" />
            GST Settings
          </button>
          <button
            type="button"
            onClick={() => setShowGenerate(true)}
            className={PRIMARY_BUTTON}
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Generate Now
          </button>
        </div>
      </div>

      {/* Toolbar */}
      <div className="rounded-xl border border-slate-200 bg-white p-3 shadow-sm sm:p-4">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <div className="relative min-w-0 flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by invoice number, period or organization"
              className={`${INPUT_CLASS} pl-9`}
            />
          </div>
          <button
            type="button"
            onClick={() => setShowFilters((prev) => !prev)}
            className={SECONDARY_BUTTON}
          >
            <SlidersHorizontal className="h-3.5 w-3.5" />
            Filters
            {activeFilterCount > 0 ? (
              <span className="ml-1 rounded-full bg-emerald-600 px-1.5 text-[10px] font-bold text-white">
                {activeFilterCount}
              </span>
            ) : null}
          </button>
          <button
            type="button"
            onClick={() => refetch()}
            disabled={isFetching}
            className={SECONDARY_BUTTON}
          >
            <RefreshCw className={`h-3.5 w-3.5 ${isFetching ? "animate-spin" : ""}`} />
            Refresh
          </button>
        </div>

        {showFilters ? (
          <div className="mt-3 grid grid-cols-1 gap-3 border-t border-slate-100 pt-3 sm:grid-cols-2 lg:grid-cols-4">
            <label className="block">
              <span className="text-[10px] font-bold uppercase tracking-wide text-slate-400">
                Status
              </span>
              <select
                value={status}
                onChange={(e) => setFilterAndReset(setStatus)(e.target.value)}
                className={`mt-1 ${INPUT_CLASS}`}
              >
                <option value="">All</option>
                <option value="ISSUED">Issued</option>
                <option value="CANCELLED">Cancelled</option>
              </select>
            </label>

            <label className="block">
              <span className="text-[10px] font-bold uppercase tracking-wide text-slate-400">
                Billing Period
              </span>
              <input
                type="month"
                value={billingPeriod}
                onChange={(e) => setFilterAndReset(setBillingPeriod)(e.target.value)}
                className={`mt-1 ${INPUT_CLASS}`}
              />
            </label>

            <label className="block">
              <span className="text-[10px] font-bold uppercase tracking-wide text-slate-400">
                Sort
              </span>
              <select
                value={sort}
                onChange={(e) => setFilterAndReset(setSort)(e.target.value)}
                className={`mt-1 ${INPUT_CLASS}`}
              >
                <option value="desc">Newest first</option>
                <option value="asc">Oldest first</option>
              </select>
            </label>

            <div className="flex items-end">
              <button type="button" onClick={clearFilters} className={SECONDARY_BUTTON}>
                <XCircle className="h-3.5 w-3.5" />
                Clear Filters
              </button>
            </div>
          </div>
        ) : null}
      </div>

      {/* Table */}
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        {isLoading ? (
          <div className="flex items-center justify-center gap-2 py-16 text-sm text-slate-500">
            <Loader2 className="h-4 w-4 animate-spin" /> Loading wallet invoices…
          </div>
        ) : isError ? (
          <div className="flex flex-col items-center gap-3 py-16 text-sm text-red-600">
            <AlertCircle className="h-5 w-5" />
            Unable to load wallet invoices.
            <button type="button" onClick={() => refetch()} className={SECONDARY_BUTTON}>
              Retry
            </button>
          </div>
        ) : items.length === 0 ? (
          <div className="flex flex-col items-center gap-2 py-16 text-center">
            <FileText className="h-7 w-7 text-slate-300" />
            <p className="text-sm font-semibold text-slate-600">
              No wallet invoices found
            </p>
            <p className="text-xs text-slate-400">
              Invoices are generated on the first day of each month.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[900px] text-xs">
              <thead className="bg-slate-50 text-slate-500">
                <tr>
                  <th className="px-4 py-3 text-left font-semibold">Invoice #</th>
                  <th className="px-4 py-3 text-left font-semibold">Organization</th>
                  <th className="px-4 py-3 text-left font-semibold">Billing Period</th>
                  <th className="px-4 py-3 text-left font-semibold">Invoice Date</th>
                  <th className="px-4 py-3 text-right font-semibold">Gross</th>
                  <th className="px-4 py-3 text-right font-semibold">GST</th>
                  <th className="px-4 py-3 text-right font-semibold">Coins</th>
                  <th className="px-4 py-3 text-left font-semibold">Status</th>
                  <th className="px-4 py-3 text-right font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {items.map((invoice) => (
                  <tr key={invoice._id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3 font-semibold text-slate-800">
                      {invoice.invoiceNumber}
                    </td>
                    <td className="px-4 py-3 text-slate-600">
                      {invoice.organizationName || "—"}
                    </td>
                    <td className="px-4 py-3 text-slate-600">
                      {invoice.billingPeriodLabel || invoice.billingPeriod}
                    </td>
                    <td className="px-4 py-3 text-slate-600">
                      {fmtDate(invoice.invoiceDate)}
                    </td>
                    <td className="px-4 py-3 text-right text-slate-700">
                      {fmtINR(invoice.grossAmount)}
                    </td>
                    <td className="px-4 py-3 text-right text-slate-700">
                      {fmtINR(invoice.totalGstAmount)}
                    </td>
                    <td className="px-4 py-3 text-right font-semibold text-emerald-700">
                      {fmtCoins(invoice.totalCoinsCredited)}
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge status={invoice.status} />
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => setDetailsId(invoice._id)}
                          className="inline-flex h-8 items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 text-xs font-semibold text-slate-600 transition hover:border-emerald-300 hover:bg-emerald-50"
                          title="View details"
                        >
                          <Eye className="h-3.5 w-3.5" />
                          View
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDownload(invoice)}
                          disabled={downloadingId === invoice._id}
                          className="inline-flex h-8 items-center gap-1 rounded-md border border-emerald-200 bg-emerald-50 px-2.5 text-xs font-semibold text-emerald-700 transition hover:bg-emerald-100 disabled:opacity-60"
                          title="Download PDF"
                        >
                          {downloadingId === invoice._id ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          ) : (
                            <Download className="h-3.5 w-3.5" />
                          )}
                          PDF
                        </button>
                        <button
                          type="button"
                          onClick={() => handleRetry(invoice)}
                          disabled={retryMutation.isPending}
                          className="inline-flex h-8 items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 text-xs font-semibold text-slate-600 transition hover:border-emerald-300 hover:bg-emerald-50 disabled:opacity-60"
                          title="Retry generation"
                        >
                          <RefreshCw className="h-3.5 w-3.5" />
                          Retry
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {!isLoading && !isError && items.length > 0 ? (
          <Pagination
            page={page}
            totalPages={Math.max(1, Math.ceil(total / limit))}
            totalItems={total}
            pageSize={limit}
            isLoading={isFetching}
            onPageChange={setPage}
          />
        ) : null}
      </div>

      {/* Page size */}
      {!isLoading && !isError && items.length > 0 ? (
        <div className="flex justify-end">
          <label className="flex items-center gap-2 text-xs text-slate-500">
            Rows per page
            <select
              value={limit}
              onChange={(e) => {
                setLimit(Number(e.target.value));
                setPage(1);
              }}
              className="rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-xs font-semibold text-slate-600 outline-none focus:border-emerald-400"
            >
              {PAGE_SIZE_OPTIONS.map((size) => (
                <option key={size} value={size}>
                  {size}
                </option>
              ))}
            </select>
          </label>
        </div>
      ) : null}

      {/* Modals */}
      <InvoiceDetailsModal
        invoiceId={detailsId}
        open={!!detailsId}
        onClose={() => setDetailsId(null)}
        onToast={showToast}
        onOpenLedger={(id, name) => setLedgerOrg({ id, name })}
      />

      <LedgerModal
        organization={ledgerOrg}
        open={!!ledgerOrg}
        onClose={() => setLedgerOrg(null)}
      />

      <GenerateModal
        open={showGenerate}
        onClose={() => setShowGenerate(false)}
        onConfirm={handleGenerate}
        isPending={generateMutation.isPending}
      />

      <GstConfigModal
        open={showGst}
        onClose={() => setShowGst(false)}
        onToast={showToast}
      />
    </div>
  );
}

export default SuperAdminWalletInvoicesPage;
