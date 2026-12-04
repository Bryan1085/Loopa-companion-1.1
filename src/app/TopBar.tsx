import React from 'react';
import {
  Loader2,
  MonitorSmartphone,
  Settings,
  Unplug,
  Wifi,
} from 'lucide-react';
import {LoopaLogo, PWAInstallButton} from '../components';
import {CONNECTION_STATUS_LABELS} from '../connection';
import {LOOPA_SUITE_APPS} from '../demo/demoScene';
import {useCompanion} from '../state';

interface TopBarProps {
  onOpenDevices: () => void;
  onOpenSettings: () => void;
}

export const TopBar: React.FC<TopBarProps> = ({
  onOpenDevices,
  onOpenSettings,
}) => {
  const {state, remote} = useCompanion();

  const currentApp =
    LOOPA_SUITE_APPS.find((a) => a.id === state.activeAppId) ??
    LOOPA_SUITE_APPS[0];

  const isBusy =
    remote.status === 'searching' ||
    remote.status === 'connecting' ||
    remote.status === 'reconnecting';

  const statusText = CONNECTION_STATUS_LABELS[remote.status];
  const deviceLabel = remote.connectedDevice?.name ?? 'Sin dispositivo';
  const appLabel = remote.detectedAppName
    ? `${remote.detectedAppName} ${remote.detectedAppVersion ?? ''}`.trim()
    : `${currentApp.name} (DEMO)`;

  return (
    <header className="flex h-12 shrink-0 items-center justify-between gap-3 sm:gap-6 border-b border-[#222825] bg-[#101312] px-3 sm:px-4 select-none">
      {/* Zone 1: Brand mark */}
      <div className="flex items-center gap-2 min-w-0 shrink-0">
        <LoopaLogo size={24} className="shrink-0" />
        <span className="font-display text-sm font-semibold tracking-tight text-[#E6ECE8] whitespace-nowrap">
          LOOPA Companion
        </span>
      </div>

      {/* Zone 2: Clean unboxed connection & host metadata (no static pill capsules) */}
      <button
        type="button"
        onClick={onOpenDevices}
        title="Ver estado de conexión y administrar dispositivos"
        className="hidden md:flex min-w-0 items-center gap-2.5 text-xs text-[#93A198] hover:text-[#E6ECE8] transition-colors truncate focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#22C55E] rounded px-2 py-1"
      >
        <span className="inline-flex items-center gap-1.5 whitespace-nowrap shrink-0">
          {remote.status === 'connected' ? (
            <Wifi className="h-3.5 w-3.5 text-[#4ADE80]" aria-hidden="true" />
          ) : isBusy ? (
            <Loader2
              className="h-3.5 w-3.5 animate-spin text-[#4ADE80]"
              aria-hidden="true"
            />
          ) : (
            <Unplug className="h-3.5 w-3.5 text-[#66736B]" aria-hidden="true" />
          )}
          <span
            className={
              remote.status === 'connected'
                ? 'font-medium text-[#4ADE80]'
                : isBusy
                  ? 'font-medium text-[#E6ECE8]'
                  : 'text-[#A7B5AC]'
            }
          >
            {statusText}
          </span>
        </span>
        <span className="text-[#353F3B]" aria-hidden="true">
          ·
        </span>
        <span className="truncate">{deviceLabel}</span>
        <span className="hidden lg:inline text-[#353F3B]" aria-hidden="true">
          ·
        </span>
        <span className="hidden lg:inline truncate text-[#C6D1CA]">
          {appLabel}
        </span>
      </button>

      {/* Compact mobile status indicator (clean unboxed text) */}
      <button
        type="button"
        onClick={onOpenDevices}
        className="flex md:hidden min-w-0 items-center gap-1.5 text-[11px] text-[#93A198] truncate"
      >
        {isBusy ? (
          <Loader2 className="h-3 w-3 shrink-0 animate-spin text-[#4ADE80]" />
        ) : (
          <Unplug className="h-3 w-3 shrink-0 text-[#66736B]" />
        )}
        <span className="truncate">
          {remote.status === 'disconnected' ? 'DEMO' : statusText}
        </span>
      </button>

      {/* Zone 3: Actions */}
      <div className="flex items-center gap-1.5 shrink-0">
        <PWAInstallButton variant="header" />

        <button
          type="button"
          onClick={onOpenDevices}
          aria-label="Administrar dispositivos"
          className="inline-flex h-8 sm:h-9 items-center gap-1.5 rounded-md border border-[#262D2A] bg-[#151917] px-2.5 text-xs font-medium text-[#E6ECE8] hover:border-[#353F3B] hover:bg-[#1B201E] transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#22C55E]"
        >
          <MonitorSmartphone className="h-3.5 w-3.5 text-[#4ADE80] shrink-0" />
          <span className="hidden sm:inline">Dispositivos</span>
        </button>

        <button
          type="button"
          onClick={onOpenSettings}
          title="Configuración"
          aria-label="Abrir configuración"
          className="flex h-8 w-8 sm:h-9 sm:w-9 items-center justify-center rounded-md border border-[#262D2A] bg-[#151917] text-[#93A198] hover:border-[#353F3B] hover:bg-[#1B201E] hover:text-[#E6ECE8] transition-colors shrink-0 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#22C55E]"
        >
          <Settings className="h-4 w-4" />
        </button>
      </div>
    </header>
  );
};
