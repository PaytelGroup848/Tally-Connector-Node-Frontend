import { useEffect, useRef } from "react";
import { AlertCircle, CheckCircle2, Loader2, UserPlus, X } from "lucide-react";
import { getGstStateCode } from "./utils";
import { SearchableDropdown } from "../../components/SearchableDropdown";
import { lockBodyScroll } from "../../utils/bodyScrollLock";

/* 16px text on mobile stops iOS from zooming into the input */
const inputClass =
  "h-11 w-full rounded-lg border border-slate-300 bg-white px-3 text-base text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100 sm:h-10 sm:text-sm";

/* Label + control. Use as="div" when the control is a dropdown (avoids label click-forwarding) */
function Field({
  label,
  required,
  as: Tag = "label",
  className = "",
  children,
}) {
  return (
    <Tag className={`flex flex-col gap-1.5 ${className}`}>
      <span className="text-xs font-semibold text-slate-700">
        {label}
        {required && <span className="text-red-500"> *</span>}
      </span>
      {children}
    </Tag>
  );
}

function SectionTitle({ children }) {
  return (
    <div className="mb-3 mt-1 flex items-center gap-3 sm:col-span-2">
      <h3 className="text-[11px] font-bold uppercase tracking-wider text-emerald-700">
        {children}
      </h3>
      <span className="h-px flex-1 bg-slate-200" />
    </div>
  );
}

export default function CreatePartyModal({
  partyForm,
  gstLookup,
  createError,
  createMessage,
  isCreating,
  onClose,
  onSubmit,
  updatePartyField,
}) {
  const bodyRef = useRef(null);

  useEffect(() => lockBodyScroll(), []);

  // Esc closes (blocked while creating)
  useEffect(() => {
    const onKeyDown = (event) => {
      if (event.key === "Escape" && !isCreating) onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onClose, isCreating]);

  // Bring the error / success banner into view
  useEffect(() => {
    if (createError || createMessage) {
      bodyRef.current?.scrollTo({ top: 0, behavior: "smooth" });
    }
  }, [createError, createMessage]);

  const gstBorder =
    gstLookup.status === "valid"
      ? "border-emerald-400 bg-emerald-50/50"
      : gstLookup.status === "invalid"
        ? "border-red-400 bg-red-50/50"
        : "border-slate-300 bg-white";

  return (
    <div
      className="fixed inset-x-0 bottom-0 top-16 z-[200] flex items-end justify-center bg-slate-900/50 sm:items-center sm:p-4"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !isCreating) onClose();
      }}
    >
      {/* Hide the vertical scrollbar but keep scrolling; small entrance animation */}
      <style>{`
        .party-modal-scroll { scrollbar-width: none; -ms-overflow-style: none; }
        .party-modal-scroll::-webkit-scrollbar { display: none; width: 0; height: 0; }
        .party-sheet { animation: partySheetIn 0.22s ease-out; }
        @keyframes partySheetIn {
          from { opacity: 0; transform: translateY(20px); }
          to { opacity: 1; transform: none; }
        }
        @media (prefers-reduced-motion: reduce) { .party-sheet { animation: none; } }
      `}</style>

      <form
        onSubmit={onSubmit}
        role="dialog"
        aria-modal="true"
        aria-label="Add new party"
        className="party-sheet flex max-h-full w-full flex-col overflow-hidden rounded-t-2xl bg-white shadow-2xl sm:max-w-2xl sm:rounded-xl"
      >
        {/* Mobile drag handle (visual only) */}
        <div className="flex justify-center pt-2 sm:hidden" aria-hidden="true">
          <span className="h-1 w-10 rounded-full bg-slate-300" />
        </div>

        {/* Header */}
        <div className="flex shrink-0 items-center justify-between gap-3 border-b border-slate-200 px-4 py-3 sm:px-6 sm:py-4">
          <div className="flex min-w-0 items-center gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-emerald-50 text-emerald-700">
              <UserPlus size={20} />
            </span>
            <div className="min-w-0">
              <h2 className="truncate text-base font-semibold text-slate-900 sm:text-lg">
                Add New Party
              </h2>
              <p className="truncate text-xs text-slate-500">
                Create a customer or supplier for the selected company.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={isCreating}
            className="shrink-0 rounded-lg p-2.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 disabled:opacity-50"
            aria-label="Close add party form"
          >
            <X size={20} />
          </button>
        </div>

        {/* Scrollable body */}
        <div
          ref={bodyRef}
          className="party-modal-scroll min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-4 sm:px-6 sm:py-5"
        >
          <div className="grid gap-x-4 gap-y-4 sm:grid-cols-2">
            {createError && (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2.5 text-sm text-red-700 sm:col-span-2"
              >
                <AlertCircle size={16} className="mt-0.5 shrink-0" />
                <span>{createError}</span>
              </div>
            )}
            {createMessage && (
              <div
                role="status"
                className="flex items-start gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2.5 text-sm text-emerald-700 sm:col-span-2"
              >
                <CheckCircle2 size={16} className="mt-0.5 shrink-0" />
                <span>{createMessage}</span>
              </div>
            )}

            {/* ---------- Party details ---------- */}
            <SectionTitle>Party details</SectionTitle>

            <Field label="Party Name" required className="sm:col-span-2">
              <input
                type="text"
                required
                value={partyForm.partyName}
                onChange={(event) =>
                  updatePartyField("partyName", event.target.value)
                }
                placeholder="Enter party name"
                autoComplete="organization"
                className={inputClass}
              />
            </Field>

            <Field label="Party Type" required as="div">
              <SearchableDropdown
                name="partyType"
                label="party types"
                options={[
                  "Customer (Sundry Debtors)",
                  "Supplier (Sundry Creditors)",
                ]}
                placeholder="Select Party Type"
                value={
                  partyForm.partyType === "CUSTOMER"
                    ? "Customer (Sundry Debtors)"
                    : partyForm.partyType === "SUPPLIER"
                      ? "Supplier (Sundry Creditors)"
                      : ""
                }
                onSelect={(selectedLabel) => {
                  const partyType =
                    selectedLabel === "Customer (Sundry Debtors)"
                      ? "CUSTOMER"
                      : "SUPPLIER";

                  updatePartyField("partyType", partyType);
                }}
                onClear={() => updatePartyField("partyType", "")}
              />
            </Field>

            <Field label="Phone Number">
              <input
                type="tel"
                inputMode="tel"
                value={partyForm.contactNumber}
                onChange={(event) =>
                  updatePartyField("contactNumber", event.target.value)
                }
                placeholder="9999999999"
                maxLength={15}
                autoComplete="tel"
                className={inputClass}
              />
            </Field>

            <Field label="Email">
              <input
                type="email"
                inputMode="email"
                value={partyForm.email}
                onChange={(event) =>
                  updatePartyField("email", event.target.value)
                }
                placeholder="example@gmail.com"
                autoComplete="email"
                className={inputClass}
              />
            </Field>

            <Field label="Opening Balance">
              <div className="relative">
                <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm font-semibold text-slate-400">
                  ₹
                </span>
                <input
                  type="number"
                  inputMode="decimal"
                  min="0"
                  step="0.01"
                  value={partyForm.openingBalance}
                  onChange={(event) =>
                    updatePartyField("openingBalance", event.target.value)
                  }
                  placeholder="0"
                  className={`${inputClass} pl-7`}
                />
              </div>
            </Field>

            {/* ---------- GST details ---------- */}
            <SectionTitle>GST details</SectionTitle>

            <Field label="GST Number" as="div">
              <div
                className={`relative flex h-11 items-center rounded-lg border transition focus-within:ring-2 focus-within:ring-emerald-100 sm:h-10 ${gstBorder}`}
              >
                <input
                  type="text"
                  value={partyForm.gstNumber}
                  onChange={(event) =>
                    updatePartyField(
                      "gstNumber",
                      event.target.value.toUpperCase().replace(/\s/g, ""),
                    )
                  }
                  maxLength={15}
                  placeholder="22AAAAA0000A1Z5"
                  autoComplete="off"
                  spellCheck={false}
                  className="h-full w-full rounded-lg bg-transparent px-3 pr-10 text-base font-medium tracking-wider text-slate-800 outline-none placeholder:font-normal placeholder:tracking-normal placeholder:text-slate-400 sm:text-sm"
                />
                <span className="absolute right-3 flex items-center">
                  {gstLookup.status === "checking" && (
                    <Loader2 className="h-4 w-4 animate-spin text-blue-500" />
                  )}
                  {gstLookup.status === "valid" && (
                    <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                  )}
                  {gstLookup.status === "invalid" && (
                    <AlertCircle className="h-4 w-4 text-red-500" />
                  )}
                </span>
              </div>

              {gstLookup.status === "checking" && (
                <span className="text-[11px] text-blue-600">
                  Verifying GSTIN…
                </span>
              )}
              {gstLookup.status === "valid" && (
                <span className="text-[11px] text-emerald-600">
                  ✓ {gstLookup.data?.trade_name || "Valid GSTIN"}
                </span>
              )}
              {gstLookup.status === "invalid" && gstLookup.error && (
                <span className="text-[11px] text-red-600">
                  {gstLookup.error}
                </span>
              )}
              {gstLookup.status === "idle" && (
                <span className="text-[11px] text-slate-400">
                  Format: 22AAAAA0000A1Z5 (15 characters)
                </span>
              )}
            </Field>

            <Field label="GST Registration Type" as="div">
              <SearchableDropdown
                name="gstRegistrationType"
                label="GST registration types"
                options={[
                  "Regular",
                  "Composition",
                  "Unregistered",
                  "Consumer",
                  "Overseas",
                  "SEZ",
                  "Deemed Exporter",
                  "Input Service Distributor",
                ]}
                placeholder="Select Registration Type"
                value={partyForm.gstRegistrationType || ""}
                onSelect={(value) =>
                  updatePartyField("gstRegistrationType", value)
                }
                onClear={() => updatePartyField("gstRegistrationType", "")}
              />
            </Field>

            {/* ---------- Address ---------- */}
            <SectionTitle>Address</SectionTitle>

            <div className="grid grid-cols-2 gap-x-4 gap-y-4 sm:col-span-2 sm:grid-cols-3">
              <Field label="State" className="col-span-2 sm:col-span-1">
                <input
                  type="text"
                  value={partyForm.state}
                  onChange={(event) => {
                    const state = event.target.value;
                    updatePartyField("state", state);
                    updatePartyField("stateCode", getGstStateCode(state));
                  }}
                  placeholder="e.g. Haryana"
                  autoComplete="address-level1"
                  className={inputClass}
                />
              </Field>

              <Field label="State Code">
                <input
                  type="text"
                  inputMode="numeric"
                  value={partyForm.stateCode}
                  onChange={(event) =>
                    updatePartyField(
                      "stateCode",
                      event.target.value.replace(/\D/g, "").slice(0, 2),
                    )
                  }
                  maxLength={2}
                  placeholder="06"
                  className={inputClass}
                />
              </Field>

              <Field label="Postal Code">
                <input
                  type="text"
                  inputMode="numeric"
                  value={partyForm.postalCode}
                  onChange={(event) =>
                    updatePartyField(
                      "postalCode",
                      event.target.value.replace(/\D/g, "").slice(0, 6),
                    )
                  }
                  maxLength={6}
                  placeholder="6 digits"
                  autoComplete="postal-code"
                  className={inputClass}
                />
              </Field>

              <Field
                label="Postal Address"
                className="col-span-2 sm:col-span-3"
              >
                <textarea
                  value={partyForm.postalAddress}
                  onChange={(event) =>
                    updatePartyField("postalAddress", event.target.value)
                  }
                  rows={3}
                  placeholder="Building, street, area, city…"
                  autoComplete="street-address"
                  className="min-h-[88px] w-full resize-none rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-base text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100 sm:text-sm"
                />
              </Field>
            </div>
          </div>
        </div>

        {/* Sticky footer (always visible, even on small screens) */}
        <div className="shrink-0 border-t border-slate-200 bg-white px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:px-6">
          <div className="grid grid-cols-2 gap-3 sm:flex sm:justify-end">
            <button
              type="button"
              onClick={onClose}
              disabled={isCreating}
              className="h-11 rounded-lg border border-slate-300 bg-white px-5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 disabled:opacity-50 sm:h-10"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isCreating}
              className="inline-flex h-11 items-center justify-center gap-2 rounded-lg bg-emerald-600 px-5 text-sm font-semibold text-white transition hover:bg-emerald-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60 sm:h-10"
            >
              {isCreating ? (
                <>
                  <Loader2 size={16} className="animate-spin" />
                  Creating...
                </>
              ) : (
                "Create Party"
              )}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
