import { useEffect, useMemo, useRef, useState } from 'react';

import { advancedVoucherFieldNames } from '../../pages/DocumentVoucherPage';
import {
  extractBank,
  extractLedgers,
  extractVoucherTypes,
  fetchCompanyBank,
  fetchCompanyLedgers,
  fetchCompanyVoucherTypes,
  postCompanyCommand,
} from '../../services/companiesApi';
import { extractAllParties, fetchAllParties } from '../../services/partiesApi';
import useAuthStore from '../../store/authStore';
import { useCompanyDataYear, isDateWithinCompanyDataYear } from '../../hooks/useCompanyDataYear';
import {
  getBalanceValue,
  getCompanyId,
  getDisplayName,
  getVoucherTypeName,
  LEDGER_PAGE_SIZE,
} from '../../utils/receipt';

// Universal party lookup: customers + suppliers ek hi API se aate hain.
const getPartySources = () => ['parties'];

const getPartyName = (entry) =>
  getDisplayName(entry, ['ledgerName', 'name', 'displayName', 'partyName']);

const appendUniqueParties = (existing, incoming) => {
  const seen = new Set(
    existing.map(getPartyName).filter(Boolean).map((name) => name.toLowerCase()),
  );
  return [
    ...existing,
    ...incoming.filter((entry) => {
      const name = getPartyName(entry);
      if (!name) return false;
      const key = name.toLowerCase();
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    }),
  ];
};

export function useReceiptPageState({
  companyId: companyIdProp,
  selectedCompany,
  documentType = 'Receipt',
}) {
  const accessToken = useAuthStore((state) => state.accessToken);
  const companyId = companyIdProp || getCompanyId(selectedCompany);
  const companyDataYear = useCompanyDataYear(companyId);

  const [companyBanks, setCompanyBanks] = useState([]);
  const [bankSearchOptions, setBankSearchOptions] = useState(null);
  const [banksLoading, setBanksLoading] = useState(false);
  const [bankSearchLoading, setBankSearchLoading] = useState(false);
  const [bankSearchError, setBankSearchError] = useState('');
  const bankSearchRequestRef = useRef(0);

  const [voucherTypes, setVoucherTypes] = useState([documentType]);
  const [voucherType, setVoucherType] = useState(documentType);
  const [voucherTypesLoading, setVoucherTypesLoading] = useState(false);
  const [voucherTypesError, setVoucherTypesError] = useState('');

  const partySources = useMemo(() => getPartySources(), []);
  const [ledgerOptions, setLedgerOptions] = useState([]);
  const [ledgerSearchOptions, setLedgerSearchOptions] = useState([]);
  const [ledgerSearchQuery, setLedgerSearchQuery] = useState('');
  const [partySourcePages, setPartySourcePages] = useState({});
  const partySourcePagesRef = useRef({});
  const partySearchRequestRef = useRef(0);
  const partySearchBaseStateRef = useRef(null);

  const ledgerPage = useMemo(() => {
    const pages = Object.values(partySourcePages);
    return {
      hasMore: pages.some((page) => page.hasMore),
      loading: pages.some((page) => page.loading),
      error: pages.find((page) => page.error)?.error || '',
    };
  }, [partySourcePages]);

  const fetchPartySource = (source, { page, limit, q }) =>
    fetchAllParties({ companyId, accessToken, page, limit, q });

  const extractPartySource = (source, response) => extractAllParties(response);

  const [closingBalance, setClosingBalance] = useState('');
  const [closingBalanceLoading, setClosingBalanceLoading] = useState(false);
  const [closingBalanceError, setClosingBalanceError] = useState('');
  const closingBalanceRequestRef = useRef(0);
  const closingBalanceEditedRef = useRef(false);

  const [optionsLoading, setOptionsLoading] = useState(false);
  const [optionsError, setOptionsError] = useState('');

  const [form, setForm] = useState({
    voucherType: documentType,
    voucherNumber: '',
    partyName: '',
    date: '',
    transactionType: '',
    ledger: '',
    amount: '',
    narration: '',
  });

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showSuccessAnimation, setShowSuccessAnimation] = useState(false);
  const [submitMessage, setSubmitMessage] = useState('');
  const [submitError, setSubmitError] = useState('');

  const successTimerRef = useRef(null);
  const submitCooldownTimerRef = useRef(null);
  const submitRequestRef = useRef(false);

  const updateField = (field, value) => {
    setForm((current) => ({ ...current, [field]: value }));
  };

  const resetClosingBalance = () => {
    closingBalanceRequestRef.current += 1;
    closingBalanceEditedRef.current = false;
    setClosingBalance('');
    setClosingBalanceLoading(false);
    setClosingBalanceError('');
  };

  const resetForm = () => {
    resetClosingBalance();
    searchLedgers('');
    searchBanks('');
    setForm({
      voucherType: documentType,
      voucherNumber: '',
      partyName: '',
      date: '',
      transactionType: '',
      ledger: '',
      amount: '',
      narration: '',
    });
  };

  const loadMoreLedgers = async () => {
    const sourcesToLoad = partySources.filter((source) => {
      const pageState = partySourcePagesRef.current[source];
      return pageState?.hasMore && !pageState.loading;
    });
    if (!sourcesToLoad.length) return;

    const requestId = partySearchRequestRef.current;
    const loadingPages = { ...partySourcePagesRef.current };
    sourcesToLoad.forEach((source) => {
      loadingPages[source] = { ...loadingPages[source], loading: true, error: '' };
    });
    partySourcePagesRef.current = loadingPages;
    setPartySourcePages(loadingPages);

    const results = await Promise.all(
      sourcesToLoad.map(async (source) => {
        const pageState = loadingPages[source];
        try {
          const response = await fetchPartySource(source, {
            page: pageState.nextPage,
            limit: LEDGER_PAGE_SIZE,
            q: pageState.q || '',
          });
          return { source, pageState, items: extractPartySource(source, response), error: '' };
        } catch (error) {
          return {
            source,
            pageState,
            items: [],
            error:
              error instanceof Error ? error.message : 'Unable to load more parties.',
          };
        }
      }),
    );

    if (partySearchRequestRef.current !== requestId) return;

    const nextPages = { ...partySourcePagesRef.current };
    const appended = [];
    results.forEach(({ source, pageState, items, error }) => {
      if (error) {
        nextPages[source] = { ...partySourcePagesRef.current[source], loading: false, error };
        return;
      }
      appended.push(...items);
      nextPages[source] = {
        nextPage: pageState.nextPage + 1,
        hasMore: items.length >= LEDGER_PAGE_SIZE,
        loading: false,
        error: '',
        q: pageState.q || '',
      };
    });

    partySourcePagesRef.current = nextPages;
    setPartySourcePages(nextPages);

    if (appended.length) {
      const searching = results.some((result) => result.pageState.q);
      setLedgerOptions((existingLedgers) => appendUniqueParties(existingLedgers, appended));
      if (searching) {
        setLedgerSearchOptions((existingLedgers) => appendUniqueParties(existingLedgers, appended));
      }
    }
  };

  const searchLedgers = async (query) => {
    const normalizedQuery = String(query || '').trim();
    const requestId = ++partySearchRequestRef.current;

    if (!normalizedQuery) {
      setLedgerSearchQuery('');
      setLedgerSearchOptions([]);
      const baseState = partySearchBaseStateRef.current;
      if (baseState) {
        partySourcePagesRef.current = baseState.pages;
        setPartySourcePages(baseState.pages);
      }
      partySearchBaseStateRef.current = null;
      return;
    }

    setLedgerSearchQuery(normalizedQuery);
    setLedgerSearchOptions([]);

    if (!partySearchBaseStateRef.current) {
      partySearchBaseStateRef.current = { pages: partySourcePagesRef.current };
    }

    const searchingPages = {};
    partySources.forEach((source) => {
      searchingPages[source] = {
        nextPage: 1,
        hasMore: false,
        loading: true,
        error: '',
        q: normalizedQuery,
      };
    });
    partySourcePagesRef.current = searchingPages;
    setPartySourcePages(searchingPages);

    const results = await Promise.all(
      partySources.map(async (source) => {
        try {
          const response = await fetchPartySource(source, {
            page: 1,
            limit: LEDGER_PAGE_SIZE,
            q: normalizedQuery,
          });
          return { source, items: extractPartySource(source, response), error: '' };
        } catch (error) {
          return {
            source,
            items: [],
            error:
              error instanceof Error ? error.message : 'Unable to search parties.',
          };
        }
      }),
    );

    if (partySearchRequestRef.current !== requestId) return;

    const nextPages = {};
    let combined = [];
    let firstError = '';
    results.forEach(({ source, items, error }) => {
      if (error) {
        nextPages[source] = {
          nextPage: 1,
          hasMore: false,
          loading: false,
          error,
          q: normalizedQuery,
        };
        if (!firstError) firstError = error;
        return;
      }
      combined = combined.concat(items);
      nextPages[source] = {
        nextPage: 2,
        hasMore: items.length >= LEDGER_PAGE_SIZE,
        loading: false,
        error: '',
        q: normalizedQuery,
      };
    });

    partySourcePagesRef.current = nextPages;
    setPartySourcePages(nextPages);
    setLedgerSearchOptions(combined);
    if (combined.length) {
      setLedgerOptions((existingLedgers) => appendUniqueParties(existingLedgers, combined));
    }
    if (firstError) setOptionsError(firstError);
  };

  const searchBanks = async (query) => {
    const normalizedQuery = String(query || '').trim();
    const requestId = ++bankSearchRequestRef.current;
    if (!normalizedQuery) {
      setBankSearchOptions(null);
      setBankSearchLoading(false);
      setBankSearchError('');
      return;
    }

    setBankSearchOptions([]);
    setBankSearchLoading(true);
    setBankSearchError('');
    try {
      const response = await fetchCompanyBank(accessToken, companyId, {
        page: 1,
        limit: 100,
        q: normalizedQuery,
      });
      if (bankSearchRequestRef.current !== requestId) return;
      setBankSearchOptions(extractBank(response));
    } catch (error) {
      if (bankSearchRequestRef.current !== requestId) return;
      setBankSearchError(
        error instanceof Error ? error.message : 'Unable to search banks.',
      );
    } finally {
      if (bankSearchRequestRef.current === requestId) {
        setBankSearchLoading(false);
      }
    }
  };

  const fetchClosingBalance = async (partyName) => {
    const requestId = ++closingBalanceRequestRef.current;
    closingBalanceEditedRef.current = false;
    setClosingBalance('');
    setClosingBalanceError('');

    if (!partyName || !companyId || !accessToken) {
      setClosingBalanceLoading(false);
      return;
    }

    setClosingBalanceLoading(true);

    const [partiesResult, ledgersResult] = await Promise.allSettled([
      fetchAllParties({
        companyId,
        accessToken,
        page: 1,
        limit: LEDGER_PAGE_SIZE,
        q: partyName,
      }),
      fetchCompanyLedgers(accessToken, companyId, {
        page: 1,
        limit: LEDGER_PAGE_SIZE,
        q: partyName,
      }),
    ]);

    if (requestId !== closingBalanceRequestRef.current) return;

    const matchingEntries = [
      ...(partiesResult.status === 'fulfilled' ? extractAllParties(partiesResult.value) : []),
      ...(ledgersResult.status === 'fulfilled' ? extractLedgers(ledgersResult.value) : []),
    ].filter((entry) => {
      const name = getDisplayName(entry, [
        'partyName',
        'name',
        'customerName',
        'ledgerName',
        'displayName',
      ]);

      return name.toLowerCase().trim() === partyName.toLowerCase().trim();
    });

    const balance = matchingEntries.map(getBalanceValue).find((value) => value !== null);

    if (balance !== undefined) {
      if (!closingBalanceEditedRef.current) setClosingBalance(balance);
      setClosingBalanceError('');
    } else if (partiesResult.status === 'rejected' && ledgersResult.status === 'rejected') {
      setClosingBalanceError(
        partiesResult.reason?.message ||
          ledgersResult.reason?.message ||
          'Unable to load the selected party closing balance.',
      );
    } else {
      setClosingBalanceError('Closing balance is unavailable for the selected party.');
    }

    setClosingBalanceLoading(false);
  };

  useEffect(() => {
    bankSearchRequestRef.current += 1;
    setBankSearchOptions(null);
    setBankSearchLoading(false);
    setBankSearchError('');
    let active = true;

    const loadBanks = async () => {
      if (!accessToken || !companyId) {
        setCompanyBanks([]);
        return;
      }

      setBanksLoading(true);

      try {
        const response = await fetchCompanyBank(accessToken, companyId, {
          page: 1,
          limit: 100,
          q: '',
        });

        const banks = extractBank(response);
        if (active) setCompanyBanks(banks);
      } catch (error) {
        console.error('Failed to fetch banks:', error);
        if (active) setCompanyBanks([]);
      } finally {
        if (active) setBanksLoading(false);
      }
    };

    loadBanks();
    return () => {
      active = false;
    };
  }, [accessToken, companyId]);

  useEffect(() => {
    return () => {
      if (successTimerRef.current) window.clearTimeout(successTimerRef.current);
      if (submitCooldownTimerRef.current) window.clearTimeout(submitCooldownTimerRef.current);
    };
  }, []);

  useEffect(() => {
    if (!accessToken || !companyId) {
      setVoucherTypes([documentType]);
      setVoucherType(documentType);
      return undefined;
    }

    let mounted = true;
    setVoucherTypesLoading(true);
    setVoucherTypesError('');

    fetchCompanyVoucherTypes(accessToken, companyId)
      .then((response) => {
        if (!mounted) return;

        const apiVoucherTypes = extractVoucherTypes(response)
          .map(getVoucherTypeName)
          .filter(Boolean);

        const nextVoucherTypes = [...new Set([documentType, ...apiVoucherTypes])];
        setVoucherTypes(nextVoucherTypes);
        setVoucherType((current) =>
          nextVoucherTypes.includes(current) ? current : documentType,
        );
      })
      .catch((error) => {
        if (!mounted) return;

        setVoucherTypes([documentType]);
        setVoucherType(documentType);
        setVoucherTypesError(error?.message || 'Unable to load voucher types.');
      })
      .finally(() => {
        if (mounted) setVoucherTypesLoading(false);
      });

    return () => {
      mounted = false;
    };
  }, [accessToken, companyId, documentType]);

  useEffect(() => {
    partySearchRequestRef.current += 1;
    partySearchBaseStateRef.current = null;
    setLedgerSearchOptions([]);
    setLedgerSearchQuery('');

    if (!accessToken || !companyId) {
      setLedgerOptions([]);
      partySourcePagesRef.current = {};
      setPartySourcePages({});
      return undefined;
    }

    let mounted = true;
    const requestId = partySearchRequestRef.current;
    setOptionsLoading(true);
    setOptionsError('');

    const loadingPages = {};
    partySources.forEach((source) => {
      loadingPages[source] = { nextPage: 1, hasMore: false, loading: true, error: '', q: '' };
    });
    partySourcePagesRef.current = loadingPages;
    setPartySourcePages(loadingPages);

    const loadInitialParties = async () => {
      const results = await Promise.all(
        partySources.map(async (source) => {
          try {
            const response = await fetchPartySource(source, {
              page: 1,
              limit: LEDGER_PAGE_SIZE,
              q: '',
            });
            return { source, items: extractPartySource(source, response), error: '' };
          } catch (error) {
            return {
              source,
              items: [],
              error: error instanceof Error ? error.message : 'Unable to load parties.',
            };
          }
        }),
      );

      if (!mounted || partySearchRequestRef.current !== requestId) return;

      const nextPages = {};
      let combined = [];
      let firstError = '';
      results.forEach(({ source, items, error }) => {
        if (error) {
          nextPages[source] = { nextPage: 1, hasMore: false, loading: false, error, q: '' };
          if (!firstError) firstError = error;
          return;
        }
        combined = combined.concat(items);
        nextPages[source] = {
          nextPage: 2,
          hasMore: items.length >= LEDGER_PAGE_SIZE,
          loading: false,
          error: '',
          q: '',
        };
      });

      partySourcePagesRef.current = nextPages;
      setPartySourcePages(nextPages);
      setLedgerOptions(combined.filter((entry) => getPartyName(entry)));
      if (firstError) setOptionsError(firstError);
      setOptionsLoading(false);
    };

    loadInitialParties();

    return () => {
      mounted = false;
    };
  }, [accessToken, companyId, documentType]);

  const selectedParty = useMemo(
    () =>
      ledgerOptions.find(
        (party) =>
          getDisplayName(party, ['partyName', 'name', 'customerName', 'ledgerName', 'displayName']) ===
          form.partyName,
      ),
    [form.partyName, ledgerOptions],
  );

  const selectedLedger = useMemo(
    () =>
      ledgerOptions.find(
        (ledger) =>
          getDisplayName(ledger, ['ledgerName', 'name', 'displayName', 'partyName']) ===
          form.ledger,
      ),
    [form.ledger, ledgerOptions],
  );

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (submitRequestRef.current) return;

    const formElement = event.currentTarget;
    const formValues = Object.fromEntries(new FormData(formElement).entries());
    const advancedSettings = Object.fromEntries(
      advancedVoucherFieldNames.map((fieldName) => [fieldName, formValues[fieldName] || '']),
    );

    setSubmitMessage('');
    setSubmitError('');
    setShowSuccessAnimation(false);

    if (!accessToken || !companyId) {
      setSubmitError(`Please select a company before creating a ${documentType.toLowerCase()}.`);
      return;
    }

    const amount = Number(form.amount);

    if (!form.ledger || !form.date || !form.transactionType) {
      setSubmitError('Select a party, date and transaction type before submitting.');
      return;
    }

    if (companyDataYear.loading) {
      setSubmitError('Wait for the company data year to finish loading.');
      return;
    }

    if (
      companyDataYear.error ||
      !companyDataYear.startDate ||
      !companyDataYear.endDate
    ) {
      setSubmitError(
        `Unable to validate the voucher date: ${
          companyDataYear.error || 'Company data-year dates are unavailable.'
        }`,
      );
      return;
    }

    if (
      !isDateWithinCompanyDataYear(
        form.date,
        companyDataYear.startDate,
        companyDataYear.endDate,
      )
    ) {
      setSubmitError(
        `Select a date between ${companyDataYear.startDate} and ${companyDataYear.endDate}, inclusive.`,
      );
      return;
    }

    if (!Number.isFinite(amount) || amount <= 0) {
      setSubmitError('Amount must be greater than 0.');
      return;
    }

    const command = {
      type: 'CREATE_VOUCHER',
      payload: {
        voucherType,
        voucherNumber: form.voucherNumber,
        partyLedger:
          getDisplayName(selectedParty, ['ledgerName', 'partyLedger', 'partyName', 'name', 'displayName']) ||
          form.partyName,
        ledgerType: getDisplayName(selectedParty, ['ledgerType', 'ledger_type', 'type']),
        date: form.date,
        transactionType: form.transactionType,
        ledger: form.ledger,
        amount,
        advancedSettings,
        ...advancedSettings,
        narration: form.narration,
      },
    };

    submitRequestRef.current = true;
    setIsSubmitting(true);
    submitCooldownTimerRef.current = window.setTimeout(() => {
      setIsSubmitting(false);
      submitCooldownTimerRef.current = null;
    }, 2000);

    try {
      formElement.reset();
      resetForm();
      setSubmitMessage('');
     
await postCompanyCommand(accessToken, companyId, command);

setSubmitError("");
setSubmitMessage(`${documentType} voucher created successfully!`);
setShowSuccessAnimation(true);

if (successTimerRef.current) {
  window.clearTimeout(successTimerRef.current);
}

successTimerRef.current = window.setTimeout(() => {
  setShowSuccessAnimation(false);
  setSubmitMessage("");
}, 5000);

    } catch (error) {
      console.error(`${documentType} creation failed:`, error);
      setShowSuccessAnimation(false);
      setSubmitError(
        error?.response?.data?.message ||
          error?.response?.data?.error ||
          error?.message ||
          `Unable to create ${documentType.toLowerCase()}.`,
      );
    } finally {
      submitRequestRef.current = false;
    }
  };

  const handleViewStatus = () => {
    let path = '/';

    if (documentType === 'Receipt') {
      path = '/my-receipts';
    } else if (documentType === 'Payment') {
      path = '/my-payments';
    }

    window.history.pushState({}, '', path);
    window.dispatchEvent(new PopStateEvent('popstate'));
  };

  return {
    accessToken,
    companyId,
    companyDataYear,
    companyBanks,
    bankSearchOptions,
    banksLoading,
    bankSearchLoading,
    bankSearchError,
    searchBanks,
    voucherTypes,
    voucherType,
    voucherTypesLoading,
    voucherTypesError,
    ledgerOptions,
    ledgerSearchOptions,
    ledgerSearchQuery,
    ledgerPage,
    searchLedgers,
    closingBalance,
    closingBalanceLoading,
    closingBalanceError,
    optionsLoading,
    optionsError,
    form,
    setForm,
    updateField,
    resetForm,
    isSubmitting,
    showSuccessAnimation,
    submitMessage,
    submitError,
    loadMoreLedgers,
    fetchClosingBalance,
    setClosingBalance,
    closingBalanceEditedRef,
    handleSubmit,
    handleViewStatus,
    selectedParty,
    selectedLedger,
    setVoucherType,
  };
}
