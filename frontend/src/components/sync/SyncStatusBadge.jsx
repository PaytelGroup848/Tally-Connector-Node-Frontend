import {
  AlertCircle,
  CheckCircle2,
  Clock,
  Info,
  Loader2,
} from "lucide-react";

/**
 * syncStatus -> badge config.
 * Entity statuses: CTRLBOOKS_ONLY | PENDING | SYNCED | FAILED
 * (SENT command status ke liye bhi support hai -> "Processing").
 */
const STATUS_CONFIG = {
  CTRLBOOKS_ONLY: {
    label: "Draft",
    Icon: Info,
    badgeClass: "border-slate-200 bg-slate-100 text-slate-600",
    iconClass: "text-slate-500",
  },
  PENDING: {
    label: "Pending",
    Icon: Clock,
    badgeClass: "border-amber-200 bg-amber-50 text-amber-700",
    iconClass: "text-amber-500",
  },
  SENT: {
    label: "Processing",
    Icon: Loader2,
    badgeClass: "border-sky-200 bg-sky-50 text-sky-700",
    iconClass: "text-sky-500 animate-spin",
  },
  SYNCED: {
    label: "Synced",
    Icon: CheckCircle2,
    badgeClass: "border-emerald-200 bg-emerald-50 text-emerald-700",
    iconClass: "text-emerald-500",
  },
  FAILED: {
    label: "Failed",
    Icon: AlertCircle,
    badgeClass: "border-red-200 bg-red-50 text-red-700",
    iconClass: "text-red-500",
  },
};

const SIZE_CONFIG = {
  sm: {
    badge: "gap-1 px-2 py-0.5 text-[10px]",
    icon: "h-3 w-3",
  },
  md: {
    badge: "gap-1.5 px-2.5 py-1 text-xs",
    icon: "h-3.5 w-3.5",
  },
};

export default function SyncStatusBadge({
  status,
  size = "sm",
  showIcon = true,
  onClick,
  className = "",
  title,
}) {
  const key = String(status || "").trim().toUpperCase();
  const config = STATUS_CONFIG[key];

  // Unknown/absent status -> kuch render na karo (safe for legacy data).
  if (!config) return null;

  const sizeConfig = SIZE_CONFIG[size] || SIZE_CONFIG.sm;
  const { Icon } = config;

  const baseClass = `inline-flex items-center rounded-full border font-semibold leading-none whitespace-nowrap ${sizeConfig.badge} ${config.badgeClass} ${className}`;

  const content = (
    <>
      {showIcon && (
        <Icon className={`${sizeConfig.icon} shrink-0 ${config.iconClass}`} />
      )}
      <span>{config.label}</span>
    </>
  );

  if (onClick) {
    return (
      <button
        type="button"
        onClick={onClick}
        title={title || `Sync status: ${config.label}`}
        className={`${baseClass} cursor-pointer transition hover:opacity-80`}
      >
        {content}
      </button>
    );
  }

  return (
    <span className={baseClass} title={title || `Sync status: ${config.label}`}>
      {content}
    </span>
  );
}

export { STATUS_CONFIG as SYNC_STATUS_CONFIG };
