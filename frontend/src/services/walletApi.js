const API_BASE_URL = (
  import.meta.env.VITE_API_URL ||
  import.meta.env.BaseUrl ||
  "http://localhost:5000/api"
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
 * Wallet overview: balance, totals and pending top-up summary.
 */
export async function fetchWalletOverview(accessToken, signal) {
  const res = await fetch(`${API_BASE_URL}/wallet/overview`, {
    headers: authHeaders(accessToken),
    signal,
  });

  const payload = await parseResponse(res, "Failed to fetch wallet overview");
  return payload?.data || null;
}

/**
 * Centralized wallet pricing (conversion rate, min/max top-up, service costs).
 */
export async function fetchWalletPricing(accessToken, signal) {
  const res = await fetch(`${API_BASE_URL}/wallet/pricing`, {
    headers: authHeaders(accessToken),
    signal,
  });

  const payload = await parseResponse(res, "Failed to fetch wallet pricing");
  return payload?.data || null;
}

/**
 * Submit a wallet top-up payment request (pending SuperAdmin verification).
 */
export async function createTopupRequest(accessToken, payloadBody) {
  const res = await fetch(`${API_BASE_URL}/wallet/topup`, {
    method: "POST",
    headers: authHeaders(accessToken, true),
    body: JSON.stringify(payloadBody),
  });

  const payload = await parseResponse(res, "Failed to submit top-up request");
  return payload?.data || null;
}

/**
 * Top-up requests list (server-side paginated + searchable).
 * filters: { status?, q?, page?, limit? }
 */
export async function fetchTopupRequests(accessToken, filters = {}) {
  const { status, q, page = 1, limit = 10 } = filters;
  const params = new URLSearchParams();

  if (status) params.set("status", status);
  if (q) params.set("q", q);
  params.set("page", String(page));
  params.set("limit", String(limit));

  const res = await fetch(`${API_BASE_URL}/wallet/topup-requests?${params}`, {
    headers: authHeaders(accessToken),
  });

  const payload = await parseResponse(res, "Failed to fetch top-up requests");
  return normalizePagination(payload?.data, page, limit);
}

/**
 * Wallet transaction history (server-side paginated).
 * filters: { type?, service?, page?, limit? }
 */
export async function fetchWalletTransactions(accessToken, filters = {}) {
  const { type, service, page = 1, limit = 10 } = filters;
  const params = new URLSearchParams();

  if (type) params.set("type", type);
  if (service) params.set("service", service);
  params.set("page", String(page));
  params.set("limit", String(limit));

  const res = await fetch(`${API_BASE_URL}/wallet/transactions?${params}`, {
    headers: authHeaders(accessToken),
  });

  const payload = await parseResponse(res, "Failed to fetch wallet transactions");
  return normalizePagination(payload?.data, page, limit);
}

/**
 * Single wallet transaction details.
 */
export async function fetchWalletTransactionDetails(accessToken, id) {
  const res = await fetch(
    `${API_BASE_URL}/wallet/transactions/${encodeURIComponent(id)}`,
    { headers: authHeaders(accessToken) },
  );

  const payload = await parseResponse(res, "Failed to fetch transaction details");
  return payload?.data || null;
}

/**
 * Company payment QR image (served by the backend) as an object URL.
 * The endpoint is authenticated, so it is fetched as a blob.
 */
export async function fetchPaymentQrObjectUrl(accessToken) {
  const res = await fetch(`${API_BASE_URL}/wallet/payment-qr`, {
    headers: authHeaders(accessToken),
  });

  if (!res.ok) {
    throw new Error("Failed to load payment QR code");
  }

  const blob = await res.blob();
  return URL.createObjectURL(blob);
}
