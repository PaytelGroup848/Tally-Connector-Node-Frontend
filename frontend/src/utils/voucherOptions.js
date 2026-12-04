import { DROPDOWN_PAGE_SIZE } from "./voucherHelpers";

export function buildVoucherOptions({
  parties,
  stockItems,
  batches,
  vouchers,
  voucherNumbers,
  ledgers,
  ledgerTypes,
  dropdownSearchOptions = {},
  dropdownSearchQueries = {},
  godowns,
  voucherTypes,
  getDisplayValue,
  getStockValue,
  getVoucherValue,
  isSalesInvoice,
  isSalesOrder,
  visibleVoucherTypeCount,
  setVisibleVoucherTypeCount,
}) {
  const optionStockItems = dropdownSearchQueries.stock
    ? dropdownSearchOptions.stock || []
    : stockItems;

  const optionVouchers = dropdownSearchQueries.voucherNumbers
    ? dropdownSearchOptions.voucherNumbers || []
    : voucherNumbers;

  const partyVouchers = dropdownSearchQueries.vouchers
    ? dropdownSearchOptions.vouchers || []
    : vouchers;

  const optionLedgers = dropdownSearchQueries.ledgers
    ? dropdownSearchOptions.ledgers || []
    : ledgers;

  const optionLedgerTypes = dropdownSearchQueries.ledgerTypes
    ? dropdownSearchOptions.ledgerTypes || []
    : ledgerTypes;

  const optionGodowns = dropdownSearchQueries.godowns
    ? dropdownSearchOptions.godowns || []
    : godowns;

  const optionBatches = dropdownSearchQueries.batches
    ? dropdownSearchOptions.batches || []
    : batches;

  const itemOptions = optionStockItems
    .map((item) =>
      getStockValue(item, [
        "itemName",
        "item_name",
        "stockName",
        "stock_name",
        "stockItemName",
        "stock_item_name",
        "item",
        "name",
        "displayName",
      ]),
    )
    .filter(Boolean)
    .filter((name, index, names) => names.indexOf(name) === index);

  const voucherPartyOptions = partyVouchers
    .map((voucher) =>
      getVoucherValue(voucher, [
        "partyLedger",
        "party ledger",
        "partyName",
        "ledgerName",
        "party",
        "customerName",
      ]),
    )
    .filter(Boolean)
    .filter((value, index, values) => values.indexOf(value) === index);

  const voucherNumberOptions = optionVouchers
    .map((voucher) =>
      typeof voucher === "string"
        ? voucher.trim()
        : getVoucherValue(voucher, [
            "voucherNumber",
            "voucherNo",
            "voucher no",
            "voucher_no",
            "number",
            "name",
          ]),
    )
    .filter(Boolean)
    .filter((value, index, values) => values.indexOf(value) === index);

  const ledgerTypeOptions = optionLedgerTypes
    .map((ledger) =>
      getDisplayValue(ledger, [
        "ledgerType",
        "ledger_type",
        "type",
        "ledgerName",
        "name",
        "displayName",
      ]),
    )
    .filter(Boolean)
    .filter((value, index, values) => values.indexOf(value) === index);

  const partyRecords = dropdownSearchQueries.parties
    ? dropdownSearchOptions.parties || []
    : parties;

  // Universal party lookup: customers + suppliers already come merged from a
  // single API, so the Party Name options are built straight from it.
  const partyOptions = partyRecords
    .map((party) =>
      getDisplayValue(party, [
        "name",
        "partyName",
        "ledgerName",
        "displayName",
      ]),
    )
    .filter(Boolean)
    .filter((name, index, names) => names.indexOf(name) === index);

  const ledgerOptions = optionLedgers
    .map((ledger) =>
      getDisplayValue(ledger, [
        "ledgerName",
        "name",
        "displayName",
        "partyName",
      ]),
    )
    .filter(Boolean)
    .filter((value, index, values) => values.indexOf(value) === index);

  const voucherTypeOptions = voucherTypes
    .map((voucherType) =>
      typeof voucherType === "string"
        ? voucherType
        : getDisplayValue(voucherType, [
            "voucherType",
            "voucher_type",
            "type",
            "name",
            "value",
            "displayName",
          ]),
    )
    .filter(Boolean)
    .filter((value, index, values) => values.indexOf(value) === index);

  const visibleVoucherTypeOptions = voucherTypeOptions.slice(
    0,
    visibleVoucherTypeCount,
  );

  const hasMoreVoucherTypeOptions =
    visibleVoucherTypeCount < voucherTypeOptions.length;

  const loadMoreVoucherTypeOptions = () => {
    setVisibleVoucherTypeCount((current) =>
      Math.min(current + DROPDOWN_PAGE_SIZE, voucherTypeOptions.length),
    );
  };

  if ((isSalesInvoice || isSalesOrder) && voucherTypeOptions.length === 0) {
    voucherTypeOptions.push(isSalesOrder ? "Sales Order" : "Sales");
  }

  const godownOptions = optionGodowns
    .map((godownEntry) =>
      getDisplayValue(godownEntry, [
        "godownName",
        "godown_name",
        "name",
        "warehouse",
        "location",
        "displayName",
      ]),
    )
    .filter(Boolean)
    .filter((value, index, values) => values.indexOf(value) === index);

  const partySources = ["parties"];

  return {
    itemOptions,
    voucherPartyOptions,
    voucherNumberOptions,
    ledgerTypeOptions,
    ledgerOptions,
    voucherTypeOptions,
    visibleVoucherTypeOptions,
    hasMoreVoucherTypeOptions,
    loadMoreVoucherTypeOptions,
    godownOptions,
    partySources,
    partyOptions,
    optionBatches,
  };
}
