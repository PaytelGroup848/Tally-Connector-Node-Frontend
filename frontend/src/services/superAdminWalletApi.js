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
 * Aggregate wallet statistics for the SuperAdmin dashboard.
 */
export async function fetchWalletStats(accessToken, signal) {
  const res = await fetch(`${API_BASE_URL}/super-admin/wallet/stats`, {
    headers: authHeaders(accessToken),
    signal,
  });

  const payload = await parseResponse(res, "Failed to fetch wallet statistics");
  return payload?.data || null;
}

/**
 * All top-up requests across organizations (server-side paginated + filters).
 * filters: { status?, organizationId?, from?, to?, minAmount?, maxAmount?, utr?, requestId?, q?, page?, limit? }
 */
export async function fetchAllTopupRequests(accessToken, filters = {}) {
  const {
    status,
    organizationId,
    from,
    to,
    minAmount,
    maxAmount,
    utr,
    requestId,
    q,
    page = 1,
    limit = 10,
  } = filters;

  const params = new URLSearchParams();

  if (status) params.set("status", status);
  if (organizationId) params.set("organizationId", organizationId);
  if (from) params.set("from", from);
  if (to) params.set("to", to);
  if (minAmount) params.set("minAmount", String(minAmount));
  if (maxAmount) params.set("maxAmount", String(maxAmount));
  if (utr) params.set("utr", utr);
  if (requestId) params.set("requestId", requestId);
  if (q) params.set("q", q);
  params.set("page", String(page));
  params.set("limit", String(limit));

  const res = await fetch(
    `${API_BASE_URL}/super-admin/wallet/topup-requests?${params}`,
    { headers: authHeaders(accessToken) },
  );

  const payload = await parseResponse(res, "Failed to fetch top-up requests");
  return normalizePagination(payload?.data, page, limit);
}

export async function fetchTopupRequestDetails(accessToken, id) {
  const res = await fetch(
    `${API_BASE_URL}/super-admin/wallet/topup-requests/${encodeURIComponent(id)}`,
    { headers: authHeaders(accessToken) },
  );

  const payload = await parseResponse(res, "Failed to fetch request details");
  return payload?.data || null;
}

export async function approveTopupRequest(accessToken, id) {
  const res = await fetch(
    `${API_BASE_URL}/super-admin/wallet/topup-requests/${encodeURIComponent(id)}/approve`,
    { method: "POST", headers: authHeaders(accessToken) },
  );

  return parseResponse(res, "Failed to approve top-up request");
}

export async function rejectTopupRequest(accessToken, id, reason) {
  const res = await fetch(
    `${API_BASE_URL}/super-admin/wallet/topup-requests/${encodeURIComponent(id)}/reject`,
    {
      method: "POST",
      headers: authHeaders(accessToken, true),
      body: JSON.stringify({ reason }),
    },
  );

  return parseResponse(res, "Failed to reject top-up request");
}

/**
 * Organization wallets list (server-side paginated + search).
 */
export async function fetchOrganizationWallets(accessToken, filters = {}) {
  const { q, page = 1, limit = 10 } = filters;
  const params = new URLSearchParams();

  if (q) params.set("q", q);
  params.set("page", String(page));
  params.set("limit", String(limit));

  const res = await fetch(
    `${API_BASE_URL}/super-admin/wallet/organizations?${params}`,
    { headers: authHeaders(accessToken) },
  );

  const payload = await parseResponse(res, "Failed to fetch organization wallets");
  return normalizePagination(payload?.data, page, limit);
}

export async function fetchOrganizationWallet(accessToken, organizationId) {
  const res = await fetch(
    `${API_BASE_URL}/super-admin/wallet/organizations/${encodeURIComponent(organizationId)}`,
    { headers: authHeaders(accessToken) },
  );

  const payload = await parseResponse(res, "Failed to fetch organization wallet");
  return payload?.data || null;
}

export async function fetchOrganizationTransactions(accessToken, organizationId, filters = {}) {
  const { type, service, from, to, page = 1, limit = 10 } = filters;
  const params = new URLSearchParams();

  if (type) params.set("type", type);
  if (service) params.set("service", service);
  if (from) params.set("from", from);
  if (to) params.set("to", to);
  params.set("page", String(page));
  params.set("limit", String(limit));

  const res = await fetch(
    `${API_BASE_URL}/super-admin/wallet/organizations/${encodeURIComponent(organizationId)}/transactions?${params}`,
    { headers: authHeaders(accessToken) },
  );

  const payload = await parseResponse(res, "Failed to fetch transactions");
  return normalizePagination(payload?.data, page, limit);
}

/**
 * Manual wallet adjustment (credit / debit) for an organization.
 */
export async function adjustWallet(accessToken, payload) {
  const res = await fetch(`${API_BASE_URL}/super-admin/wallet/adjust`, {
    method: "POST",
    headers: authHeaders(accessToken, true),
    body: JSON.stringify(payload),
  });

  return parseResponse(res, "Failed to adjust wallet");
}
