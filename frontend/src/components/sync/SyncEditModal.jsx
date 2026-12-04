import { useEffect, useMemo, useState } from "react";
import { Loader2, X } from "lucide-react";
import StatusToast from "../receipt/StatusToast";
import { useResendEntity } from "../../hooks/useSyncEngine";
import SyncStatusBadge from "./SyncStatusBadge";

const PARTY_FIELDS = [
  { key: "partyName", label: "Party Name" },
  { key: "gstNumber", label: "GSTIN" },
  { key: "contactNumber", label: "Phone" },
  { key: "email", label: "Email" },
  { key: "postalAddress", label: "Address", type: "textarea" },
  { key: "openingBalance", label: "Opening Balance", type: "number" },
];

const FIELD_CONFIG = {
  CUSTOMER: { label: "Party", fields: PARTY_FIELDS },
  SUPPLIER: { label: "Party", fields: PARTY_FIELDS },
  ITEM: {
    label: "Item",
    fields: [
      { key: "itemName", label: "Item Name" },
      { key: "unit", label: "Unit" },
      { key: "hsnCode", label: "HSN Code" },
      { key: "rate", label: "Rate", type: "number" },
      { key: "quantity", label: "Quantity", type: "number" },
      { key: "gstRate", label: "GST Rate" },
      { key: "typeOfSupply", label: "Type Of Supply" },
      { key: "godown", label: "Godown" },
      { key: "batch", label: "Batch" },
    ],
  },
  VOUCHER: {
    label: "Voucher",
    fields: [
      { key: "voucherType", label: "Voucher Type" },
      { key: "voucherNumber", label: "Voucher Number" },
      { key: "date", label: "Date", type: "date" },
      { key: "partyLedger", label: "Party Ledger" },
      { key: "ledgerType", label: "Ledger Type" },
      { key: "gstin", label: "GSTIN" },
      { key: "gstType", label: "GST Type" },
      { key: "referenceNumber", label: "Reference Number" },
      { key: "referenceDate", label: "Reference Date", type: "date" },
      { key: "orderType", label: "Order Type" },
      { key: "orderNumber", label: "Order Number" },
      { key: "orderDate", label: "Order Date", type: "date" },
      { key: "reasonForReturn", label: "Reason For Return" },
      { key: "subTotal", label: "Sub Total", type: "number" },
      { key: "taxes", label: "Taxes", type: "number" },
      { key: "otherLedgerAmount", label: "Other Ledger Amount", type: "number" },
      { key: "grandTotal", label: "Grand Total", type: "number" },
      { key: "narration", label: "Narration", type: "textarea" },
    ],
  },
};

// Entity doc fields -> payload field names (fallback jab command payload na ho)
const FALLBACK_KEYS = {
  CUSTOMER: {
    partyName: "name",
    gstNumber: "gstin",
    contactNumber: "phone",
    email: "email",
    postalAddress: "address",
    openingBalance: "openingBalance",
  },
  SUPPLIER: {
    partyName: "name",
    gstNumber: "gstin",
    contactNumber: "phone",
    email: "email",
    postalAddress: "address",
    openingBalance: "openingBalance",
  },
  ITEM: {
    itemName: "name",
    unit: "unit",
    hsnCode: "hsn",
    rate: "rate",
  },
  VOUCHER: {
    voucherType: "voucherType",
    voucherNumber: "voucherNumber",
    date: "date",
    partyLedger: "partyLedger",
    grandTotal: "amount",
    narration: "narration",
  },
};

const toDateInputValue = (value) => {
  if (!value) return "";
  const text = String(value);
  return text.length >= 10 ? text.slice(0, 10) : text;
};

function buildInitialValues(entry) {
  const entityType = entry?.entityType;
  const config = FIELD_CONFIG[entityType];
  if (!config) return {};

  const payload = entry?.payload || {};
  const fallback = FALLBACK_KEYS[entityType] || {};
  const values = {};

  for (const field of config.fields) {
    const fallbackKey = fallback[field.key];
    const raw =
      payload[field.key] ??
      (fallbackKey ? entry?.[fallbackKey] : undefined) ??
      "";

    values[field.key] =
      field.type === "date" ? toDateInputValue(raw) : raw;
  }

  return values;
}

export default function SyncEditModal({
  open,
  entry,
  companyId,
  onClose,
  onSuccess,
}) {
  const entityType = entry?.entityType || "";
  const config = FIELD_CONFIG[entityType];

  const isResendable =
    String(entry?.syncStatus || "").toUpperCase() !== "SYNCED";

  const [values, setValues] = useState({});
  const [toast, setToast] = useState({ visible: false, message: "", error: false });

  const resendMutation = useResendEntity(companyId);

  useEffect(() => {
    if (open && entry) {
      setValues(buildInitialValues(entry));
    }
  }, [open, entry]);

  const title = useMemo(
    () => `${config?.label || "Entity"} — Edit & Resend`,
    [config],
  );

  if (!open || !entry || !config) return null;

  const handleChange = (key, value) => {
    setValues((current) => ({ ...current, [key]: value }));
  };

  const handleResend = async () => {
    const payload = { ...(entry.payload || {}) };

    for (const field of config.fields) {
      const value = values[field.key];
      payload[field.key] =
        field.type === "number" ? Number(value) || 0 : value;
    }

    try {
      await resendMutation.mutateAsync({
        entityType: entry.entityType,
        entityId: entry.entityId,
        payload,
      });

      setToast({
        visible: true,
        message: "Entity re-queued for sync successfully.",
        error: false,
      });

      if (typeof onSuccess === "function") onSuccess();
    } catch (error) {
      setToast({
        visible: true,
        message: error?.message || "Failed to resend the entity.",
        error: true,
      });
    }
  };

  return (
    <>
      <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-slate-900/50 px-4 py-6">
        <div className="w-full max-w-2xl overflow-hidden rounded-xl border border-slate-200 bg-white shadow-2xl">
          {/* HEADER */}
          <div className="flex items-start justify-between gap-4 border-b border-slate-200 px-5 py-4">
            <div>
              <h2 className="text-base font-semibold text-slate-800">
                {title}
              </h2>
              <div className="mt-1 flex items-center gap-2">
                <span className="text-xs text-slate-500">
                  {entry.name || entry.entityId}
                </span>
                <SyncStatusBadge status={entry.syncStatus} size="sm" />
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="flex h-8 w-8 items-center justify-center rounded-full text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
              aria-label="Close"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {/* ERROR MESSAGE */}
          {entry.errorMessage && (
            <div className="mx-5 mt-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
              <span className="font-semibold">Tally error: </span>
              {entry.errorMessage}
            </div>
          )}

          {/* BODY */}
          <div className="max-h-[60vh] overflow-y-auto px-5 py-4">
            {!isResendable && (
              <div className="mb-4 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-700">
                This entity is already synced with Tally. Fields are read-only.
              </div>
            )}

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              {config.fields.map((field) => (
                <label
                  key={field.key}
                  className={
                    field.type === "textarea" ? "sm:col-span-2" : undefined
                  }
                >
                  <span className="mb-1 block text-xs font-medium text-slate-600">
                    {field.label}
                  </span>

                  {field.type === "textarea" ? (
                    <textarea
                      rows={3}
                      value={values[field.key] ?? ""}
                      disabled={!isResendable}
                      onChange={(event) =>
                        handleChange(field.key, event.target.value)
                      }
                      className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-700 outline-none focus:border-emerald-400 focus:ring-1 focus:ring-emerald-200 disabled:bg-slate-50 disabled:text-slate-500"
                    />
                  ) : (
                    <input
                      type={field.type || "text"}
                      value={values[field.key] ?? ""}
                      disabled={!isResendable}
                      onChange={(event) =>
                        handleChange(field.key, event.target.value)
                      }
                      className="h-10 w-full rounded-lg border border-slate-200 px-3 text-sm text-slate-700 outline-none focus:border-emerald-400 focus:ring-1 focus:ring-emerald-200 disabled:bg-slate-50 disabled:text-slate-500"
                    />
                  )}
                </label>
              ))}
            </div>
          </div>

          {/* FOOTER */}
          <div className="flex items-center justify-end gap-3 border-t border-slate-200 px-5 py-4">
            <button
              type="button"
              onClick={onClose}
              className="h-10 rounded-lg border border-slate-200 px-4 text-sm font-medium text-slate-600 transition hover:bg-slate-50"
            >
              Close
            </button>

            {isResendable && (
              <button
                type="button"
                onClick={handleResend}
                disabled={resendMutation.isPending}
                className="inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-emerald-600 px-5 text-sm font-semibold text-white transition hover:bg-emerald-700 disabled:cursor-wait disabled:opacity-60"
              >
                {resendMutation.isPending && (
                  <Loader2 className="h-4 w-4 animate-spin" />
                )}
                {resendMutation.isPending ? "Resending..." : "Resend"}
              </button>
            )}
          </div>
        </div>
      </div>

      <StatusToast
        visible={toast.visible}
        message={toast.message}
        isError={toast.error}
        onClose={() => setToast((current) => ({ ...current, visible: false }))}
      />
    </>
  );
}
