import { useCallback, useEffect, useRef, useState } from "react";
import { Loader2, RefreshCw, X } from "lucide-react";
import useAuthStore from "../../store/authStore";
import { fetchCommandStatus } from "../../services/companiesApi";
import SyncStatusBadge from "./SyncStatusBadge";

const POLL_INTERVAL = 4000;
const POLLABLE_STATUSES = ["PENDING", "SENT"];

const ACRONYMS = {
  id: "ID",
  guid: "GUID",
  gst: "GST",
  gstin: "GSTIN",
  pan: "PAN",
  hsn: "HSN",
  qty: "Qty",
  amt: "Amount",
  url: "URL",
  api: "API",
  igst: "IGST",
  cgst: "CGST",
  sgst: "SGST",
  utc: "UTC",
};

function toBadgeStatus(status) {
  const key = String(status || "")
    .trim()
    .toUpperCase();
  if (key === "DONE" || key === "SUCCESS") return "SYNCED";
  return key;
}

function formatDateTime(value) {
  if (!value) return "—";

  try {
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return "—";

    return date.toLocaleString("en-IN", {
      timeZone: "Asia/Kolkata",
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return "—";
  }
}

function formatJson(value) {
  if (value === null || value === undefined) return "—";
  try {
    return JSON.stringify(value, null, 2);
  } catch {
    return String(value);
  }
}

/* ---------- Key-Value helpers ---------- */

// "ledgerName" / "ledger_name" / "ledger-name" -> "Ledger Name"
function humanizeKey(key) {
  const text = String(key)
    .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
    .replace(/[_-]+/g, " ")
    .trim();

  if (!text) return String(key);

  return text
    .split(/\s+/)
    .map((word) => {
      const lower = word.toLowerCase();
      if (ACRONYMS[lower]) return ACRONYMS[lower];
      return lower.charAt(0).toUpperCase() + lower.slice(1);
    })
    .join(" ");
}

const ISO_DATE_REGEX = /^\d{4}-\d{2}-\d{2}([T\s]\d{2}:\d{2}.*)?$/;

function formatPrimitive(value) {
  if (value === null || value === undefined || value === "") return "—";
  if (typeof value === "boolean") return value ? "Yes" : "No";
  if (typeof value === "number") {
    return Number.isFinite(value) ? value.toLocaleString("en-IN") : "—";
  }
  if (typeof value === "string" && ISO_DATE_REGEX.test(value)) {
    const formatted = formatDateTime(value);
    return formatted === "—" ? value : formatted;
  }
  return String(value);
}

function isPrimitive(value) {
  return value === null || typeof value !== "object";
}

// JSON string aaye to parse kar lo, warna as-is.
function normalizeData(value) {
  if (typeof value !== "string") return value;
  const trimmed = value.trim();
  if (trimmed.startsWith("{") || trimmed.startsWith("[")) {
    try {
      return JSON.parse(trimmed);
    } catch {
      return value;
    }
  }
  return value;
}

function KeyValueView({ data, depth = 0 }) {
  // Primitive / text
  if (isPrimitive(data)) {
    const text = formatPrimitive(data);
    const isLong = typeof data === "string" && data.length > 80;

    return (
      <div
        className={`text-sm text-slate-700 ${
          isLong ? "whitespace-pre-wrap break-words" : "break-words"
        }`}
      >
        {text}
      </div>
    );
  }

  // Array
  if (Array.isArray(data)) {
    if (data.length === 0) {
      return <div className="text-sm text-slate-400">—</div>;
    }

    // Simple list: chips
    if (data.every(isPrimitive)) {
      return (
        <div className="flex flex-wrap gap-1.5">
          {data.map((item, index) => (
            <span
              key={index}
              className="rounded-md bg-slate-100 px-2 py-0.5 text-xs text-slate-700"
            >
              {formatPrimitive(item)}
            </span>
          ))}
        </div>
      );
    }

    // List of objects: numbered cards
    return (
      <div className="space-y-2">
        {data.map((item, index) => (
          <div
            key={index}
            className="rounded-lg border border-slate-200 bg-slate-50/60 p-3"
          >
            <div className="mb-2 text-[11px] font-semibold uppercase text-slate-400">
              Item {index + 1}
            </div>
            <KeyValueView data={item} depth={depth + 1} />
          </div>
        ))}
      </div>
    );
  }

  // Object
  const entries = Object.entries(data);
  if (entries.length === 0) {
    return <div className="text-sm text-slate-400">—</div>;
  }

  const simpleEntries = entries.filter(([, v]) => isPrimitive(v));
  const nestedEntries = entries.filter(([, v]) => !isPrimitive(v));

  return (
    <div className="space-y-3">
      {simpleEntries.length > 0 ? (
        <div className="grid grid-cols-1 gap-x-4 gap-y-3 sm:grid-cols-2">
          {simpleEntries.map(([key, value]) => {
            const isLong = typeof value === "string" && value.length > 60;
            return (
              <div key={key} className={isLong ? "sm:col-span-2" : ""}>
                <span className="block text-[11px] font-medium uppercase text-slate-400">
                  {humanizeKey(key)}
                </span>
                <div className="mt-1">
                  <KeyValueView data={value} depth={depth + 1} />
                </div>
              </div>
            );
          })}
        </div>
      ) : null}

      {nestedEntries.map(([key, value]) => (
        <div key={key} className="border-l-2 border-slate-200 pl-3">
          <span className="mb-2 block text-xs font-semibold text-slate-600">
            {humanizeKey(key)}
          </span>
          <KeyValueView data={value} depth={depth + 1} />
        </div>
      ))}
    </div>
  );
}

function DataSection({ title, value, defaultOpen = true }) {
  const data = normalizeData(value);
  const isEmpty =
    data === null ||
    data === undefined ||
    data === "" ||
    (typeof data === "object" && Object.keys(data).length === 0);

  return (
    <details
      className="rounded-lg border border-slate-200"
      open={defaultOpen && !isEmpty}
    >
      <summary className="cursor-pointer px-3 py-2 text-xs font-semibold text-slate-600">
        {title}
      </summary>

      <div className="max-h-72 overflow-auto border-t border-slate-200 px-3 py-3">
        {isEmpty ? (
          <div className="text-sm text-slate-400">No data available.</div>
        ) : (
          <KeyValueView data={data} />
        )}

        {!isEmpty && typeof data === "object" ? (
          <details className="mt-4 rounded-md border border-dashed border-slate-200">
            <summary className="cursor-pointer px-2 py-1 text-[11px] font-medium text-slate-400">
              Raw JSON (for developers)
            </summary>
            <pre className="max-h-48 overflow-auto bg-slate-50 px-2 py-2 text-[11px] leading-relaxed text-slate-600">
              {formatJson(data)}
            </pre>
          </details>
        ) : null}
      </div>
    </details>
  );
}

export default function CommandStatusModal({
  open,
  commandId,
  title = "Command Status",
  subtitle = "",
  onClose,
}) {
  const accessToken = useAuthStore((state) => state.accessToken);
  const [command, setCommand] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");
  const timerRef = useRef(null);

  const load = useCallback(async () => {
    if (!accessToken || !commandId) return;

    setIsLoading(true);
    setError("");

    try {
      const response = await fetchCommandStatus(accessToken, commandId);
      setCommand(response?.data?.command || null);
    } catch (err) {
      setError(err?.message || "Unable to load command status.");
    } finally {
      setIsLoading(false);
    }
  }, [accessToken, commandId]);

  // Initial load + reset jab modal khule ya commandId badle.
  useEffect(() => {
    if (!open || !commandId) return undefined;

    setCommand(null);
    setError("");
    load();

    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, [open, commandId, load]);

  // Poll jab tak command PENDING/SENT hai.
  useEffect(() => {
    if (!open || !command) return undefined;

    const status = String(command.status || "")
      .trim()
      .toUpperCase();
    if (!POLLABLE_STATUSES.includes(status)) return undefined;

    timerRef.current = setTimeout(() => {
      load();
    }, POLL_INTERVAL);

    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, [open, command, load]);

  if (!open) return null;

  const badgeStatus = toBadgeStatus(command?.status);

  return (
    <div className="fixed inset-0 z-9999 flex items-center justify-center bg-slate-900/50 px-4 py-6">
      <div className="w-full max-w-2xl overflow-hidden rounded-xl border border-slate-200 bg-white shadow-2xl">
        {/* HEADER */}
        <div className="flex items-start justify-between gap-4 border-b border-slate-200 px-5 py-4">
          <div>
            <h2 className="text-base font-semibold text-slate-800">{title}</h2>
            <div className="mt-1 flex items-center gap-2">
              <span className="text-xs text-slate-500">
                {subtitle || "Command tracking"}
              </span>
              {badgeStatus ? (
                <SyncStatusBadge status={badgeStatus} size="sm" />
              ) : null}
            </div>
          </div>

          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={load}
              disabled={isLoading}
              className="flex h-8 w-8 items-center justify-center rounded-full text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 disabled:cursor-wait disabled:opacity-60"
              aria-label="Refresh status"
            >
              <RefreshCw
                className={`h-4 w-4 ${isLoading ? "animate-spin" : ""}`}
              />
            </button>
            <button
              type="button"
              onClick={onClose}
              className="flex h-8 w-8 items-center justify-center rounded-full text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
              aria-label="Close"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* BODY */}
        <div className="max-h-[60vh] overflow-y-auto px-5 py-4">
          {isLoading && !command ? (
            <div className="flex min-h-[120px] items-center justify-center text-sm text-slate-500">
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              Loading command status...
            </div>
          ) : error ? (
            <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
              {error}
            </div>
          ) : !command ? (
            <div className="py-10 text-center text-sm text-slate-500">
              No command details found.
            </div>
          ) : (
            <div className="space-y-4">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <span className="block text-[11px] font-medium uppercase text-slate-400">
                    Status
                  </span>
                  <div className="mt-1">
                    <SyncStatusBadge status={badgeStatus} size="md" />
                  </div>
                </div>

                <div>
                  <span className="block text-[11px] font-medium uppercase text-slate-400">
                    Command Type
                  </span>
                  <div className="mt-1 text-sm text-slate-700">
                    {command.type ? humanizeKey(command.type) : "—"}
                  </div>
                </div>

                <div>
                  <span className="block text-[11px] font-medium uppercase text-slate-400">
                    Created
                  </span>
                  <div className="mt-1 text-sm text-slate-700">
                    {formatDateTime(command.createdAt)}
                  </div>
                </div>

                <div>
                  <span className="block text-[11px] font-medium uppercase text-slate-400">
                    Completed
                  </span>
                  <div className="mt-1 text-sm text-slate-700">
                    {formatDateTime(command.completedAt)}
                  </div>
                </div>

                <div className="sm:col-span-2">
                  <span className="block text-[11px] font-medium uppercase text-slate-400">
                    Command ID
                  </span>
                  <div className="mt-1 break-all font-mono text-xs text-slate-600">
                    {command.id || commandId}
                  </div>
                </div>
              </div>

              {command.errorMessage ? (
                <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
                  <span className="font-semibold">Tally error: </span>
                  <span className="whitespace-pre-wrap break-words">
                    {command.errorMessage}
                  </span>
                </div>
              ) : null}

              <DataSection title="(Sent Details)" value={command.payload} />
              <DataSection
                title="Result (Tally Response)"
                value={command.result}
              />
            </div>
          )}
        </div>

        {/* FOOTER */}
        <div className="flex items-center justify-end border-t border-slate-200 px-5 py-4">
          <button
            type="button"
            onClick={onClose}
            className="h-10 rounded-lg border border-slate-200 px-4 text-sm font-medium text-slate-600 transition hover:bg-slate-50"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
