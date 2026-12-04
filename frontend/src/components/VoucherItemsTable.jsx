import { useState } from "react";

import { SearchableDropdown } from "./SearchableDropdown";
import { getItemRowTaxMode } from "../utils/voucherHelpers";

const TAX_MODE_OPTIONS = [
  {
    value: "included",
    label: "GST Included",
    description:
      "Rate already includes GST; it is converted to the GST-exclusive rate.",
  },
  {
    value: "excluded",
    label: "GST Excluded",
    description: "GST is added on top of the entered rate.",
  },
  {
    value: "none",
    label: "GST Not Applicable",
    description: "No GST is applied to this item.",
  },
];

const TAX_MODE_LABELS = {
  included: "Incl.",
  excluded: "Excl.",
  none: "No GST",
};

export function VoucherItemsTable(props) {
  const {
    addItemRow,
    calculateRowAmount,
    deleteItemRow,
    getNativeDropdownPaginationProps,
    getPaginationProps,
    godownOptions,
    handleItemSelect,
    isCreditNote,
    isDebitNote,
    isOptionsLoading,
    isSalesInvoice,
    isSalesOrder,
    itemOptions,
    itemRows,
    loadMoreOnNativeDropdownSelection,
    stockError,
    searchOptions,
    title,
    updateItemRow,
    updateItemRowValues,
  } = props;

  const [taxModeRowId, setTaxModeRowId] = useState(null);

  const taxModeRow =
    taxModeRowId === null
      ? null
      : itemRows.find((row) => row.id === taxModeRowId) || null;
  const activeTaxMode = taxModeRow ? getItemRowTaxMode(taxModeRow) : null;

  const applyTaxMode = (mode) => {
    if (taxModeRowId === null) return;

    const row = itemRows.find((item) => item.id === taxModeRowId);
    const changes = { taxMode: mode, taxInclusive: mode === "included" };

    // Marking GST as included converts the entered (inclusive) rate into its
    // GST-exclusive value, so the Rate column shows the base rate.
    if (row && mode === "included" && getItemRowTaxMode(row) !== "included") {
      const gstRate = Math.max(0, Number(row.gstRate ?? 18) || 0);
      const rate = Number(row.rate) || 0;

      if (rate > 0 && gstRate > 0) {
        changes.rate = (rate / (1 + gstRate / 100)).toFixed(2);
      }
    }

    updateItemRowValues(taxModeRowId, changes);
    setTaxModeRowId(null);
  };

  return (
    <>
      <div className="relative z-10 mt-5 overflow-visible rounded-lg border border-slate-200 bg-white">
        <div className="overflow-x-auto lg:overflow-visible">
          <div className="min-w-[1280px] lg:min-w-0">
            {/* Table Header */}
            <div className="grid grid-cols-[1.45fr_.55fr_.7fr_.7fr_.65fr_.9fr_1fr_1.4fr_.9fr_.6fr_.5fr] border-b border-slate-200 bg-slate-100 text-[11px] font-semibold uppercase tracking-wide text-slate-600">
              <div className="border-r border-slate-200 px-2.5 py-3">Items</div>

              <div className="border-r border-slate-200 px-2 py-3 text-center">
                Qty
              </div>

              <div className="border-r border-slate-200 px-2 py-3 text-center">
                Rate
              </div>

              <div className="border-r border-slate-200 px-2 py-3 text-center">
                Units
              </div>

              <div className="border-r border-slate-200 px-2 py-3 text-center">
                Disc %
              </div>

              <div className="border-r border-slate-200 px-2 py-3 text-center">
                HSN Code
              </div>

              <div className="border-r border-slate-200 px-2 py-3 text-center">
                Godown
              </div>

              <div className="border-r border-slate-200 px-2 py-3 text-center">
                Description (optional)
              </div>

              <div className="border-r border-slate-200 px-2 py-3 text-center">
                Amount
              </div>

              <div className="border-r border-slate-200 px-2 py-3 text-center">
                Tax Incl.
              </div>

              <button
                type="button"
                title="Add new item row"
                aria-label="Add new item row"
                onClick={addItemRow}
                className="flex min-h-full items-center justify-center bg-[#1a1f24] px-2 py-3 text-base font-bold text-white transition hover:bg-slate-700 focus:outline-none focus:ring-2 focus:ring-green-300"
              >
                +
              </button>
            </div>

            {/* Dynamic Rows */}
            {itemRows.map((row, index) => {
              const amount = calculateRowAmount(row);

              console.log("this is my item", row);

              return (
                <div key={row.id}>
                  <div
                    className={`grid grid-cols-[1.45fr_.55fr_.7fr_.7fr_.65fr_.9fr_1fr_1.4fr_.9fr_.6fr_.5fr] items-stretch border-b border-slate-200 bg-white last:border-b-0 ${
                      index % 2 === 1 ? "bg-slate-[25]" : "bg-white"
                    }`}
                  >
                    {/* Item */}
                    <div className="flex min-w-0 items-center border-r border-slate-200 p-1.5">
                      <SearchableDropdown
                        name={`item-${row.id}`}
                        label="items"
                        options={itemOptions}
                        {...getPaginationProps("stock")}
                        onInputChange={(query) => searchOptions("stock", query)}
                        placeholder={stockError || "Search Item"}
                        loading={isOptionsLoading}
                        value={row.item}
                        onSelect={(itemName) =>
                          handleItemSelect(row.id, itemName)
                        }
                        onClear={() =>
                          updateItemRowValues(row.id, {
                            item: "",
                            quantity: "0",
                            rate: "",
                            units: "",
                            hsnCode: "",
                          })
                        }
                      />
                    </div>

                    {/* Quantity */}
                    <div className="relative flex items-center border-r border-slate-200 p-1.5">
                      <input
                        name={`quantity-${row.id}`}
                        type="number"
                        min="0"
                        step="any"
                        value={row.quantity}
                        onChange={(event) =>
                          updateItemRow(row.id, "quantity", event.target.value)
                        }
                        className="h-9 w-full rounded-md border border-slate-300 bg-white px-2 text-xs text-slate-700 outline-none focus:border-green-600 focus:ring-2 focus:ring-green-100"
                      />

                      {row.quantity && (
                        <button
                          type="button"
                          aria-label="Clear quantity"
                          onClick={() => updateItemRow(row.id, "quantity", "")}
                          className="absolute right-2 text-sm text-slate-400 hover:text-slate-700"
                        >
                          ×
                        </button>
                      )}
                    </div>

                    {/* Rate */}
                    <div className="relative flex items-center border-r border-slate-200 p-1.5">
                      <input
                        name={`rate-${row.id}`}
                        type="number"
                        min="0"
                        step="any"
                        value={row.rate}
                        onChange={(event) =>
                          updateItemRow(row.id, "rate", event.target.value)
                        }
                        placeholder="0"
                        className="h-9 w-full rounded-md border border-slate-300 bg-white px-2 text-xs text-slate-700 outline-none placeholder:text-slate-400 focus:border-green-600 focus:ring-2 focus:ring-green-100"
                      />

                      {row.rate && (
                        <button
                          type="button"
                          aria-label="Clear rate"
                          onClick={() => updateItemRow(row.id, "rate", "")}
                          className="absolute right-2 text-sm text-slate-400 hover:text-slate-700"
                        >
                          ×
                        </button>
                      )}
                    </div>

                    {/* Units - Simple Text Input */}
                    <div className="relative flex items-center border-r border-slate-200 p-1.5">
                      <input
                        name={`units-${row.id}`}
                        type="text"
                        value={row.units}
                        onChange={(event) =>
                          updateItemRow(row.id, "units", event.target.value)
                        }
                        placeholder="Units"
                        className="h-9 w-full rounded-md border border-slate-300 bg-white px-2 pr-7 text-xs text-slate-700 outline-none placeholder:text-slate-400 focus:border-green-600 focus:ring-2 focus:ring-green-100"
                      />

                      {row.units && (
                        <button
                          type="button"
                          aria-label="Clear units"
                          onClick={() => updateItemRow(row.id, "units", "")}
                          className="absolute right-2 text-sm text-slate-400 hover:text-slate-700"
                        >
                          ×
                        </button>
                      )}
                    </div>

                    {/* Discount */}
                    <div className="flex items-center border-r border-slate-200 p-1.5">
                      <input
                        name={`discount-${row.id}`}
                        type="number"
                        min="0"
                        step="any"
                        value={row.discount}
                        onChange={(event) =>
                          updateItemRow(row.id, "discount", event.target.value)
                        }
                        className="h-9 w-full rounded-md border border-slate-300 bg-white px-2 text-xs text-slate-700 outline-none focus:border-green-600 focus:ring-2 focus:ring-green-100"
                      />
                    </div>

                    {/* HSN */}
                    <div className="flex items-center border-r border-slate-200 p-1.5">
                      <input
                        name={`hsnCode-${row.id}`}
                        value={row.hsnCode}
                        onChange={(event) =>
                          updateItemRow(row.id, "hsnCode", event.target.value)
                        }
                        placeholder=""
                        className="h-9 w-full rounded-md border border-slate-300 bg-white px-2 text-xs text-slate-700 outline-none placeholder:text-slate-400 focus:border-green-600 focus:ring-2 focus:ring-green-100"
                      />
                    </div>

                    {/* Godown */}
                    <div className="flex min-w-0 items-center border-r border-slate-200 p-1.5">
                      {title === "Quotation" ||
                      isSalesInvoice ||
                      isSalesOrder ||
                      title === "Purchase" ||
                      title === "Purchase Order" ||
                      title === "Receipt Note" ||
                      title === "Delivery Note" ||
                      isCreditNote ||
                      isDebitNote ? (
                        <SearchableDropdown
                          name={`godown-${row.id}`}
                          label="godowns"
                          options={godownOptions}
                          {...getPaginationProps("godowns")}
                          onInputChange={(query) =>
                            searchOptions("godowns", query)
                          }
                          placeholder="Search Godown"
                          loading={isOptionsLoading}
                          value={row.godown}
                          onSelect={(value) =>
                            updateItemRow(row.id, "godown", value)
                          }
                          onClear={() => updateItemRow(row.id, "godown", "")}
                        />
                      ) : (
                        <input
                          name={`godown-${row.id}`}
                          value={row.godown}
                          onChange={(event) =>
                            updateItemRow(row.id, "godown", event.target.value)
                          }
                          placeholder="Search Godown"
                          className="h-9 w-full rounded-md border border-slate-300 bg-white px-2 text-xs text-slate-700 outline-none placeholder:text-slate-400 focus:border-green-600 focus:ring-2 focus:ring-green-100"
                        />
                      )}
                    </div>

                    {/* Description */}
                    <div className="flex items-center border-r border-slate-200 p-1.5">
                      <input
                        name={`description-${row.id}`}
                        value={row.description}
                        onChange={(event) =>
                          updateItemRow(
                            row.id,
                            "description",
                            event.target.value,
                          )
                        }
                        placeholder="Enter Notes"
                        className="h-9 w-full rounded-md border border-slate-300 bg-white px-2 text-xs text-slate-700 outline-none placeholder:text-slate-400 focus:border-green-600 focus:ring-2 focus:ring-green-100"
                      />
                    </div>

                    {/* Amount */}
                    <div className="relative flex items-center border-r border-slate-200 p-1.5">
                      <input
                        name={`amount-${row.id}`}
                        type="number"
                        value={amount}
                        readOnly
                        className="h-9 w-full rounded-md border border-slate-300 bg-slate-50 px-2 text-xs font-medium text-slate-700 outline-none"
                      />

                      <button
                        type="button"
                        aria-label="Clear amount"
                        onClick={() =>
                          updateItemRowValues(row.id, {
                            quantity: "",
                            rate: "",
                          })
                        }
                        className="absolute right-2 text-sm text-slate-400 hover:text-slate-700"
                      >
                        ×
                      </button>
                    </div>

                    {/* Tax Inclusive */}
                    <div className="flex items-center justify-center border-r border-slate-200 p-1.5">
                      <button
                        type="button"
                        onClick={() => setTaxModeRowId(row.id)}
                        title="Set GST calculation for this item"
                        className="h-8 w-full rounded-md border border-slate-300 bg-white px-1 text-[10px] font-semibold text-slate-600 transition hover:bg-slate-100"
                      >
                        {TAX_MODE_LABELS[getItemRowTaxMode(row)]}
                      </button>
                    </div>

                    {/* Delete */}
                    <div className="flex items-center justify-center p-1.5">
                      <button
                        type="button"
                        aria-label={`Delete item row ${index + 1}`}
                        title="Delete row"
                        onClick={() => deleteItemRow(row.id)}
                        className="flex h-8 w-8 items-center justify-center rounded-md text-red-500 transition hover:bg-red-50 hover:text-red-700"
                      >
                        ✕
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Add Row Footer */}
        <div className="flex items-center justify-between border-t border-slate-200 bg-slate-50 px-3 py-2">
          <span className="text-xs text-slate-500">
            {itemRows.length} {itemRows.length === 1 ? "item row" : "item rows"}
          </span>

          <button
            type="button"
            onClick={addItemRow}
            className="inline-flex items-center gap-1.5 rounded-md bg-emerald-700 px-3 py-2 text-xs font-semibold text-white transition hover:bg-emerald-800 focus:outline-none focus:ring-2 focus:ring-emerald-300"
          >
            <span className="text-sm leading-none">+</span>
            Add Item
          </button>
        </div>
      </div>

      {taxModeRowId !== null && (
        <div
          className="fixed inset-0 z-[150] flex items-center justify-center bg-slate-900/40 p-4"
          onClick={() => setTaxModeRowId(null)}
        >
          <div
            className="w-full max-w-sm rounded-lg bg-white p-4 shadow-[0_20px_50px_rgba(24,33,43,0.25)]"
            onClick={(event) => event.stopPropagation()}
          >
            <p className="text-sm font-semibold text-slate-800">
              GST Calculation
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Choose how GST applies to the entered rate for this item.
            </p>

            <div className="mt-4 space-y-2">
              {TAX_MODE_OPTIONS.map((option) => {
                const isSelected = activeTaxMode === option.value;

                return (
                  <button
                    key={option.value}
                    type="button"
                    onClick={() => applyTaxMode(option.value)}
                    className={`flex w-full flex-col items-start rounded-md border px-3 py-2 text-left transition ${
                      isSelected
                        ? "border-emerald-300 bg-emerald-50 hover:bg-emerald-100"
                        : "border-slate-300 bg-white hover:bg-slate-100"
                    }`}
                  >
                    <span
                      className={`text-sm font-semibold ${
                        isSelected ? "text-emerald-700" : "text-slate-700"
                      }`}
                    >
                      {option.label}
                    </span>
                    <span className="text-[11px] text-slate-600">
                      {option.description}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="mt-4 flex justify-end">
              <button
                type="button"
                onClick={() => setTaxModeRowId(null)}
                className="rounded-md px-3 py-1.5 text-xs font-semibold text-slate-600 transition hover:bg-slate-100"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
