import { useEffect, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  Clock3,
  Loader2,
  Pause,
  Play,
  Send,
  X,
} from "lucide-react";
import {
  fetchReceivableReminderSettings,
  saveReceivableReminderSettings,
  sendAiSensyTestMessage,
  setAllReceivableRemindersPaused,
} from "../../services/receivableRemindersApi";

const initialSettings = {
  enabled: false,
  globallyPaused: false,
  frequency: "DAILY",
  weekday: 1,
  dayOfMonth: 1,
  time: "10:00",
  timezone: "Asia/Kolkata",
  threshold: "1",
  eligiblePartyCount: 0,
  nextScheduledAt: null,
  latestExecution: null,
};

const formatDate = (value, timezone) => {
  if (!value) return "Not scheduled";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Not scheduled";
  return new Intl.DateTimeFormat("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: timezone || "Asia/Kolkata",
  }).format(date);
};

function ReceivableReminderSettingsModal({
  isOpen,
  onClose,
  companyId,
  accessToken,
  onUpdated,
}) {
  const [settings, setSettings] = useState(initialSettings);
  const [isLoading, setIsLoading] = useState(false);
  const [settingsLoaded, setSettingsLoaded] = useState(false);
  const [settingsRequestVersion, setSettingsRequestVersion] = useState(0);
  const [operation, setOperation] = useState("");
  const [errorMessage, setErrorMessage] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [confirmationAction, setConfirmationAction] = useState("");
  const [testDestination, setTestDestination] = useState("");

  useEffect(() => {
    if (!isOpen || !companyId || !accessToken) return undefined;
    let active = true;
    setIsLoading(true);
    setSettingsLoaded(false);
    setErrorMessage("");

    fetchReceivableReminderSettings(companyId, accessToken)
      .then((result) => {
        if (!active) return;
        setSettings({
          ...initialSettings,
          ...result,
          threshold: String(result.threshold ?? initialSettings.threshold),
        });
        setSettingsLoaded(true);
      })
      .catch((error) => {
        if (active) setErrorMessage(error.message);
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [isOpen, companyId, accessToken, settingsRequestVersion]);

  if (!isOpen) return null;

  const updateSetting = (key, value) =>
    setSettings((current) => ({ ...current, [key]: value }));

  const handleSave = async (event) => {
    event.preventDefault();
    const threshold = Number(settings.threshold);
    if (!Number.isFinite(threshold) || threshold <= 0) {
      setErrorMessage(
        "Enter an outstanding balance threshold greater than zero.",
      );
      return;
    }

    setOperation("save");
    setErrorMessage("");
    setSuccessMessage("");
    try {
      const result = await saveReceivableReminderSettings(
        companyId,
        accessToken,
        {
          enabled: Boolean(settings.enabled),
          frequency: settings.frequency,
          weekday: Number(settings.weekday),
          dayOfMonth: Number(settings.dayOfMonth),
          time: settings.time,
          timezone: settings.timezone.trim(),
          threshold,
        },
      );
      setSettings((current) => ({
        ...current,
        ...result,
        threshold: String(result.threshold ?? threshold),
      }));
      setSuccessMessage("Reminder settings saved.");
      onUpdated?.();
    } catch (error) {
      setErrorMessage(error.message);
    } finally {
      setOperation("");
    }
  };

  const handleGlobalPause = async (globallyPaused) => {
    setOperation(globallyPaused ? "pause" : "resume");
    setErrorMessage("");
    setSuccessMessage("");
    try {
      const result = await setAllReceivableRemindersPaused(
        companyId,
        accessToken,
        globallyPaused,
      );
      setSettings((current) => ({ ...current, ...result }));
      setSuccessMessage(
        globallyPaused
          ? "All automated reminders are paused."
          : "The saved reminder schedule has resumed.",
      );
      setConfirmationAction("");
      onUpdated?.();
    } catch (error) {
      setErrorMessage(error.message);
    } finally {
      setOperation("");
    }
  };

  const handleTestMessage = async () => {
    setOperation("test");
    setErrorMessage("");
    setSuccessMessage("");
    try {
      const result = await sendAiSensyTestMessage(
        companyId,
        accessToken,
        testDestination,
      );
      setSuccessMessage(
        `Test message accepted by AiSensy (${result.submittedMessageId}).`,
      );
    } catch (error) {
      setErrorMessage(error.message);
    } finally {
      setOperation("");
    }
  };

  const latestExecution = settings.latestExecution;
  const executionStatus =
    latestExecution?.status ||
    settings.lastExecutionStatus ||
    "No executions yet";

  return (
    <div
      className="fixed inset-0 z-[9999] flex items-center justify-center bg-slate-950/45 p-3 sm:p-6"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !operation) onClose();
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="receivable-reminder-settings-title"
        className="relative max-h-[94vh] w-full max-w-3xl overflow-y-auto rounded-2xl bg-white shadow-2xl [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]"
      >
        <header className="sticky top-0 z-10 flex items-start justify-between border-b border-slate-100 bg-white px-5 py-4 sm:px-7">
          <div>
            <h2
              id="receivable-reminder-settings-title"
              className="text-lg font-semibold text-slate-900"
            >
              Reminder Settings
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Configure automated WhatsApp reminders for eligible receivables.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={Boolean(operation)}
            className="rounded-lg p-2 text-slate-500 transition hover:bg-slate-100 hover:text-slate-800 disabled:opacity-50"
            aria-label="Close reminder settings"
          >
            <X size={19} />
          </button>
        </header>

        <form onSubmit={handleSave} className="space-y-5 px-5 py-5 sm:px-7">
          {errorMessage && (
            <div className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2.5 text-sm text-red-700">
              <AlertCircle size={17} className="mt-0.5 shrink-0" />
              <span>{errorMessage}</span>
            </div>
          )}
          {successMessage && (
            <div className="flex items-start gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2.5 text-sm text-emerald-700">
              <CheckCircle2 size={17} className="mt-0.5 shrink-0" />
              <span>{successMessage}</span>
            </div>
          )}

          {isLoading ? (
            <div className="flex min-h-56 items-center justify-center gap-2 text-sm text-slate-500">
              <Loader2 size={18} className="animate-spin" />
              Loading saved reminder settings...
            </div>
          ) : !settingsLoaded ? (
            <div className="flex min-h-40 flex-col items-center justify-center gap-3 text-center">
              <p className="text-sm text-slate-600">
                Saved settings could not be loaded. Please retry before making
                changes.
              </p>
              <button
                type="button"
                onClick={() =>
                  setSettingsRequestVersion((version) => version + 1)
                }
                className="rounded-lg border border-slate-300 px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                Retry
              </button>
            </div>
          ) : (
            <>
              <div className="flex flex-col justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4 sm:flex-row sm:items-center">
                <div>
                  <div className="font-medium text-slate-900">
                    Enable automated reminders
                  </div>
                  <p className="mt-1 text-sm text-slate-500">
                    The backend scheduler sends reminders independently of this
                    page.
                  </p>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={Boolean(settings.enabled)}
                  onClick={() => updateSetting("enabled", !settings.enabled)}
                  className={`relative h-7 w-12 shrink-0 rounded-full transition ${
                    settings.enabled ? "bg-emerald-600" : "bg-slate-300"
                  }`}
                >
                  <span
                    className={`absolute top-1 h-5 w-5 rounded-full bg-white shadow transition ${
                      settings.enabled ? "left-6" : "left-1"
                    }`}
                  />
                </button>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <label className="space-y-1.5 text-sm font-medium text-slate-700">
                  Reminder frequency
                  <select
                    value={settings.frequency}
                    onChange={(event) =>
                      updateSetting("frequency", event.target.value)
                    }
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 font-normal outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100"
                  >
                    <option value="DAILY">Daily</option>
                    <option value="WEEKLY">Weekly</option>
                    <option value="MONTHLY">Monthly</option>
                  </select>
                </label>

                {settings.frequency === "WEEKLY" && (
                  <label className="space-y-1.5 text-sm font-medium text-slate-700">
                    Weekday
                    <select
                      value={settings.weekday}
                      onChange={(event) =>
                        updateSetting("weekday", event.target.value)
                      }
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 font-normal outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100"
                    >
                      {[
                        "Sunday",
                        "Monday",
                        "Tuesday",
                        "Wednesday",
                        "Thursday",
                        "Friday",
                        "Saturday",
                      ].map((day, index) => (
                        <option key={day} value={index}>
                          {day}
                        </option>
                      ))}
                    </select>
                  </label>
                )}

                {settings.frequency === "MONTHLY" && (
                  <label className="space-y-1.5 text-sm font-medium text-slate-700">
                    Day of month
                    <select
                      value={settings.dayOfMonth}
                      onChange={(event) =>
                        updateSetting("dayOfMonth", event.target.value)
                      }
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 font-normal outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100"
                    >
                      {Array.from({ length: 28 }, (_, index) => index + 1).map(
                        (day) => (
                          <option key={day} value={day}>
                            {day}
                          </option>
                        ),
                      )}
                    </select>
                  </label>
                )}

                <label className="space-y-1.5 text-sm font-medium text-slate-700">
                  Reminder time
                  <span className="relative block">
                    <Clock3
                      size={16}
                      className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                    />
                    <input
                      type="time"
                      required
                      value={settings.time}
                      onChange={(event) =>
                        updateSetting("time", event.target.value)
                      }
                      className="w-full rounded-lg border border-slate-300 bg-white py-2.5 pl-9 pr-3 font-normal outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100"
                    />
                  </span>
                </label>

                {/* <label className="space-y-1.5 text-sm font-medium text-slate-700">
                  Timezone
                  <input
                    required
                    value={settings.timezone}
                    onChange={(event) => updateSetting("timezone", event.target.value)}
                    placeholder="Asia/Kolkata"
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 font-normal outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100"
                  />
                </label> */}

                <label className="space-y-1.5 text-sm font-medium text-slate-700 sm:col-span-2">
                  Send reminders to parties with outstanding balance greater
                  than
                  <span className="relative mt-1.5 block">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500">
                      ₹
                    </span>
                    <input
                      type="number"
                      min="0.01"
                      step="0.01"
                      required
                      value={settings.threshold}
                      onChange={(event) =>
                        updateSetting("threshold", event.target.value)
                      }
                      className="w-full rounded-lg border border-slate-300 bg-white py-2.5 pl-8 pr-3 font-normal outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100"
                    />
                  </span>
                </label>
              </div>

              <div className="grid gap-3 rounded-xl border border-slate-200 p-4 sm:grid-cols-3">
                <div>
                  <div className="text-xs font-medium uppercase tracking-wide text-slate-500">
                    Eligible parties
                  </div>
                  <div className="mt-1 text-lg font-semibold text-slate-900">
                    {Number(settings.eligiblePartyCount || 0).toLocaleString(
                      "en-IN",
                    )}
                  </div>
                </div>
                <div>
                  <div className="text-xs font-medium uppercase tracking-wide text-slate-500">
                    Next scheduled execution
                  </div>
                  <div className="mt-1 text-sm font-medium text-slate-800">
                    {formatDate(settings.nextScheduledAt, settings.timezone)}
                  </div>
                </div>
                <div>
                  <div className="text-xs font-medium uppercase tracking-wide text-slate-500">
                    Last execution
                  </div>
                  <div className="mt-1 text-sm font-medium text-slate-800">
                    {executionStatus}
                  </div>
                  {latestExecution?.completedAt && (
                    <div className="mt-0.5 text-xs text-slate-500">
                      {formatDate(
                        latestExecution.completedAt,
                        settings.timezone,
                      )}
                    </div>
                  )}
                </div>
              </div>

              <div className="space-y-3 rounded-xl border border-slate-200 p-4">
                <div>
                  <div className="font-medium text-slate-900">
                    Organization-wide controls
                  </div>
                  <p className="mt-1 text-sm text-slate-500">
                    Pausing affects all company schedules in this organization
                    and preserves individual party preferences.
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    disabled={Boolean(operation) || settings.globallyPaused}
                    onClick={() => setConfirmationAction("PAUSE")}
                    className="inline-flex items-center gap-2 rounded-lg border border-amber-300 px-3 py-2 text-sm font-medium text-amber-800 hover:bg-amber-50 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <Pause size={15} />
                    Stop All Reminders
                  </button>
                  <button
                    type="button"
                    disabled={Boolean(operation) || !settings.globallyPaused}
                    onClick={() => setConfirmationAction("RESUME")}
                    className="inline-flex items-center gap-2 rounded-lg border border-emerald-300 px-3 py-2 text-sm font-medium text-emerald-800 hover:bg-emerald-50 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <Play size={15} />
                    Start All Reminders
                  </button>
                  {settings.globallyPaused && (
                    <span className="self-center text-sm font-medium text-amber-700">
                      Schedule paused
                    </span>
                  )}
                </div>
                {confirmationAction && (
                  <div className="flex flex-col justify-between gap-3 rounded-lg bg-amber-50 p-3 sm:flex-row sm:items-center">
                    <p className="text-sm text-amber-900">
                      {confirmationAction === "PAUSE"
                        ? "Pause scheduled reminders for this organization? Party preferences and saved schedules will remain unchanged."
                        : "Resume the saved schedule? Individually stopped parties will remain stopped."}
                    </p>
                    <div className="flex shrink-0 gap-2">
                      <button
                        type="button"
                        onClick={() => setConfirmationAction("")}
                        className="rounded-md px-3 py-1.5 text-sm text-slate-600 hover:bg-white"
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        disabled={Boolean(operation)}
                        onClick={() =>
                          handleGlobalPause(confirmationAction === "PAUSE")
                        }
                        className="rounded-md bg-amber-700 px-3 py-1.5 text-sm font-medium text-white hover:bg-amber-800 disabled:opacity-60"
                      >
                        {operation === "pause" || operation === "resume" ? (
                          <Loader2 size={15} className="animate-spin" />
                        ) : (
                          "Confirm"
                        )}
                      </button>
                    </div>
                  </div>
                )}
              </div>

              {/* <div className="flex flex-col gap-2 rounded-xl border border-slate-200 p-4 sm:flex-row sm:items-end">
                <label className="flex-1 space-y-1.5 text-sm font-medium text-slate-700">
                  Send a controlled test message
                  <input
                    type="tel"
                    value={testDestination}
                    onChange={(event) => setTestDestination(event.target.value)}
                    placeholder="+919953795677"
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 font-normal outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100"
                  />
                </label>
                <button
                  type="button"
                  disabled={Boolean(operation) || !testDestination.trim()}
                  onClick={handleTestMessage}
                  className="inline-flex h-10 items-center justify-center gap-2 rounded-lg border border-slate-300 px-3 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {operation === "test" ? (
                    <Loader2 size={16} className="animate-spin" />
                  ) : (
                    <Send size={15} />
                  )}
                  Test AiSensy
                </button>
              </div> */}
            </>
          )}

          <footer className="flex justify-end gap-2 border-t border-slate-100 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-slate-300 px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Close
            </button>
            <button
              type="submit"
              disabled={isLoading || !settingsLoaded || Boolean(operation)}
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {operation === "save" && (
                <Loader2 size={16} className="animate-spin" />
              )}
              Save Reminder Settings
            </button>
          </footer>
        </form>
      </section>
    </div>
  );
}

export default ReceivableReminderSettingsModal;
