import { useEffect } from "react";

import useAuthStore from "../store/authStore";
import StatusToast from "../components/receipt/StatusToast";
import {
  extractCommandId,
  extractCommandStatus,
  fetchCommandStatus,
  postCompanyCommand,
} from "../services/companiesApi";

import {
  createJournalRow,
  extractPincode,
  formatJournalPaise,
  getGstinStateCode,
  getJournalTotalsInPaise,
  normalizeGstStateCode,
  resolveItemGstRate,
  createStockJournalRow,
} from "../utils/voucherHelpers";
import { JournalVoucherContent } from "../components/JournalVoucherContent";
import { advancedVoucherFieldNames } from "../components/AdvancedVoucherSettings";
import { VoucherBottomSection } from "../components/VoucherBottomSection";
import { StockJournalVoucherContent } from "../components/StockJournalVoucherContent";
import {
  findStockGstRate,
  findStockHsnCode,
  findStockQuantity,
  findStockRate,
  findStockUnits,
  getDisplayValue,
  getStockValue,
} from "../utils/stockLookups";
import {
  findLedgerGstin,
  findPartyStateInfo,
  findVoucherNumberForParty,
  getVoucherValue,
} from "../utils/partyLookups";
import { createVoucherSubmitHandler } from "../utils/submitVoucher";
import { useVoucherOptionPagination } from "../hooks/useVoucherOptionPagination";
import { useVoucherOptionsLoading } from "../hooks/useVoucherOptionsLoading";
import { getCommandFailureDetails } from "../utils/commandFailure";
import { buildVoucherOptions } from "../utils/voucherOptions";
import { createVoucherTotals } from "../hooks/voucherTotals";
import { createJournalRowActions } from "../hooks/journalRowActions";
import { createStockRowActions } from "../hooks/stockRowActions";
import { createItemRowActions } from "../hooks/itemRowActions";
import { VoucherFormHeader } from "../components/VoucherFormHeader";
import { VoucherDetailsFields } from "../components/VoucherDetailsFields";
import { VoucherItemsTable } from "../components/VoucherItemsTable";
import { usePartyBalance } from "../hooks/usePartyBalance";
import { useVoucherPageState } from "../hooks/useVoucherPageState";
import { useCompanyDataYear } from "../hooks/useCompanyDataYear";
import { getGstStateCode } from "./parties/utils";

export { AdvancedVoucherSettings, advancedVoucherFieldNames } from "../components/AdvancedVoucherSettings";
export { GstLedgerPanel } from "../components/GstLedgerPanel";
export { SearchableDropdown } from "../components/SearchableDropdown";

export function DocumentVoucherPage({
  title,
  companyId,
  date = "",
}) {
  const {
    isSubmitting, setIsSubmitting,
    submitError, setSubmitError,
    showSuccessAnimation, setShowSuccessAnimation,
    customers, setCustomers,
    suppliers, setSuppliers,
    stockItems, setStockItems,
    vouchers, setVouchers,
    voucherNumbers, setVoucherNumbers,
    ledgers, setLedgers,
    ledgerTypes, setLedgerTypes,
    godowns, setGodowns,
    batches, setBatches,
    voucherTypes, setVoucherTypes,
    voucherTypesError, setVoucherTypesError,
    visibleVoucherTypeCount, setVisibleVoucherTypeCount,
    selectedParty, setSelectedParty,
    dropdownSearchOptions, setDropdownSearchOptions,
    dropdownSearchQueries, setDropdownSearchQueries,
    selectedVoucherNumber, setSelectedVoucherNumber,
    selectedVoucherType, setSelectedVoucherType,
    selectedGstin, setSelectedGstin,
    itemRows, setItemRows,
    additionalLedgers, setAdditionalLedgers,
    showLedgerPanel, setShowLedgerPanel,
    journalRows, setJournalRows,
    sourceRows, setSourceRows,
    destinationRows, setDestinationRows,
    clearToken, setClearToken,
    isOptionsLoading, setIsOptionsLoading,
    optionPages, setOptionPages,
    optionPagesRef,
    stockError, setStockError,
    successTimerRef,
    submitRequestRef,
  } = useVoucherPageState(title);

  const accessToken = useAuthStore((state) => state.accessToken);
  const companyDataYear = useCompanyDataYear(companyId);

  const isSalesInvoice = title === "Sales";
  const isSalesOrder = title === "Sales Order";
  const isJournal = title === "Journal";
  const isContra = title === "Contra";
  const isJournalStyleVoucher = isJournal || isContra;
  const isCreditNote = title === "Credit Note";
  const isDebitNote = title === "Debit Note";
  const isReceiptDeliveryNote =
    title === "Receipt Note" || title === "Delivery Note";
  const defaultTaxInclusive =
    title === "Receipt Note" || title === "Delivery Note";
  const isSupplierVoucher =
    title === "Purchase" || title === "Purchase Order" || isDebitNote;

  const {
    companyGstinResult,
    partyBalance,
    setPartyBalance,
    partyBalanceLoading,
    setPartyBalanceLoading,
    partyBalanceError,
    setPartyBalanceError,
    partyBalanceEditedRef,
    partyBalanceRequestRef,
    fetchSelectedPartyBalance,
    resetSelectedPartyBalance,
  } = usePartyBalance({ companyId, accessToken, isSupplierVoucher });
  const isNoteVoucher = isCreditNote || isDebitNote;
  const isStockJournal = title === "Stock Journal";
  const enableVoucherDropdownPagination = true;
  const defaultVoucherType = title === "Quotation" ? "Quotation" : title;
  const optionState = {
    setCustomers,
    setSuppliers,
    setStockItems,
    setVouchers,
    setVoucherNumbers,
    setLedgers,
    setLedgerTypes,
    setGodowns,
    setBatches,
    setVoucherTypes,
    setVoucherTypesError,
    setSelectedParty,
    setDropdownSearchOptions,
    setDropdownSearchQueries,
    setSelectedVoucherNumber,
    setSelectedVoucherType,
    setSelectedGstin,
    partyBalanceRequestRef,
    partyBalanceEditedRef,
    setPartyBalance,
    setPartyBalanceLoading,
    setPartyBalanceError,
    setItemRows,
    setAdditionalLedgers,
    setShowLedgerPanel,
    setJournalRows,
    setSourceRows,
    setDestinationRows,
    setStockError,
    setIsOptionsLoading,
    optionPages,
    setOptionPages,
    optionPagesRef,
  };
  const { updateOptionPage, searchOptions, getPaginationProps, getNativeDropdownPaginationProps, loadMoreOnNativeDropdownSelection } = useVoucherOptionPagination({
    state: optionState, requestCompanyId: companyId, accessToken, enableVoucherDropdownPagination,
  });
  useVoucherOptionsLoading({
    state: optionState, requestCompanyId: companyId, accessToken, title, isSupplierVoucher,
    isSalesInvoice, isSalesOrder, updateOptionPage,
  });

  useEffect(() => {
    return () => {
      if (successTimerRef.current) {
        window.clearTimeout(successTimerRef.current);
      }
    };
  }, []);

  const defaultDate = date;

  const requestCompanyId = companyId;
  const currentCompanyGstinResult =
    companyGstinResult?.companyId === requestCompanyId
      ? companyGstinResult
      : null;
  const companyGstin = currentCompanyGstinResult?.gstin || "";
  const companyGstinError = currentCompanyGstinResult?.error || "";
  const companyGstinLoading = Boolean(
    requestCompanyId && accessToken && !currentCompanyGstinResult,
  );

  // Company place of supply: GSTIN state code first, then the company profile
  // state code / state name, and finally the postal code from its address.
  const companyStateCode =
    getGstinStateCode(companyGstin) ||
    normalizeGstStateCode(currentCompanyGstinResult?.stateCode) ||
    getGstStateCode(currentCompanyGstinResult?.state);
  const companyPostalCode = extractPincode(currentCompanyGstinResult?.address);

  // Party place of supply: the party master GSTIN first, then its state code /
  // state name, and finally its postal code (all auto-filled from the master).
  const partyStateInfo = findPartyStateInfo(ledgers, customers, selectedParty);
  const partyStateCode =
    getGstinStateCode(selectedGstin) ||
    normalizeGstStateCode(partyStateInfo.stateCode) ||
    getGstStateCode(partyStateInfo.state);
  const partyPostalCode = partyStateInfo.postalCode;

  // CGST + SGST apply for intra-state supply, IGST for inter-state supply.
  const isSameState =
    companyStateCode && partyStateCode
      ? companyStateCode === partyStateCode
      : companyPostalCode && partyPostalCode
        ? companyPostalCode === partyPostalCode
        : null;
  const itemGstRate = resolveItemGstRate(itemRows);

  const {
    itemOptions,
    voucherNumberOptions,
    ledgerTypeOptions,
    ledgerOptions,
    visibleVoucherTypeOptions,
    hasMoreVoucherTypeOptions,
    loadMoreVoucherTypeOptions,
    godownOptions,
    optionBatches,
    partySources,
    partyOptions,
  } = buildVoucherOptions({
    customers,
    suppliers,
    stockItems,
    batches,
    vouchers,
    voucherNumbers,
    ledgers,
    ledgerTypes,
    dropdownSearchOptions,
    dropdownSearchQueries,
    godowns,
    voucherTypes,
    getDisplayValue,
    getStockValue,
    getVoucherValue,
    isSalesInvoice,
    isSalesOrder,
    isSupplierVoucher,
    visibleVoucherTypeCount,
    setVisibleVoucherTypeCount,
  });

  // Props for the Consignee Name dropdown inside Advanced Settings. It mirrors
  // the Party Name dropdown (search + infinite scroll) and feeds the auto-filled
  // consignee fields from the selected party's master record.
  const consigneePartyProps = {
    options: partyOptions,
    dropdownProps: {
      ...getPaginationProps(partySources),
      onInputChange: (query) => searchOptions(partySources, query),
    },
    loading: isOptionsLoading,
    resetToken: clearToken,
    ledgers,
    customers,
    suppliers,
  };

  const {
    calculateRowAmount,
    calculateRowTaxBreakdown,
    subtotal,
    itemTaxes,
    addAdditionalLedger,
    removeAdditionalLedger,
    updateAdditionalLedger,
    calculateLedgerTotals,
  } = createVoucherTotals({
    itemRows,
    additionalLedgers,
    setAdditionalLedgers,
    setShowLedgerPanel,
    isSameState,
  });
  const { updateJournalRow, addJournalRow, removeJournalRow } =
    createJournalRowActions({ setJournalRows });
  const { updateStockRow, addStockRow, removeStockRow } =
    createStockRowActions({ stockItems, findStockRate });
  const {
    updateItemRow,
    updateItemRowValues,
    handleItemSelect,
    addItemRow,
    deleteItemRow,
    resetItemRows,
  } = createItemRowActions({
    stockItems,
    setItemRows,
    setClearToken,
    findStockRate,
    findStockQuantity,
    findStockUnits,
    findStockHsnCode,
    findStockGstRate,
    defaultTaxInclusive,
  });



  const handleSubmit = createVoucherSubmitHandler({
    title, accessToken, isJournalStyleVoucher, isSalesInvoice, defaultVoucherType,
    isReceiptDeliveryNote,
    companyDataYear,
    requestCompanyId, setSubmitError, setShowSuccessAnimation,
    advancedVoucherFieldNames, journalRows, isStockJournal, getJournalTotalsInPaise,
    formatJournalPaise, isSalesOrder, isNoteVoucher, sourceRows, destinationRows,
    itemRows, setIsSubmitting, submitRequestRef, setSelectedGstin, calculateRowTaxBreakdown, calculateRowAmount,
    calculateLedgerTotals, subtotal, isJournal, isContra, isSameState,
    selectedGstin,
    postCompanyCommand, extractCommandId, fetchCommandStatus, extractCommandStatus,
    getCommandFailureDetails, setSelectedParty, setSelectedVoucherNumber,
    resetSelectedPartyBalance, setAdditionalLedgers, setShowLedgerPanel, setJournalRows,
    createJournalRow, setSourceRows, setDestinationRows, createStockJournalRow,
    resetItemRows, successTimerRef,
  });

  const handleClear = (event) => {
    const form = event.currentTarget.form;

    form?.reset();

    setSelectedParty("");
    setSelectedVoucherNumber("");
    resetSelectedPartyBalance();

    resetItemRows();
    setAdditionalLedgers([]);
    setShowLedgerPanel(false);

    setSubmitError(null);
  };

  const failedVoucherDetails = submitError?.voucherDetails || {};

  const failedVoucherType =
    failedVoucherDetails.voucherType || selectedVoucherType || "Sales";

  const failedVoucherNumber =
    failedVoucherDetails.voucherNumber || selectedVoucherNumber;

  const failedParty = failedVoucherDetails.party || selectedParty || "Cash";

  const failedAmount = failedVoucherDetails.amount ?? subtotal;

  const failedCompany =
    failedVoucherDetails.company || requestCompanyId || "Company";

  const failedDate = failedVoucherDetails.date || defaultDate;

  const voucherFormProps = {
      clearToken,
      companyDataStartDate: companyDataYear.startDate,
      companyDataEndDate: companyDataYear.endDate,
      companyDataYearLoading: companyDataYear.loading,
      companyDataYearError: companyDataYear.error,
      customers,
      defaultDate,
      defaultVoucherType,
      fetchSelectedPartyBalance,
      findLedgerGstin,
      findVoucherNumberForParty,
      getPaginationProps,
      hasMoreVoucherTypeOptions,
      isJournalStyleVoucher,
      isNoteVoucher,
      isOptionsLoading,
      isSalesInvoice,
      isSalesOrder,
      isStockJournal,
      isSupplierVoucher,
      ledgerTypeOptions,
      ledgers,
      loadMoreVoucherTypeOptions,
      partyBalance,
      partyBalanceEditedRef,
      partyBalanceError,
      partyBalanceLoading,
      partyOptions,
      partySources,
      searchOptions,
      resetSelectedPartyBalance,
      selectedGstin,
      selectedParty,
      selectedVoucherNumber,
      setPartyBalance,
      setSelectedGstin,
      setSelectedParty,
      setSelectedVoucherNumber,
      title,
      visibleVoucherTypeOptions,
      voucherNumberOptions,
      voucherTypesError,
      vouchers,
      addItemRow,
      calculateRowAmount,
      deleteItemRow,
      getNativeDropdownPaginationProps,
      godownOptions,
      handleItemSelect,
      isCreditNote,
      isDebitNote,
      itemOptions,
      itemRows,
      loadMoreOnNativeDropdownSelection,
      stockError,
      updateItemRow,
      updateItemRowValues,
    };

  return (
    <div className="voucher-page-animate relative min-h-[calc(100vh-60px)] bg-[#eef3f8] p-3 text-slate-900 sm:p-5">
  
<StatusToast
  visible={showSuccessAnimation || Boolean(submitError)}
  message={
    submitError
      ? typeof submitError === "string"
        ? submitError
        : submitError.message ||
          "Unable to create voucher."
      : "Voucher created successfully, click view status"
  }
  isError={Boolean(submitError)}
  onClose={() => {
    setShowSuccessAnimation(false);
    setSubmitError(null);

    if (successTimerRef.current) {
      window.clearTimeout(successTimerRef.current);
    }
  }}
/>
      <form
        onSubmit={handleSubmit}
        className="relative z-0 mx-auto max-w-[1440px] overflow-visible rounded-lg border border-slate-200 bg-white shadow-[0_10px_30px_rgba(24,33,43,0.06)]"
      >
        {/* Header */}
        <VoucherFormHeader title={title} isJournalStyleVoucher={isJournalStyleVoucher} />

        <div className="bg-[#f5f7f4] p-3 sm:p-5">
          {isStockJournal ? (
            <StockJournalVoucherContent
              sourceRows={sourceRows}
              destinationRows={destinationRows}
              stockItems={stockItems}
              batches={optionBatches}
              itemOptions={itemOptions}
              godownOptions={godownOptions}
              itemDropdownProps={{
                ...getPaginationProps("stock"),
                onInputChange: (query) => searchOptions("stock", query),
              }}
              godownDropdownProps={{
                ...getPaginationProps("godowns"),
                onInputChange: (query) => searchOptions("godowns", query),
              }}
              batchDropdownProps={{
                ...getPaginationProps("batches"),
                onInputChange: (query) => searchOptions("batches", query),
              }}
              optionsLoading={isOptionsLoading}
              companyDataStartDate={companyDataYear.startDate}
              companyDataEndDate={companyDataYear.endDate}
              companyDataYearLoading={companyDataYear.loading}
              companyDataYearError={companyDataYear.error}
              voucherNumberOptions={voucherNumberOptions}
              voucherNumberPaginationProps={getPaginationProps("voucherNumbers")}
              searchVoucherNumbers={(query) =>
                searchOptions("voucherNumbers", query)
              }
              voucherNumbersLoading={isOptionsLoading}
              selectedVoucherNumber={selectedVoucherNumber}
              setSelectedVoucherNumber={setSelectedVoucherNumber}
              clearToken={clearToken}
              onAddSource={() => addStockRow(setSourceRows)}
              onAddDestination={() => addStockRow(setDestinationRows)}
              onRemoveSource={(rowId) => removeStockRow(setSourceRows, rowId)}
              onRemoveDestination={(rowId) =>
                removeStockRow(setDestinationRows, rowId)
              }
              onSourceChange={(rowId, field, value) =>
                updateStockRow(setSourceRows, rowId, field, value)
              }
              onDestinationChange={(rowId, field, value) =>
                updateStockRow(setDestinationRows, rowId, field, value)
              }
            />
          ) : isJournalStyleVoucher ? (
            <JournalVoucherContent
              companyId={companyId}
              voucherType={title}
              rows={journalRows}
              companyDataStartDate={companyDataYear.startDate}
              companyDataEndDate={companyDataYear.endDate}
              companyDataYearLoading={companyDataYear.loading}
              companyDataYearError={companyDataYear.error}
              voucherNumberOptions={voucherNumberOptions}
              voucherNumberPaginationProps={getPaginationProps("voucherNumbers")}
              searchVoucherNumbers={(query) =>
                searchOptions("voucherNumbers", query)
              }
              voucherNumbersLoading={isOptionsLoading}
              selectedVoucherNumber={selectedVoucherNumber}
              setSelectedVoucherNumber={setSelectedVoucherNumber}
              clearToken={clearToken}
              onAddRow={addJournalRow}
              onRemoveRow={removeJournalRow}
              onRowChange={updateJournalRow}
            />
          ) : (
            <>
              {/* Voucher Details */}
              <VoucherDetailsFields {...voucherFormProps} />

              {/* Items Table */}
              <VoucherItemsTable {...voucherFormProps} />

              <VoucherBottomSection
                subtotal={subtotal}
                itemTaxes={itemTaxes}
                gstRate={itemGstRate}
                isSameState={isSameState}
                hideIgstBreakdown={defaultTaxInclusive}
                companyGstinLoading={companyGstinLoading}
                companyGstinError={companyGstinError}
                hasCompanyGstin={Boolean(companyGstin)}
                ledgerOptions={ledgerOptions}
                ledgerDropdownProps={{
                  ...getPaginationProps("ledgers"),
                  onInputChange: (query) =>
                    searchOptions("ledgers", query),
                }}
                additionalLedgers={additionalLedgers}
                onAddLedger={addAdditionalLedger}
                onRemoveLedger={removeAdditionalLedger}
                onLedgerChange={updateAdditionalLedger}
                showLedgerPanel={showLedgerPanel}
                onToggleLedgerPanel={() => setShowLedgerPanel((open) => !open)}
                consigneePartyProps={consigneePartyProps}
              />
            </>
          )}
        </div>

        {/* Footer */}
        <div className="flex flex-col gap-3 bg-[#f5f7f4] px-3 pb-4 pt-0 sm:flex-row sm:items-center sm:justify-end sm:px-5 sm:pb-5">
          <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row">
            {title === "Quotation" && (
              <button
                type="button"
                onClick={handleClear}
                disabled={isSubmitting}
                className="w-full rounded-lg border border-slate-300 bg-white px-5 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
              >
                Clear
              </button>
            )}

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full rounded-lg bg-[#1a1f24] px-5 py-3 text-sm font-semibold text-white shadow-[0_10px_20px_rgba(24,33,43,0.2)] transition hover:bg-slate-700 disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
            >
              {isSubmitting ? (
                <span className="inline-flex items-center justify-center gap-2">
                  <span
                    className="inline-flex items-center justify-center gap-2"
                    aria-hidden="true"
                  />  
                  Create Voucher
                </span>
              ) : isJournalStyleVoucher ? (
                `Create ${title} `
              ) : (
                "Create Voucher"
              )}  
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
