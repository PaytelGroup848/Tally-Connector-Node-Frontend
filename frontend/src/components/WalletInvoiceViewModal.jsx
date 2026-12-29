import React from "react";
import { X, Download, FileText } from "lucide-react";

const fmtINR = (n) =>
  new Intl.NumberFormat("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(Number(n) || 0);

const fmtDate = (d) => {
  if (!d) return "—";
  const date = new Date(d);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

const fmtCoins = (n) => Number(n || 0).toLocaleString("en-IN");

function WalletInvoiceViewModal({ invoice, onClose, onDownload, isDownloading }) {
  if (!invoice) return null;

  const supplier = invoice.supplierSnapshot || {};
  const customer = invoice.customerSnapshot || {};
  const lines = Array.isArray(invoice.lines) ? invoice.lines : [];
  const gstRate = Number(invoice.gstRate) || 18;
  const isInterState =
    invoice.isInterState ?? invoice.taxType === "IGST";

  return (
    <div
      className="fixed inset-0 z-5000 flex items-center justify-center bg-black/60 backdrop-blur-sm p-2 sm:p-6"
      onClick={onClose}
    >
      <div
        className="mt-20 relative bg-white w-full max-w-4xl max-h-[95vh] rounded-xl shadow-2xl overflow-hidden flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-3 border-b border-slate-200 bg-slate-50">
          <div className="flex items-center gap-2">
            <FileText className="w-5 h-5 text-emerald-600" />
            <h2 className="text-base sm:text-lg font-semibold text-slate-800">
              Wallet Top-up Invoice — {invoice.invoiceNumber}
            </h2>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => onDownload(invoice)}
              disabled={isDownloading}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-sm font-medium text-white bg-emerald-600 hover:bg-emerald-700 rounded-md disabled:opacity-60 disabled:cursor-wait transition"
            >
              <Download className="w-4 h-4" />
              {isDownloading ? "Downloading..." : "Download"}
            </button>
            <button
              onClick={onClose}
              className="p-1.5 rounded-md hover:bg-slate-200 transition"
              aria-label="Close"
            >
              <X className="w-5 h-5 text-slate-600" />
            </button>
          </div>
        </div>

        {/* Body — scrollable */}
        <div className="overflow-y-auto p-4 sm:p-6 bg-slate-50">
          <div className="bg-white border border-slate-300 rounded-lg overflow-hidden text-[11px] sm:text-[12px] leading-relaxed">
            <div className="text-center py-3 border-b border-slate-300">
              <div className="text-base sm:text-lg font-bold tracking-wide text-slate-800 uppercase">
                Tax Invoice
              </div>
            </div>

            {/* Supplier / meta grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2">
              <div className="p-3 border-b sm:border-b-0 sm:border-r border-slate-300 text-slate-700">
                <div className="font-bold text-slate-900 text-[13px] mb-1">
                  {supplier.supplierName || "Supplier"}
                </div>
                {supplier.supplierAddressLine1 && (
                  <div>{supplier.supplierAddressLine1}</div>
                )}
                {supplier.supplierAddressLine2 && (
                  <div>{supplier.supplierAddressLine2}</div>
                )}
                {supplier.supplierCityPincode && (
                  <div>{supplier.supplierCityPincode}</div>
                )}
                {supplier.supplierGstin && (
                  <div>
                    GSTIN: <strong>{supplier.supplierGstin}</strong>
                  </div>
                )}
                {supplier.supplierStateName && (
                  <div>
                    State: {supplier.supplierStateName}
                    {supplier.supplierStateCode
                      ? ` | Code: ${supplier.supplierStateCode}`
                      : ""}
                  </div>
                )}
                {supplier.supplierCin && <div>CIN: {supplier.supplierCin}</div>}
                {supplier.supplierEmail && <div>Email: {supplier.supplierEmail}</div>}
              </div>
              <div className="p-3 text-slate-700">
                <Row label="Invoice No." value={invoice.invoiceNumber} />
                <Row label="Invoice Date" value={fmtDate(invoice.invoiceDate)} />
                <Row
                  label="Billing Period"
                  value={invoice.billingPeriodLabel || invoice.billingPeriod}
                />
                <Row
                  label="Place of Supply"
                  value={
                    customer.placeOfSupply ||
                    customer.customerStateName ||
                    "—"
                  }
                />
              </div>
            </div>

            {/* Bill To */}
            <div className="border-t border-slate-300 p-3 text-slate-700">
              <div className="text-[10px] uppercase font-bold text-slate-500 tracking-wide mb-1">
                Bill To
              </div>
              <div className="font-bold text-slate-900 text-[13px]">
                {customer.customerName || "Customer"}
              </div>
              {customer.customerAddress && (
                <div>Address: {customer.customerAddress}</div>
              )}
              {customer.customerGstin && (
                <div>
                  GSTIN: <strong>{customer.customerGstin}</strong>
                </div>
              )}
              {customer.customerStateName && (
                <div>
                  State: {customer.customerStateName}
                  {customer.customerStateCode
                    ? ` | Code: ${customer.customerStateCode}`
                    : ""}
                </div>
              )}
            </div>

            {/* Line items */}
            <div className="border-t border-slate-300">
              <table className="w-full text-[11px] sm:text-[12px]">
                <thead>
                  <tr className="bg-slate-100 text-slate-600">
                    <th className="border-r border-slate-300 px-2 py-2 text-center w-10">
                      Sl
                    </th>
                    <th className="border-r border-slate-300 px-2 py-2 text-left">
                      Date
                    </th>
                    <th className="border-r border-slate-300 px-2 py-2 text-left">
                      Description
                    </th>
                    <th className="border-r border-slate-300 px-2 py-2 text-right w-20">
                      Gross
                    </th>
                    <th className="border-r border-slate-300 px-2 py-2 text-right w-20">
                      Taxable
                    </th>
                    <th className="border-r border-slate-300 px-2 py-2 text-center w-14">
                      GST
                    </th>
                    <th className="border-r border-slate-300 px-2 py-2 text-right w-20">
                      GST Amt
                    </th>
                    <th className="px-2 py-2 text-right w-16">Coins</th>
                  </tr>
                </thead>
                <tbody className="text-slate-700">
                  {lines.map((line, idx) => (
                    <tr key={line.topupRequestId || idx} className="border-t border-slate-300">
                      <td className="border-r border-slate-300 px-2 py-2 text-center">
                        {idx + 1}
                      </td>
                      <td className="border-r border-slate-300 px-2 py-2">
                        {fmtDate(line.date)}
                      </td>
                      <td className="border-r border-slate-300 px-2 py-2">
                        <div className="font-medium">
                          Wallet Top-up{line.utrNumber ? "" : ""}
                        </div>
                        {line.utrNumber && (
                          <div className="text-[10px] text-slate-500">
                            UTR: {line.utrNumber}
                          </div>
                        )}
                      </td>
                      <td className="border-r border-slate-300 px-2 py-2 text-right">
                        {fmtINR(line.grossAmount)}
                      </td>
                      <td className="border-r border-slate-300 px-2 py-2 text-right">
                        {fmtINR(line.taxableAmount)}
                      </td>
                      <td className="border-r border-slate-300 px-2 py-2 text-center">
                        {gstRate}%
                      </td>
                      <td className="border-r border-slate-300 px-2 py-2 text-right">
                        {fmtINR(
                          (Number(line.cgstAmount) || 0) +
                            (Number(line.sgstAmount) || 0) +
                            (Number(line.igstAmount) || 0),
                        )}
                      </td>
                      <td className="px-2 py-2 text-right font-semibold">
                        {fmtCoins(line.coinsCredited)}
                      </td>
                    </tr>
                  ))}

                  {/* Totals */}
                  <tr className="border-t-2 border-slate-400 bg-slate-100 font-bold">
                    <td className="border-r border-slate-300 px-2 py-2"></td>
                    <td className="border-r border-slate-300 px-2 py-2">Total</td>
                    <td className="border-r border-slate-300 px-2 py-2"></td>
                    <td className="border-r border-slate-300 px-2 py-2 text-right">
                      {fmtINR(invoice.grossAmount)}
                    </td>
                    <td className="border-r border-slate-300 px-2 py-2 text-right">
                      {fmtINR(invoice.taxableAmount)}
                    </td>
                    <td className="border-r border-slate-300 px-2 py-2"></td>
                    <td className="border-r border-slate-300 px-2 py-2 text-right">
                      {fmtINR(invoice.totalGstAmount)}
                    </td>
                    <td className="px-2 py-2 text-right">
                      {fmtCoins(invoice.totalCoinsCredited)}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>

            {/* Tax breakup */}
            <div className="border-t border-slate-300">
              <table className="w-full text-[11px] sm:text-[12px]">
                <thead>
                  <tr className="bg-slate-100 text-slate-600">
                    <th className="border-r border-slate-300 px-2 py-2 text-center">
                      HSN/SAC
                    </th>
                    <th className="border-r border-slate-300 px-2 py-2 text-center">
                      Taxable Value (₹)
                    </th>
                    {isInterState ? (
                      <>
                        <th className="border-r border-slate-300 px-2 py-2 text-center">
                          IGST Rate
                        </th>
                        <th className="border-r border-slate-300 px-2 py-2 text-center">
                          IGST Amount (₹)
                        </th>
                      </>
                    ) : (
                      <>
                        <th className="border-r border-slate-300 px-2 py-2 text-center">
                          CGST
                        </th>
                        <th className="border-r border-slate-300 px-2 py-2 text-center">
                          SGST
                        </th>
                      </>
                    )}
                    <th className="px-2 py-2 text-center">Total (₹)</th>
                  </tr>
                </thead>
                <tbody className="text-slate-700">
                  <tr className="border-t border-slate-300">
                    <td className="border-r border-slate-300 px-2 py-2 text-center">
                      {supplier.sacCode || "998315"}
                    </td>
                    <td className="border-r border-slate-300 px-2 py-2 text-center">
                      {fmtINR(invoice.taxableAmount)}
                    </td>
                    {isInterState ? (
                      <>
                        <td className="border-r border-slate-300 px-2 py-2 text-center">
                          {gstRate}%
                        </td>
                        <td className="border-r border-slate-300 px-2 py-2 text-center">
                          {fmtINR(invoice.igstAmount)}
                        </td>
                      </>
                    ) : (
                      <>
                        <td className="border-r border-slate-300 px-2 py-2 text-center">
                          {fmtINR(invoice.cgstAmount)}
                        </td>
                        <td className="border-r border-slate-300 px-2 py-2 text-center">
                          {fmtINR(invoice.sgstAmount)}
                        </td>
                      </>
                    )}
                    <td className="px-2 py-2 text-center font-bold">
                      {fmtINR(invoice.totalInvoiceAmount)}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>

            {/* Amount summary */}
            <div className="border-t border-slate-300">
              <SummaryRow
                label="Taxable Amount (Before GST)"
                value={`₹ ${fmtINR(invoice.taxableAmount)}`}
              />
              {isInterState ? (
                <SummaryRow
                  label={`IGST @ ${gstRate}%`}
                  value={`₹ ${fmtINR(invoice.igstAmount)}`}
                />
              ) : (
                <>
                  <SummaryRow
                    label={`CGST @ ${gstRate / 2}%`}
                    value={`₹ ${fmtINR(invoice.cgstAmount)}`}
                  />
                  <SummaryRow
                    label={`SGST @ ${gstRate / 2}%`}
                    value={`₹ ${fmtINR(invoice.sgstAmount)}`}
                  />
                </>
              )}
              <SummaryRow
                label="Coins Credited"
                value={fmtCoins(invoice.totalCoinsCredited)}
              />
              {Number(invoice.roundingAdjustment) ? (
                <SummaryRow
                  label="Rounding Adjustment"
                  value={`₹ ${fmtINR(invoice.roundingAdjustment)}`}
                />
              ) : null}
              <SummaryRow
                label="Total Amount"
                value={`₹ ${fmtINR(invoice.totalInvoiceAmount)}`}
                highlight
              />
            </div>

            {/* Bank details */}
            {supplier.bankAccountNumber && (
              <div className="border-t border-slate-300 p-3">
                <div className="text-[10px] uppercase font-bold text-slate-500 tracking-wide mb-2">
                  Company's Bank Details
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-1 text-slate-700">
                  <BankRow k="Account Holder" v={supplier.bankAccountHolder} />
                  <BankRow k="Account No." v={supplier.bankAccountNumber} />
                  <BankRow k="Bank Name" v={supplier.bankName} />
                  <BankRow k="Branch" v={supplier.bankBranch} />
                  <BankRow k="IFSC Code" v={supplier.bankIFSC} />
                </div>
              </div>
            )}

            <div className="border-t border-slate-300 bg-slate-50 px-3 py-2 text-center text-[10px] text-slate-500">
              <strong>
                SUBJECT TO {supplier.jurisdiction || "DELHI"} JURISDICTION
              </strong>{" "}
              | This is a System Generated Invoice
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

const Row = ({ label, value }) => (
  <div className="mb-1">
    <div className="text-[10px] uppercase font-bold text-slate-500 tracking-wide">
      {label}
    </div>
    <div className="font-bold text-slate-900">{value}</div>
  </div>
);

const SummaryRow = ({ label, value, highlight }) => (
  <div
    className={`flex items-center justify-between px-3 py-2 border-b border-slate-200 last:border-b-0 ${
      highlight ? "bg-slate-200 font-bold text-slate-900" : "text-slate-700"
    }`}
  >
    <span>{label}</span>
    <span>{value}</span>
  </div>
);

const BankRow = ({ k, v }) => (
  <div className="flex gap-2">
    <span className="text-slate-500 text-[10px] min-w-[100px]">{k}</span>
    <span className="font-semibold">: {v || "—"}</span>
  </div>
);

export default WalletInvoiceViewModal;
