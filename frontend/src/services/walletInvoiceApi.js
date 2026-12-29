import useAuthStore from "../store/authStore";

const API_BASE =
  import.meta.env.VITE_API_BASE_URL ||
  import.meta.env.VITE_API_URL ||
  "https://connector.cloudata.in/api";

const authHeaders = () => {
  const token = useAuthStore.getState().accessToken;
  return {
    "Content-Type": "application/json",
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
};

const handleResponse = async (res) => {
  if (res.status === 401) {
    try {
      await useAuthStore.getState().logout();
    } catch (_) {}
    throw new Error("Session expired. Please login again.");
  }

  const data = await res.json().catch(() => ({}));

  if (!res.ok) {
    throw new Error(data?.message || `Request failed (${res.status})`);
  }

  return data;
};

// -------- Monthly consolidated wallet top-up invoices (organization scoped) --------
export const fetchWalletInvoices = async ({ page = 1, limit = 10, q = "" } = {}) => {
  const params = new URLSearchParams({ page, limit });
  if (q) params.set("q", q);

  const res = await fetch(`${API_BASE}/wallet/invoices?${params}`, {
    method: "GET",
    headers: authHeaders(),
  });

  const data = await handleResponse(res);
  const payload = data?.data || {};
  return {
    items: Array.isArray(payload.items) ? payload.items : [],
    total: Number(payload.total) || 0,
    page: Number(payload.page) || page,
    limit: Number(payload.limit) || limit,
  };
};

export const fetchWalletInvoicePendingSummary = async () => {
  const res = await fetch(`${API_BASE}/wallet/invoices/pending-summary`, {
    method: "GET",
    headers: authHeaders(),
  });

  const data = await handleResponse(res);
  return data?.data || null;
};

export const fetchWalletInvoiceById = async (invoiceId) => {
  const res = await fetch(`${API_BASE}/wallet/invoices/${invoiceId}`, {
    method: "GET",
    headers: authHeaders(),
  });

  const data = await handleResponse(res);
  return data?.data?.invoice || null;
};

// -------- PDF Download (never regenerated once issued — served from stored reference) --------
export const downloadWalletInvoicePdf = async (invoiceId, invoiceNumber) => {
  const res = await fetch(`${API_BASE}/wallet/invoices/${invoiceId}/download`, {
    method: "GET",
    headers: authHeaders(),
  });

  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    throw new Error(data?.message || "Failed to download invoice");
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
};
