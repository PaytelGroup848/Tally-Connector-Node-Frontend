import { API_BASE_URL } from "./companiesApi/client";

async function request(companyId, path, accessToken, { method = "GET", body } = {}) {
  if (!companyId) throw new Error("Company ID is required");
  if (!accessToken) throw new Error("Your session has expired. Please sign in again.");

  const response = await fetch(
    `${API_BASE_URL}/companies/${encodeURIComponent(companyId)}/receivable-reminders${path}`,
    {
      method,
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${accessToken}`,
      },
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    },
  );
  const result = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(result?.message || "Receivables reminder request failed");
  }
  return result?.data ?? result;
}

export const fetchReceivableReminderSettings = (companyId, accessToken) =>
  request(companyId, "/settings", accessToken);

export const saveReceivableReminderSettings = (
  companyId,
  accessToken,
  settings,
) =>
  request(companyId, "/settings", accessToken, {
    method: "PUT",
    body: settings,
  });

export const setAllReceivableRemindersPaused = (
  companyId,
  accessToken,
  globallyPaused,
) =>
  request(companyId, "/global-pause", accessToken, {
    method: "POST",
    body: { globallyPaused },
  });

export const fetchReceivablePartyReminderStatuses = (
  companyId,
  accessToken,
  partyIds,
) => {
  const params = new URLSearchParams({ partyIds: partyIds.join(",") });
  return request(companyId, `/parties?${params.toString()}`, accessToken);
};

export const setReceivablePartyReminderEnabled = (
  companyId,
  accessToken,
  partyId,
  enabled,
) =>
  request(companyId, `/parties/${encodeURIComponent(partyId)}`, accessToken, {
    method: "PUT",
    body: { enabled },
  });

export const fetchReceivableReminderHistory = (
  companyId,
  accessToken,
  { page = 1, limit = 20 } = {},
) => {
  const params = new URLSearchParams({ page: String(page), limit: String(limit) });
  return request(companyId, `/history?${params.toString()}`, accessToken);
};

export const fetchReceivablePartyReminderHistory = (
  companyId,
  accessToken,
  partyId,
  { page = 1, limit = 20 } = {},
) => {
  const params = new URLSearchParams({ page: String(page), limit: String(limit) });
  return request(
    companyId,
    `/parties/${encodeURIComponent(partyId)}/history?${params.toString()}`,
    accessToken,
  );
};

export const sendAiSensyTestMessage = (companyId, accessToken, destination) =>
  request(companyId, "/test", accessToken, {
    method: "POST",
    body: { destination },
  });
