import { useEffect, useState } from "react";
import useAuthStore from "../store/authStore";
import { Eye, FileDown, Loader2 } from "lucide-react";
import { FaWhatsapp } from "react-icons/fa";
import {
  extractPurchasePagination,
  extractPurchaseTotalAmount,
  extractPurchases,
  fetchCompanyPurchases,
} from "../services/companiesApi";

import { downloadVoucherPdf } from "../services/voucherPdfApi";
import { fetchShareLink } from "../services/voucherPreviewApi";
import VoucherPreviewModal from "../components/VoucherPreviewModal";
import DateRangePicker from "../components/DateRangePicker";

const supplierFields = [
  ["Supplier’s Name", "Supplier’s Name"],
  ["Supplier’s Country", "Supplier’s Country"],
  ["Supplier’s State", "Supplier’s State"],
  ["Registration Type", "Registration Type"],
  ["Postal Code", "Postal Code"],
  ["GSTIN/UIN", "GSTIN/UIN"],
  ["Place of Supply", "Place of Supply"],
];

const consigneeFields = [
  ["Consignee Name", "Consignee Name"],
  ["GSTIN/UIN", "GSTIN/UIN"],
  ["Consignee Country", "Country"],
  ["Consignee State", "State"],
  ["Postal Code", "Postal Code"],
];

const dispatchFields = [
  ["Dispatch From", "Dispatch From"],
  ["Dispatch Through", "Dispatch Through"],
  ["Vehicle Number", "Vehicle Number"],
  ["Transporter Name", "Transporter Name"],
  ["Transporter ID", "Transporter ID"],
  ["Dispatch Date", "Dispatch Date"],
];

const orderFields = [
  ["Order No", "Order No"],
  ["Order Date", "Order Date"],
  ["Reference No", "Reference No"],
  ["Buyer Order No", "Buyer Order No"],
  ["Terms of Delivery", "Terms of Delivery"],
  ["Other Reference", "Other Reference"],
];

const tabs = {
  "Supplier’s Details": supplierFields,
  "Consignee Details": consigneeFields,
  "Dispatch Details": dispatchFields,
  "Order Details": orderFields,
};

// ============================================================
// REUSABLE INPUT
// ============================================================

function InputField({ label, placeholder, search = false }) {
  return (
    <label className="flex flex-col gap-1">
      <span className="text-xs font-medium text-slate-700">{label}</span>

      <div className="relative">
        <input
          placeholder={placeholder}
          className="h-10 w-full rounded-md border border-slate-300 bg-white px-3 pr-9 text-sm outline-none focus:border-green-600 focus:ring-2 focus:ring-green-100"
        />

        {search && (
          <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-slate-400">
            ⌕
          </span>
        )}
      </div>
    </label>
  );
}

// ============================================================
// ITEMS TABLE
// ============================================================

function ItemsTable() {
  const [rows, setRows] = useState([1]);

  const addRow = () => {
    setRows([...rows, rows.length + 1]);
  };

  const removeRow = (index) => {
    setRows(rows.filter((_, i) => i !== index));
  };

  return (
    <div className="mt-5 overflow-x-auto rounded-lg border border-slate-200 bg-white">
      <div className="min-w-[1100px]">
        {/* HEADER */}
        <div className="grid grid-cols-[220px_70px_90px_80px_80px_110px_120px_200px_100px_70px_45px] gap-2 bg-slate-100 p-2 text-xs font-semibold text-slate-600">
          <div>Items</div>
          <div>Qty</div>
          <div>Rate</div>
          <div>Units</div>
          <div>Disc %</div>
          <div>HSN Code</div>
          <div>Godown</div>
          <div>Description</div>
          <div>Amount</div>
          <div>Tax</div>

          <button
            onClick={addRow}
            className="flex h-7 w-7 items-center justify-center rounded-md bg-green-600 text-lg font-bold leading-none text-white transition hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-green-300"
          >
            +
          </button>
        </div>

        {/* ROWS */}
        {rows.map((_, index) => (
          <div
            key={index}
            className="grid grid-cols-[220px_70px_90px_80px_80px_110px_120px_200px_100px_70px_45px] gap-2 border-t p-2"
          >
            <input placeholder="Search Item" className="input" />

            <input value="0" readOnly className="input" />

            <input value="0" readOnly className="input" />

            <select className="input">
              <option>-</option>
              <option>PCS</option>
              <option>KG</option>
              <option>BOX</option>
            </select>

            <input value="0" readOnly className="input" />

            <input placeholder="" className="input" />

            <input placeholder="Search Godown" className="input" />

            <input placeholder="Enter Notes" className="input" />

            <input value="0" readOnly className="input" />

            <div className="flex items-center justify-center">
              <input type="checkbox" />
            </div>

            <button
              onClick={() => removeRow(index)}
              className="rounded bg-slate-100 text-lg text-slate-500"
            >
              ×
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}

// ============================================================
// MAIN COMPONENT
// ============================================================

function PurchasePage({ companyId }) {
  const accessToken = useAuthStore((state) => state.accessToken);

  const [advancedOpen, setAdvancedOpen] = useState(true);

  const [activeTab, setActiveTab] = useState("Supplier’s Details");

  const [purchases, setPurchases] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [pagination, setPagination] = useState({});
  const [totalAmount, setTotalAmount] = useState(null);
  const [query, setQuery] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [pageState, setPageState] = useState({ companyId, page: 1 });
  const currentPage = pageState.companyId === companyId ? pageState.page : 1;
  const setCurrentPage = (page) => {
    setPageState((state) => ({
      companyId,
      page:
        typeof page === "function"
          ? page(state.companyId === companyId ? state.page : 1)
          : page,
    }));
  };
  const [pageSize, setPageSize] = useState(20);
  const [downloadingId, setDownloadingId] = useState(null);
  const [previewId, setPreviewId] = useState(null);
  const [sharingId, setSharingId] = useState(null);

  const handleDownload = async (purchase) => {
    const purchaseId = purchase?._id || purchase?.id;

    try {
      setDownloadingId(purchaseId);

      await downloadVoucherPdf(companyId, purchase);
    } catch (err) {
      alert(err?.message || "Purchase PDF download failed");
    } finally {
      setDownloadingId(null);
    }
  };

  const handleShareWhatsApp = async (voucherId, fileName = "invoice") => {
    if (!voucherId) return;

    setSharingId(voucherId);

    try {
      const url = await fetchShareLink(
        accessToken,
        companyId,
        voucherId,
        "ORIGINAL",
      );

      const message = `Hello,\n\nPlease find your invoice (${fileName} - ORIGINAL) here:\n${url}\n\nThank you,\nCtrlBooks`;
      window.open(
        `https://wa.me/?text=${encodeURIComponent(message)}`,
        "_blank",
      );
    } catch (err) {
      alert(err?.message || "Failed to share on WhatsApp");
    } finally {
      setSharingId(null);
    }
  };

  const fields = tabs[activeTab];

  useEffect(() => {
    if (!accessToken || !companyId) {
      setPurchases([]);
      setPagination({});
      setTotalAmount(null);
      setIsLoading(false);
      setErrorMessage(
        accessToken
          ? "No company selected."
          : "Session expired. Please sign in.",
      );
      return undefined;
    }

    let isMounted = true;

    setIsLoading(true);
    setErrorMessage("");
    setTotalAmount(null);

    fetchCompanyPurchases(accessToken, companyId, {
      q: query,
      from: startDate,
      to: endDate,
      page: currentPage,
      limit: pageSize,
    })
      .then((response) => {
        if (!isMounted) return;

        const nextPurchases = extractPurchases(response);
        const nextPagination = extractPurchasePagination(response);

        setPurchases(nextPurchases);
        setPagination(nextPagination);
        setTotalAmount(extractPurchaseTotalAmount(response));
      })
      .catch((error) => {
        if (isMounted) {
          setPurchases([]);
          setPagination({});
          setTotalAmount(null);
          setErrorMessage(error?.message || "Unable to load purchases");
        }
      })
      .finally(() => {
        if (isMounted) {
          setIsLoading(false);
        }
      });

    return () => {
      isMounted = false;
    };
  }, [
    accessToken,
    companyId,
    query,
    currentPage,
    pageSize,
    startDate,
    endDate,
  ]);

  const getPurchaseValue = (purchase, keys) => {
    for (const key of keys) {
      const value = purchase?.[key];
      if (value !== null && value !== undefined && String(value).trim()) {
        return String(value).trim();
      }
    }

    return "-";
  };

  const formatCurrency = (value) => {
    const numericValue = Number(value);

    if (Number.isNaN(numericValue)) {
      return "-";
    }

    return `₹ ${numericValue.toLocaleString("en-IN")}`;
  };

  const formatDate = (value) => {
    if (!value) return "-";

    const date = new Date(value);

    return Number.isNaN(date.getTime())
      ? value
      : date.toLocaleDateString("en-IN", {
          timeZone: "Asia/Kolkata",
          day: "2-digit",
          month: "2-digit",
          year: "numeric",
        });
  };

  const totalFromApi = [
    pagination?.total,
    pagination?.totalItems,
    pagination?.totalRecords,
    pagination?.totalCount,
    pagination?.count,
    pagination?.total_count,
  ].find(
    (value) =>
      value !== undefined &&
      value !== null &&
      String(value).trim() !== "" &&
      Number.isFinite(Number(value)),
  );
  const hasTotalFromApi = totalFromApi !== undefined;
  const totalItems = hasTotalFromApi ? Number(totalFromApi) : purchases.length;
  const totalPagesFromApi = Number(
    pagination?.totalPages ??
      pagination?.total_pages ??
      pagination?.pages ??
      pagination?.pageCount ??
      pagination?.page_count,
  );
  const totalPages =
    Number.isFinite(totalPagesFromApi) && totalPagesFromApi > 0
      ? totalPagesFromApi
      : hasTotalFromApi
        ? Math.max(1, Math.ceil(totalItems / pageSize))
        : Math.max(1, currentPage + (purchases.length >= pageSize ? 1 : 0));
  const safeCurrentPage = Math.min(currentPage, totalPages);
  const pageItems =
    totalPages <= 7
      ? Array.from({ length: totalPages }, (_, index) => index + 1)
      : safeCurrentPage <= 4
        ? [1, 2, 3, 4, 5, "...", totalPages]
        : safeCurrentPage >= totalPages - 3
          ? [
              1,
              "...",
              totalPages - 4,
              totalPages - 3,
              totalPages - 2,
              totalPages - 1,
              totalPages,
            ]
          : [
              1,
              "...",
              safeCurrentPage - 1,
              safeCurrentPage,
              safeCurrentPage + 1,
              "...",
              totalPages,
            ];

  return (
    <div className="min-h-[calc(100vh-60px)] bg-[#eef3f8]">
      <div className="bg-white px-5 py-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <span className="block text-xs text-slate-600">
              Total Purchase Amount
            </span>
            <strong className="mt-1 block text-xl font-bold text-slate-900">
              {totalAmount === null
                ? "—"
                : `₹ ${totalAmount.toLocaleString("en-IN", {
                    minimumFractionDigits: 2,
                    maximumFractionDigits: 2,
                  })}`}
            </strong>
            <span className="mt-1 block text-xs text-slate-500">
              {hasTotalFromApi
                ? `${totalItems} records`
                : `${purchases.length} records on this page`}
            </span>
          </div>
          <DateRangePicker
            startDate={startDate}
            endDate={endDate}
            onChange={(nextStartDate, nextEndDate) => {
              setCurrentPage(1);
              setStartDate(nextStartDate);
              setEndDate(nextEndDate);
            }}
          />
        </div>
      </div>

      <section className="mx-3 mt-2 overflow-hidden rounded-[6px] border border-white bg-white shadow-[0_3px_15px_rgba(24,33,43,0.06)]">
        <div className="flex flex-col gap-3 border-b border-slate-100 px-6 py-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex w-full flex-col gap-3 sm:w-auto sm:flex-row sm:items-center">
            <label className="flex h-9 w-full items-center rounded-lg border border-slate-200 px-3 text-sm text-slate-500 sm:w-64">
              <input
                value={query}
                onChange={(event) => {
                  setCurrentPage(1);
                  setQuery(event.target.value);
                }}
                placeholder="Search party ledger or voucher no."
                className="w-full bg-transparent outline-none placeholder:text-slate-400"
              />
            </label>

            <label className="flex items-center gap-2 text-sm text-slate-600">
              <span>Show</span>
              <select
                value={pageSize}
                onChange={(event) => {
                  setPageSize(Number(event.target.value));
                  setCurrentPage(1);
                }}
                className="rounded-lg border border-slate-200 bg-white px-3 py-2 outline-none"
                aria-label="Rows per page"
              >
                {[10, 20, 30, 50].map((limit) => (
                  <option key={limit} value={limit}>
                    {limit}
                  </option>
                ))}
              </select>
              <span>records</span>
            </label>
          </div>

          <span className="text-xs text-slate-500">
            {totalItems > 0
              ? `${(safeCurrentPage - 1) * pageSize + 1}-${Math.min(
                  safeCurrentPage * pageSize,
                  totalItems,
                )} of ${hasTotalFromApi ? totalItems : "at least"}`
              : "0 records"}{" "}
            · Page {safeCurrentPage} of {totalPages}
          </span>
        </div>

        {errorMessage && (
          <div className="mx-4 mb-2 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-[12px] text-red-700">
            {errorMessage}
          </div>
        )}

        <div className="overflow-x-auto px-3 pb-1">
          {isLoading ? (
            <div className="flex min-h-[150px] items-center justify-center border-y border-slate-100 text-sm text-slate-500">
              Loading purchases...
            </div>
          ) : (
            <table className="min-w-[1200px] w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="whitespace-nowrap px-5 py-3 font-semibold text-center">
                    S.No
                  </th>
                  <th className="whitespace-nowrap px-5 py-3 font-semibold">
                    Party Ledger
                  </th>
                  <th className="whitespace-nowrap px-5 py-3 font-semibold">
                    Voucher No
                  </th>
                  <th className="whitespace-nowrap px-5 py-3 font-semibold">
                    Date
                  </th>

                  <th className="whitespace-nowrap px-5 py-3 font-semibold">
                    Amount
                  </th>
                  <th className="whitespace-nowrap px-5 py-3 font-semibold">
                    Narration
                  </th>
                  <th className="whitespace-nowrap px-5 py-3 font-semibold">
                    Voucher Type
                  </th>

                  <th className="whitespace-nowrap px-5 py-3 text-center font-semibold">
                    Action
                  </th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-100">
                {purchases.length > 0 ? (
                  purchases.map((purchase, index) => {
                    const voucherNumber = getPurchaseValue(purchase, [
                      "voucherNumber",
                      "voucherNo",
                      "voucher_no",
                      "invoiceNo",
                      "invoice_no",
                      "number",
                    ]);

                    const purchaseId = purchase?._id || purchase?.id;
                    const isDownloading = downloadingId === purchaseId;

                    const partyLedger = getPurchaseValue(purchase, [
                      "partyLedger",
                      "partyName",
                      "party_name",
                      "party",
                      "supplierName",
                      "supplier_name",
                      "customerName",
                      "ledgerName",
                      "name",
                    ]);

                    const amount =
                      purchase?.amount ??
                      purchase?.total ??
                      purchase?.grandTotal ??
                      purchase?.totalAmount ??
                      0;

                    const narration = getPurchaseValue(purchase, [
                      "narration",
                      "description",
                      "notes",
                    ]);

                    const voucherType = getPurchaseValue(purchase, [
                      "voucherType",
                      "voucher_type",
                      "type",
                    ]);

                    return (
                      <tr
                        key={
                          purchase?._id ||
                          purchase?.id ||
                          `${voucherNumber}-${index}`
                        }
                        className="text-xs text-slate-700 hover:bg-slate-50"
                      >
                        <td className="px-5 py-3 text-center font-medium text-slate-500">
                          {(safeCurrentPage - 1) * pageSize + index + 1}
                        </td>
                        <td className="max-w-[240px] px-5 py-3 leading-5 [overflow-wrap:anywhere]">
                          {partyLedger}
                        </td>
                        <td className="max-w-[240px] px-5 py-3 leading-5 [overflow-wrap:anywhere]">
                          {voucherNumber}
                        </td>
                        <td className="px-5 py-3 leading-5 text-slate-700">
                          {formatDate(
                            purchase?.date ||
                              purchase?.voucherDate ||
                              purchase?.createdAt,
                          )}
                        </td>

                        <td className="px-5 py-3 leading-5 text-slate-700">
                          {formatCurrency(amount)}
                        </td>
                        <td className="max-w-[320px] px-5 py-3 leading-5 [overflow-wrap:anywhere]">
                          {narration}
                        </td>
                        <td className="px-5 py-3 leading-5 text-slate-700">
                          {voucherType}
                        </td>

                        <td className="whitespace-nowrap px-5 py-3 text-center">
                          <button
                            type="button"
                            onClick={() => setPreviewId(purchase._id)}
                            className="inline-flex items-center gap-1.5 mr-5 rounded-md border border-sky-200 bg-sky-50 px-3 py-1.5 text-xs font-semibold text-sky-700 transition hover:bg-sky-100"
                          >
                            <Eye size={14} />
                            View
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDownload(purchase)}
                            disabled={isDownloading || !purchaseId}
                            className="
      inline-flex h-8 min-w-[80px]
      items-center justify-center gap-1.5
      rounded-md border border-red-200
      bg-white px-3 text-xs font-medium
      text-red-600 transition
      hover:border-red-300 hover:bg-red-50
      disabled:cursor-wait disabled:opacity-60
    "
                            title={
                              isDownloading
                                ? "Generating PDF..."
                                : "Download Purchase PDF"
                            }
                            aria-label={
                              isDownloading
                                ? "Generating PDF..."
                                : "Download Purchase PDF"
                            }
                          >
                            {isDownloading ? (
                              <>
                                <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-red-600 border-t-transparent" />
                                <span>Wait...</span>
                              </>
                            ) : (
                              <>
                                <FileDown size={14} strokeWidth={2} />
                                <span>PDF</span>
                              </>
                            )}
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              handleShareWhatsApp(purchaseId, voucherNumber)
                            }
                            disabled={sharingId === purchaseId || !purchaseId}
                            className="ml-2 inline-flex h-8 min-w-[70px] shrink-0 items-center justify-center gap-1.5 rounded-md border border-green-200 bg-green-50 px-3 text-xs font-semibold text-green-700 transition hover:bg-green-100 disabled:cursor-wait disabled:opacity-60"
                            title={
                              sharingId === purchaseId
                                ? "Sharing..."
                                : "Share on WhatsApp"
                            }
                            aria-label={
                              sharingId === purchaseId
                                ? "Sharing..."
                                : "Share on WhatsApp"
                            }
                          >
                            {sharingId === purchaseId ? (
                              <Loader2 size={14} className="animate-spin" />
                            ) : (
                              <FaWhatsapp size={14} />
                            )}
                            <span>Share</span>
                          </button>
                        </td>

                        <VoucherPreviewModal
                          open={!!previewId}
                          onClose={() => setPreviewId(null)}
                          companyId={companyId}
                          voucherId={previewId}
                          fileName={`voucher-${previewId || ""}`}
                        />
                      </tr>
                    );
                  })
                ) : (
                  <tr>
                    <td
                      colSpan={8}
                      className="h-[150px] text-center text-sm text-slate-500"
                    >
                      No purchase data available.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-center gap-2 border-t border-slate-100 px-6 py-4">
          <button
            type="button"
            disabled={isLoading || safeCurrentPage <= 1}
            onClick={() => setCurrentPage((page) => Math.max(1, page - 1))}
            className="h-9 rounded-lg border border-slate-200 px-3 text-sm text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
          >
            Previous
          </button>
          {pageItems.map((page, index) =>
            page === "..." ? (
              <span
                key={`ellipsis-${index}`}
                className="px-1 text-sm text-slate-400"
              >
                ...
              </span>
            ) : (
              <button
                key={page}
                type="button"
                disabled={isLoading}
                onClick={() => setCurrentPage(page)}
                className={`h-9 min-w-9 rounded-lg border px-2 text-sm font-medium ${
                  safeCurrentPage === page
                    ? "border-emerald-600 bg-emerald-600 text-white"
                    : "border-slate-200 text-slate-700 hover:border-emerald-300 hover:bg-emerald-50"
                } disabled:opacity-50`}
              >
                {page}
              </button>
            ),
          )}
          <button
            type="button"
            disabled={isLoading || safeCurrentPage >= totalPages}
            onClick={() =>
              setCurrentPage((page) => Math.min(totalPages, page + 1))
            }
            className="h-9 rounded-lg border border-slate-200 px-3 text-sm text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
          >
            Next
          </button>
        </div>
      </section>
    </div>
  );
}

export default PurchasePage;
