import { Smartphone, Wallet } from "lucide-react";
import ConnectorStatusButton from "./ConnectorStatus/ConnectorStatusButton";
import ProfileMenu from "./ProfileMenu";

export default function HeaderActions({
  onMobileVersionClick,
  onNavigate,
  connectorStatusRows,
  lastSyncMeta,
  connectorStatusError,
  isConnectorStatusLoading,
  showProfileMenu,
  onToggleProfile,
  hasInvoices,
  onProfileAction,
}) {
  return (
    <div className="ml-auto flex h-16 shrink-0 items-stretch">
      {/* Wallet */}
      <button
        type="button"
        onClick={() => onNavigate?.("/dashboard/wallet")}
        title="Wallet"
        aria-label="Open Wallet"
        className="group flex h-16 shrink-0 items-center justify-center border-r border-black/[0.06] bg-transparent px-3 transition-all duration-200 hover:bg-transparent sm:px-4"
      >
        <span className="flex items-center gap-1.5 text-[#009966]">
          <Wallet className="h-[17px] w-[17px] transition-transform duration-200 group-hover:scale-110" />
          <span className="text-[11px] font-semibold">Wallet</span>
        </span>
      </button>

      {/* Mobile Version */}
      <button
        type="button"
        onClick={
          onMobileVersionClick ??
          (() =>
            window.open("/mobile-version", "_blank", "noopener,noreferrer"))
        }
        className="hidden h-16 w-[82px] shrink-0 items-center justify-center gap-1.5 border-r border-black/[0.06] bg-black/[0.02] text-[9px] leading-3 text-gray-500 transition-all hover:bg-black/[0.04] hover:text-gray-900 lg:flex"
      >
        <Smartphone className="h-4 w-4 shrink-0 text-emerald-700" />
        <span>
          Mobile
          <br />
          Version
        </span>
      </button>

      {/* Connector Status */}
      <div className="hidden h-16 w-[180px] shrink-0 items-center justify-center border-r border-black/[0.06] bg-black/[0.02] px-5 lg:flex">
        <ConnectorStatusButton
          rows={connectorStatusRows}
          lastSyncMeta={lastSyncMeta}
          connectorStatusError={connectorStatusError}
          isConnectorStatusLoading={isConnectorStatusLoading}
        />
      </div>

      {/* Profile */}
      <ProfileMenu
        isOpen={showProfileMenu}
        onToggle={onToggleProfile}
        hasInvoices={hasInvoices}
        onProfileAction={onProfileAction}
      />
    </div>
  );
}
