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

  if (!res.ok) {
    throw new Error(payload?.message || fallbackMessage);
  }

  return payload;
}

/**
 * Failed (syncStatus = FAILED) entities list — Party/Item/Voucher.
 * Server-side paginated + searchable.
 * filters: { search?, page?, limit? }
 */
export async function fetchSyncErrors(accessToken, companyId, filters = {}) {
  const params = new URLSearchParams();

  const { search, page = 1, limit = 20 } = filters;

  if (search) {
    params.set("search", search);
  }

  params.set("page", String(page));
  params.set("limit", String(limit));

  const res = await fetch(
    `${API_BASE_URL}/companies/${companyId}/sync-errors?${params}`,
    { headers: authHeaders(accessToken) },
  );

  const payload = await parseResponse(res, "Failed to fetch sync errors");
  const data = payload?.data || {};

  return {
    items: Array.isArray(data.items) ? data.items : [],
    total: Number(data.total) || 0,
    page: Number(data.page) || page,
    limit: Number(data.limit) || limit,
    totalPages: Number(data.totalPages) || 0,
  };
}

/**
 * Combined list of all entities with their syncStatus.
 * filters: { status?, search?, entityType?, page?, limit? }
 */
export async function fetchAllEntries(accessToken, companyId, filters = {}) {
  const params = new URLSearchParams();

  const { status, search, entityType, page = 1, limit = 20 } = filters;

  if (status) {
    params.set("status", Array.isArray(status) ? status.join(",") : status);
  }

  if (search) {
    params.set("search", search);
  }

  if (entityType) {
    params.set("entityType", entityType);
  }

  params.set("page", String(page));
  params.set("limit", String(limit));

  const query = params.toString();

  const res = await fetch(
    `${API_BASE_URL}/companies/${companyId}/all-entries${query ? `?${query}` : ""}`,
    { headers: authHeaders(accessToken) },
  );

  const payload = await parseResponse(res, "Failed to fetch entries");
  const data = payload?.data || {};

  return {
    items: Array.isArray(data.items) ? data.items : [],
    total: Number(data.total) || 0,
    page: Number(data.page) || page,
    limit: Number(data.limit) || limit,
    totalPages: Number(data.totalPages) || 0,
  };
}

/**
 * Resend an entity to Tally with the (optionally edited) payload.
 */
export async function resendEntity(
  accessToken,
  companyId,
  entityType,
  entityId,
  payload,
) {
  const res = await fetch(
    `${API_BASE_URL}/companies/${companyId}/sync-errors/${entityType}/${entityId}/resend`,
    {
      method: "PUT",
      headers: authHeaders(accessToken, true),
      body: JSON.stringify({ payload: payload || {} }),
    },
  );

  const data = await parseResponse(res, "Failed to resend the entity");

  return data?.data || null;
}
