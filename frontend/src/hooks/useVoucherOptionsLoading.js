import { useEffect } from "react";
import {
  extractBatches, extractGodowns, extractLedgerTypes, extractLedgers, extractStockItems, extractVoucherNumbers, extractVouchers, extractVoucherTypes,
  fetchCompanyBatches, fetchCompanyCommands, fetchCompanyGodowns, fetchCompanyLedgerTypes, fetchCompanyLedgers, fetchCompanyStock, fetchCompanyVoucherNumbers, fetchCompanyVouchers, fetchCompanyVoucherTypes,
} from "../services/companiesApi";
import { extractAllParties, fetchAllParties } from "../services/partiesApi";
import { createEmptyItemRow, createJournalRow, createStockJournalRow, DROPDOWN_PAGE_SIZE } from "../utils/voucherHelpers";

export function useVoucherOptionsLoading({ state, requestCompanyId, accessToken, title, isSalesInvoice, isSalesOrder, updateOptionPage }) {
  const {
    setParties,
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
    setOptionPages,
    optionPagesRef,
  } = state;

useEffect(() => {
      if (!requestCompanyId || !accessToken) {
        optionPagesRef.current = {};
        setOptionPages({});
        setParties([]);
        setStockItems([]);
        setVouchers([]);
        setVoucherNumbers([]);
        setLedgers([]);
        setLedgerTypes([]);
        setGodowns([]);
        setBatches([]);
        setVoucherTypes([]);
        setVoucherTypesError("");
        setSelectedParty("");
        setSelectedVoucherNumber("");
        setSelectedVoucherType("Sales");
        setSelectedGstin("");
        partyBalanceRequestRef.current += 1;
        partyBalanceEditedRef.current = false;
        setPartyBalance("");
        setPartyBalanceLoading(false);
        setPartyBalanceError("");
        setItemRows([
          createEmptyItemRow({
            taxInclusive:
              title === "Receipt Note" || title === "Delivery Note",
          }),
        ]);
        setAdditionalLedgers([]);
        setShowLedgerPanel(false);
        setJournalRows([
          { ...createJournalRow(1), type: "Debit" },
          { ...createJournalRow(2), type: "Credit" },
        ]);
        setSourceRows([createStockJournalRow(1)]);
        setDestinationRows([createStockJournalRow(2)]);
        setStockError("");
        return undefined;
      }

      let mounted = true;

      optionPagesRef.current = {};
      setOptionPages({});
      setParties([]);
      setStockItems([]);
      setVouchers([]);
      setVoucherNumbers([]);
      setLedgers([]);
      setLedgerTypes([]);
      setGodowns([]);
      setBatches([]);
      setVoucherTypes([]);
      setIsOptionsLoading(true);
      setStockError("");
      setVoucherTypesError("");

      const requests = [
        fetchAllParties({
          companyId: requestCompanyId,
          accessToken,
          page: 1,
          limit: DROPDOWN_PAGE_SIZE,
          q: "",
        }),

        fetchCompanyStock(accessToken, requestCompanyId, {
          page: 1,
          limit: 20,
        }),
      ];

      if (title === "Quotation" || isSalesInvoice) {
        requests.push(
          fetchCompanyVouchers(accessToken, requestCompanyId, {
            page: 1,
            limit: 100,
          }),
        );
      } else {
        requests.push(Promise.resolve(null));
      }

      requests.push(
        fetchCompanyVoucherNumbers(accessToken, requestCompanyId, {
          page: 1,
          limit: DROPDOWN_PAGE_SIZE,
          q: "",
        }),
      );

      requests.push(
        fetchCompanyBatches(accessToken, requestCompanyId, {
          page: 1,
          limit: 100,
        }),
      );

      requests.push(
        fetchCompanyLedgers(accessToken, requestCompanyId, {
          page: 1,
          limit: DROPDOWN_PAGE_SIZE,
        }),
      );

      const hasLedgerTypeDropdown =
        title === "Quotation" ||
        isSalesInvoice ||
        isSalesOrder ||
        title === "Purchase" ||
        title === "Purchase Order" ||
        title === "Credit Note" ||
        title === "Debit Note";
      requests.push(
        hasLedgerTypeDropdown
          ? fetchCompanyLedgerTypes(accessToken, requestCompanyId, {
              page: 1,
              limit: DROPDOWN_PAGE_SIZE,
              q: "",
            })
          : Promise.resolve(null),
      );

      requests.push(
        fetchCompanyGodowns(accessToken, requestCompanyId, {
          page: 1,
          limit: 100,
        }),
      );

      if (
        isSalesInvoice ||
        isSalesOrder ||
        title === "Receipt Note" ||
        title === "Delivery Note"
      ) {
        requests.push(fetchCompanyVoucherTypes(accessToken, requestCompanyId));
      } else {
        requests.push(Promise.resolve(null));
      }

      if (isSalesOrder) {
        requests.push(
          fetchCompanyCommands(accessToken, requestCompanyId, {
            type: "CREATE_VOUCHER",
            voucherType: "Sales Order",
            page: 1,
            limit: 20,
            q: "",
          }),
        );
      }

      Promise.allSettled(requests)
        .then(
          ([
            partiesResult,
            stockResult,
            vouchersResult,
            voucherNumbersResult,
            batchesResult,
            ledgersResult,
            ledgerTypesResult,
            godownsResult,
            voucherTypesResult,
          ]) => {
            if (!mounted) return;

            if (partiesResult.status === "fulfilled") {
              const partyPage = extractAllParties(partiesResult.value);
              setParties(partyPage);
              updateOptionPage("parties", {
                nextPage: 2,
                hasMore: partyPage.length >= DROPDOWN_PAGE_SIZE,
                loading: false,
                error: "",
                loadError: "",
              });
            } else {
              setParties([]);
              updateOptionPage("parties", {
                nextPage: 2,
                hasMore: false,
                loading: false,
                error: "",
                loadError:
                  partiesResult.reason?.message || "Unable to load parties.",
              });
            }

            if (stockResult.status === "fulfilled") {
              const stockPage = extractStockItems(stockResult.value);
              setStockItems(stockPage);
              updateOptionPage("stock", {
                nextPage: 2,
                hasMore: stockPage.length >= DROPDOWN_PAGE_SIZE,
                loading: false,
                error: "",
                loadError: "",
              });
            } else {
              setStockItems([]);
              setStockError(
                stockResult.reason?.message || "Unable to load stock items.",
              );
              updateOptionPage("stock", {
                nextPage: 2,
                hasMore: false,
                loading: false,
                error: "",
                loadError:
                  stockResult.reason?.message || "Unable to load stock items.",
              });
            }

            if (batchesResult?.status === "fulfilled") {
              const batchPage = extractBatches(batchesResult.value);
              setBatches(batchPage);
              updateOptionPage("batches", {
                nextPage: 2,
                hasMore: batchPage.length >= DROPDOWN_PAGE_SIZE,
                loading: false,
                error: "",
                loadError: "",
              });
            } else if (batchesResult?.status === "rejected") {
              setBatches([]);
              updateOptionPage("batches", {
                nextPage: 2,
                hasMore: false,
                loading: false,
                error: "",
                loadError:
                  batchesResult.reason?.message || "Unable to load batches.",
              });
            }

            if (vouchersResult?.status === "fulfilled") {
              const voucherPage = extractVouchers(vouchersResult.value);
              setVouchers(voucherPage);
              updateOptionPage("vouchers", {
                nextPage: 2,
                hasMore: voucherPage.length >= DROPDOWN_PAGE_SIZE,
                loading: false,
                error: "",
                loadError: "",
              });
            } else if (vouchersResult?.status === "rejected") {
              setVouchers([]);
              updateOptionPage("vouchers", {
                nextPage: 2,
                hasMore: false,
                loading: false,
                error: "",
                loadError:
                  vouchersResult.reason?.message || "Unable to load vouchers.",
              });
            }

            if (voucherNumbersResult?.status === "fulfilled") {
              const voucherNumberPage = extractVoucherNumbers(voucherNumbersResult.value);
              setVoucherNumbers(voucherNumberPage);
              updateOptionPage("voucherNumbers", {
                nextPage: 2,
                hasMore: voucherNumberPage.length >= DROPDOWN_PAGE_SIZE,
                loading: false,
                error: "",
                loadError: "",
              });
            } else if (voucherNumbersResult?.status === "rejected") {
              setVoucherNumbers([]);
              updateOptionPage("voucherNumbers", {
                nextPage: 2,
                hasMore: false,
                loading: false,
                error: "",
                loadError:
                  voucherNumbersResult.reason?.message ||
                  "Unable to load voucher numbers.",
              });
            }

            if (ledgersResult?.status === "fulfilled") {
              const ledgerPage = extractLedgers(ledgersResult.value);
              setLedgers(ledgerPage);
              updateOptionPage("ledgers", {
                nextPage: 2,
                hasMore: ledgerPage.length >= DROPDOWN_PAGE_SIZE,
                loading: false,
                error: "",
                loadError: "",
              });
            } else if (ledgersResult?.status === "rejected") {
              setLedgers([]);
              updateOptionPage("ledgers", {
                nextPage: 2,
                hasMore: false,
                loading: false,
                error: "",
                loadError:
                  ledgersResult.reason?.message || "Unable to load ledgers.",
              });
            }

            if (ledgerTypesResult?.status === "fulfilled") {
              const ledgerTypePage = extractLedgerTypes(ledgerTypesResult.value);
              setLedgerTypes(ledgerTypePage);
              updateOptionPage("ledgerTypes", {
                nextPage: 2,
                hasMore: ledgerTypePage.length >= DROPDOWN_PAGE_SIZE,
                loading: false,
                error: "",
                loadError: "",
              });
            } else if (ledgerTypesResult?.status === "rejected") {
              setLedgerTypes([]);
              updateOptionPage("ledgerTypes", {
                nextPage: 2,
                hasMore: false,
                loading: false,
                error: "",
                loadError:
                  ledgerTypesResult.reason?.message || "Unable to load ledger types.",
              });
            }

            if (godownsResult?.status === "fulfilled") {
              const godownPage = extractGodowns(godownsResult.value);
              setGodowns(godownPage);
              updateOptionPage("godowns", {
                nextPage: 2,
                hasMore: godownPage.length >= DROPDOWN_PAGE_SIZE,
                loading: false,
                error: "",
                loadError: "",
              });
            } else if (godownsResult?.status === "rejected") {
              setGodowns([]);
              updateOptionPage("godowns", {
                nextPage: 2,
                hasMore: false,
                loading: false,
                error: "",
                loadError:
                  godownsResult.reason?.message || "Unable to load godowns.",
              });
            }

            if (voucherTypesResult?.status === "fulfilled") {
              setVoucherTypes(extractVoucherTypes(voucherTypesResult.value));
              setVoucherTypesError("");
            } else if (voucherTypesResult?.status === "rejected") {
              setVoucherTypes([]);
              setVoucherTypesError(
                voucherTypesResult.reason?.message ||
                  "Unable to load voucher types.",
              );
            }
          },
        )
        .finally(() => {
          if (mounted) {
            setIsOptionsLoading(false);
          }
        });

      return () => {
        mounted = false;
      };
    }, [
      accessToken,
      isSalesInvoice,
      isSalesOrder,
      optionPagesRef,
      partyBalanceEditedRef,
      partyBalanceRequestRef,
      requestCompanyId,
      setAdditionalLedgers,
      setBatches,
      setDestinationRows,
      setGodowns,
      setIsOptionsLoading,
      setItemRows,
      setJournalRows,
      setLedgerTypes,
      setLedgers,
      setOptionPages,
      setParties,
      setPartyBalance,
      setPartyBalanceError,
      setPartyBalanceLoading,
      setSelectedGstin,
      setSelectedParty,
      setSelectedVoucherNumber,
      setSelectedVoucherType,
      setShowLedgerPanel,
      setSourceRows,
      setStockError,
      setStockItems,
      setVoucherNumbers,
      setVoucherTypes,
      setVoucherTypesError,
      setVouchers,
      title,
      updateOptionPage,
    ]);
}
