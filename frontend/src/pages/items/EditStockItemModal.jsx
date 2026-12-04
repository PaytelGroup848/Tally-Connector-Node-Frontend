import { useEffect } from "react";
import { Package, X } from "lucide-react";
import { SearchableDropdown } from "../../components/SearchableDropdown";

/* 16px text on mobile stops iOS from zooming into inputs */
const inputClass =
  "h-11 w-full rounded-lg border border-slate-300 bg-white px-3 text-base text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100 sm:h-10 sm:text-sm";

const TYPE_OF_SUPPLY_OPTIONS = ["Capital Goods", "Goods", "Services"];

/* Use as="div" when the control is a dropdown (avoids label click-forwarding) */
function Field({ label, as: Tag = "label", className = "", children }) {
  return (
    <Tag className={`block ${className}`}>
      <span className="mb-1 block text-xs font-semibold text-slate-700">
        {label}
      </span>
      {children}
    </Tag>
  );
}

function SectionTitle({ children }) {
  return (
    <div className="flex items-center gap-3 sm:col-span-2">
      <h3 className="text-[11px] font-bold uppercase tracking-wider text-emerald-700">
        {children}
      </h3>
      <span className="h-px flex-1 bg-slate-200" />
    </div>
  );
}

export default function EditStockItemModal({
  editForm,
  setEditForm,
  onClose,
  onSubmit,
  hsnOptions,
  isHsnLoading,
  isHsnDropdownOpen,
  setIsHsnDropdownOpen,
  hsnLookupError,
  setHsnOptions,
  setHsnLookupError,
}) {
  const updateField = (field, value) => {
    setEditForm((current) => ({ ...current, [field]: value }));
  };

  const selectHsn = (code) => {
    updateField("hsnCode", code);
    setHsnOptions([]);
    setIsHsnDropdownOpen(false);
    setHsnLookupError("");
  };

  // Lock background scroll while the modal is open
  useEffect(() => {
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previous;
    };
  }, []);

  // Esc closes the modal
  useEffect(() => {
    const onKeyDown = (event) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onClose]);

  const showHsnDropdown =
    isHsnDropdownOpen && String(editForm.hsnCode || "").trim().length >= 3;

  return (
    <div className="fixed inset-0 z-9999 flex items-end justify-center bg-black/50 sm:items-center sm:p-4">
      {/* Hide vertical scrollbar (scrolling still works) + small entrance animation */}
      <style>{`
        .stock-modal-scroll { scrollbar-width: none; -ms-overflow-style: none; }
        .stock-modal-scroll::-webkit-scrollbar { display: none; width: 0; height: 0; }
        .stock-sheet { animation: stockSheetIn 0.22s ease-out; }
        @keyframes stockSheetIn {
          from { opacity: 0; transform: translateY(20px); }
          to { opacity: 1; transform: none; }
        }
        @media (prefers-reduced-motion: reduce) { .stock-sheet { animation: none; } }
      `}</style>

      <form
        role="dialog"
        aria-modal="true"
        aria-label="Edit stock item"
        onSubmit={(event) => {
          event.preventDefault();
          onSubmit(event);
        }}
        className="stock-sheet flex max-h-[92vh] w-full flex-col overflow-hidden rounded-t-2xl bg-white shadow-2xl sm:max-h-[90vh] sm:max-w-2xl sm:rounded-xl"
      >
        {/* Mobile drag handle (visual only) */}
        <div className="flex justify-center pt-2 sm:hidden" aria-hidden="true">
          <span className="h-1 w-10 rounded-full bg-slate-300" />
        </div>

        {/* Header */}
        <div className="flex shrink-0 items-center justify-between gap-3 border-b border-slate-200 px-4 py-3 sm:px-6 sm:py-4">
          <div className="flex min-w-0 items-center gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-emerald-50 text-emerald-700">
              <Package size={20} />
            </span>
            <div className="min-w-0">
              <h2 className="truncate text-base font-semibold text-slate-900 sm:text-lg">
                Edit Stock Item
              </h2>
              <p className="truncate text-xs text-slate-500">
                Update stock item details
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="shrink-0 rounded-lg p-2.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
            aria-label="Close edit item"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Scrollable body */}
        <div className="stock-modal-scroll min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-4 sm:px-6 sm:py-5">
          <div className="grid grid-cols-1 gap-x-4 gap-y-4 sm:grid-cols-2">
            {/* ---------- Item details ---------- */}
            <SectionTitle>Item details</SectionTitle>

            <Field label="Item Name" className="sm:col-span-2">
              <input
                type="text"
                value={editForm.itemName}
                onChange={(event) =>
                  updateField("itemName", event.target.value)
                }
                placeholder="Enter item name"
                className={inputClass}
              />
            </Field>

            <Field label="Unit">
              <input
                type="text"
                value={editForm.unit}
                onChange={(event) => updateField("unit", event.target.value)}
                placeholder="e.g. Nos, Kg"
                className={inputClass}
              />
            </Field>

            {/* HSN with search dropdown */}
            <div className="relative">
              <label
                htmlFor="edit-hsn-code"
                className="mb-1 block text-xs font-semibold text-slate-700"
              >
                HSN Code
              </label>
              <input
                id="edit-hsn-code"
                type="text"
                inputMode="numeric"
                autoComplete="off"
                value={editForm.hsnCode}
                onChange={(event) => {
                  updateField("hsnCode", event.target.value);
                  setIsHsnDropdownOpen(true);
                  setHsnLookupError("");
                }}
                onFocus={() => {
                  if (String(editForm.hsnCode || "").trim().length >= 3) {
                    setIsHsnDropdownOpen(true);
                  }
                }}
                placeholder="Enter HSN code"
                className={inputClass}
              />

              {showHsnDropdown && (
                <div className="absolute left-0 right-0 top-full z-50 mt-1 max-h-56 overflow-y-auto rounded-lg border border-slate-200 bg-white shadow-xl">
                  {isHsnLoading ? (
                    <p className="px-3 py-4 text-center text-xs text-slate-500">
                      Searching HSN codes...
                    </p>
                  ) : hsnLookupError ? (
                    <p className="px-3 py-4 text-center text-xs text-red-600">
                      {hsnLookupError}
                    </p>
                  ) : hsnOptions.length > 0 ? (
                    <ul className="divide-y divide-slate-100">
                      {hsnOptions.map((option, index) => (
                        <li key={`${option.code}-${index}`}>
                          <button
                            type="button"
                            onMouseDown={(event) => event.preventDefault()}
                            onClick={() => selectHsn(option.code)}
                            className="block w-full px-3 py-2.5 text-left transition hover:bg-emerald-50 focus:bg-emerald-50 focus:outline-none"
                          >
                            <span className="block text-sm font-semibold text-slate-800">
                              {option.code}
                            </span>
                            <span className="mt-0.5 block text-xs leading-snug text-slate-500">
                              {option.name || "No description available"}
                            </span>
                          </button>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="px-3 py-4 text-center text-xs text-slate-500">
                      No matching HSN codes found.
                    </p>
                  )}
                </div>
              )}
            </div>

            {/* ---------- Tax details (same as AddNewPage) ---------- */}
            <SectionTitle>Tax details</SectionTitle>

            <Field label="GST Rate">
              <div className="relative">
                <input
                  type="text"
                  inputMode="decimal"
                  value={editForm.gstRate ?? ""}
                  onChange={(event) =>
                    updateField(
                      "gstRate",
                      event.target.value.replace(/[^0-9.]/g, ""),
                    )
                  }
                  placeholder="e.g. 18"
                  className={`${inputClass} pr-9`}
                />
                <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-sm font-semibold text-slate-400">
                  %
                </span>
              </div>
            </Field>

            <Field label="Type Of Supply" as="div">
              <SearchableDropdown
                name="typeOfSupply"
                label="types of supply"
                options={TYPE_OF_SUPPLY_OPTIONS}
                placeholder="Select Type Of Supply"
                value={editForm.typeOfSupply || ""}
                onSelect={(value) => updateField("typeOfSupply", value)}
                onClear={() => updateField("typeOfSupply", "")}
              />
            </Field>

            {/* ---------- Quantity & pricing ---------- */}
            <SectionTitle>Quantity &amp; pricing</SectionTitle>

            <Field label="Quantity">
              <input
                type="number"
                inputMode="decimal"
                value={editForm.quantity}
                onChange={(event) => {
                  const quantity = event.target.value;
                  setEditForm((current) => ({
                    ...current,
                    quantity,
                    value: Number(quantity || 0) * Number(current.rate || 0),
                  }));
                }}
                placeholder="0"
                className={inputClass}
              />
            </Field>

            <Field label="Rate">
              <input
                type="number"
                inputMode="decimal"
                value={editForm.rate}
                onChange={(event) => {
                  const rate = event.target.value;
                  setEditForm((current) => ({
                    ...current,
                    rate,
                    value: Number(current.quantity || 0) * Number(rate || 0),
                  }));
                }}
                placeholder="0.00"
                className={inputClass}
              />
            </Field>

            <Field label="Value (Quantity × Rate)" className="sm:col-span-2">
              <input
                type="number"
                value={editForm.value}
                readOnly
                tabIndex={-1}
                className={`${inputClass} cursor-not-allowed bg-slate-50 font-semibold text-slate-700`}
              />
            </Field>

            {/* ---------- Storage ---------- */}
            <SectionTitle>Storage</SectionTitle>

            <Field label="Godown">
              <input
                type="text"
                value={editForm.godown}
                onChange={(event) => updateField("godown", event.target.value)}
                placeholder="Enter godown name"
                className={inputClass}
              />
            </Field>

            <Field label="Batch">
              <input
                type="text"
                value={editForm.batch}
                onChange={(event) => updateField("batch", event.target.value)}
                placeholder="Enter batch number"
                className={inputClass}
              />
            </Field>
          </div>
        </div>

        {/* Sticky footer */}
        <div className="shrink-0 border-t border-slate-200 bg-white px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:px-6 sm:py-4">
          <div className="grid grid-cols-2 gap-3 sm:flex sm:justify-end">
            <button
              type="button"
              onClick={onClose}
              className="h-11 rounded-lg border border-slate-300 bg-white px-5 text-sm font-medium text-slate-700 transition hover:bg-slate-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 sm:h-10"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={onSubmit}
              className="h-11 rounded-lg bg-emerald-600 px-5 text-sm font-semibold text-white transition hover:bg-emerald-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2 sm:h-10"
            >
              Update Item
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
