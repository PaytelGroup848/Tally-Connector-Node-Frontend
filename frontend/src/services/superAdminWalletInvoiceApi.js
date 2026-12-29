const API_BASE_URL = (
  import.meta.env.VITE_API_URL ||
  import.meta.env.BaseUrl ||
  "https://connector.cloudata.in/api"
).replace(/\/$/, "");

function authHeaders(accessToken, withBody = false) {
  const headers = { Authorization: `Bearer ${accessToken}` };

  if (withBody) {
    headers["Content-Type"] = "application/json";
  }

  return headers;
}

async function parseResponse(res, fallbackMessage) {
  const payload = await res.json().catch(() => ({}));

  if (!res.ok || payload?.success === false) {
    const error = new Error(payload?.message || fallbackMessage);
    error.code = payload?.code || null;
    error.errors = payload?.errors || null;
    throw error;
  }

  return payload;
}

function normalizePagination(data, page, limit) {
  return {
    items: Array.isArray(data?.records) ? data.records : [],
    total: Number(data?.totalRecords) || 0,
    page: Number(data?.currentPage) || page,
    limit: Number(data?.pageSize) || limit,
    totalPages: Number(data?.totalPages) || 0,
  };
}

/**
 * Wallet top-up GST invoices across all organizations (server-side paginated).
 * filters: { organizationId?, billingPeriod?, month?, year?, status?, q?, sort?, page?, limit? }
 */
export async function fetchWalletInvoices(accessToken, filters = {}) {
  const {
    organizationId,
    billingPeriod,
    month,
    year,
    status,
    q,
    sort,
    page = 1,
    limit = 10,
  } = filters;

  const params = new URLSearchParams();
  if (organizationId) params.set("organizationId", organizationId);
  if (billingPeriod) params.set("billingPeriod", billingPeriod);
  if (month) params.set("month", String(month));
  if (year) params.set("year", String(year));
  if (status) params.set("status", status);
  if (q) params.set("q", q);
  if (sort) params.set("sort", sort);
  params.set("page", String(page));
  params.set("limit", String(limit));

  const res = await fetch(`${API_BASE_URL}/super-admin/wallet-invoices?${params}`, {
    headers: authHeaders(accessToken),
  });

  const payload = await parseResponse(res, "Failed to fetch wallet invoices");
  return normalizePagination(payload?.data, page, limit);
}

export async function fetchWalletInvoiceDetails(accessToken, invoiceId) {
  const res = await fetch(
    `${API_BASE_URL}/super-admin/wallet-invoices/${encodeURIComponent(invoiceId)}`,
    { headers: authHeaders(accessToken) },
  );

  const payload = await parseResponse(res, "Failed to fetch wallet invoice");
  return payload?.data || null;
}

export async function fetchWalletInvoiceTransactions(accessToken, invoiceId) {
  const res = await fetch(
    `${API_BASE_URL}/super-admin/wallet-invoices/${encodeURIComponent(invoiceId)}/transactions`,
    { headers: authHeaders(accessToken) },
  );

  const payload = await parseResponse(res, "Failed to fetch invoice transactions");
  return Array.isArray(payload?.data?.records) ? payload.data.records : [];
}

export async function downloadWalletInvoicePdf(accessToken, invoiceId, invoiceNumber) {
  const res = await fetch(
    `${API_BASE_URL}/super-admin/wallet-invoices/${encodeURIComponent(invoiceId)}/download`,
    { headers: authHeaders(accessToken) },
  );

  if (!res.ok) {
    const payload = await res.json().catch(() => ({}));
    throw new Error(payload?.message || "Failed to download invoice");
  }

  const blob = await res.blob();
  const url = window.URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `${(invoiceNumber || "wallet-invoice").replace(/\//g, "_")}.pdf`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.URL.revokeObjectURL(url);
}

/**
 * Organization wallet purchase ledger for drill-down.
 */
export async function fetchOrganizationWalletLedger(accessToken, organizationId, filters = {}) {
  const { page = 1, limit = 10 } = filters;
  const params = new URLSearchParams({ page: String(page), limit: String(limit) });

  const res = await fetch(
    `${API_BASE_URL}/super-admin/wallet-organizations/${encodeURIComponent(organizationId)}/ledger?${params}`,
    { headers: authHeaders(accessToken) },
  );

  const payload = await parseResponse(res, "Failed to fetch organization ledger");
  return payload?.data || null;
}

/**
 * Manually run monthly invoice generation (idempotent).
 */
export async function generateWalletInvoices(accessToken, payloadBody = {}) {
  const res = await fetch(`${API_BASE_URL}/super-admin/wallet-invoices/generate`, {
    method: "POST",
    headers: authHeaders(accessToken, true),
    body: JSON.stringify(payloadBody),
  });

  const payload = await parseResponse(res, "Failed to generate wallet invoices");
  return payload?.data || null;
}

export async function retryWalletInvoice(accessToken, invoiceId) {
  const res = await fetch(
    `${API_BASE_URL}/super-admin/wallet-invoices/${encodeURIComponent(invoiceId)}/retry`,
    { method: "POST", headers: authHeaders(accessToken) },
  );

  const payload = await parseResponse(res, "Failed to retry wallet invoice");
  return payload?.data || null;
}

export async function fetchWalletGstConfig(accessToken) {
  const res = await fetch(`${API_BASE_URL}/super-admin/wallet/gst-config`, {
    headers: authHeaders(accessToken),
  });

  const payload = await parseResponse(res, "Failed to fetch GST config");
  return payload?.data || null;
}

export async function updateWalletGstConfig(accessToken, payloadBody) {
  const res = await fetch(`${API_BASE_URL}/super-admin/wallet/gst-config`, {
    method: "PUT",
    headers: authHeaders(accessToken, true),
    body: JSON.stringify(payloadBody),
  });

  const payload = await parseResponse(res, "Failed to update GST config");
  return payload?.data || null;
}
