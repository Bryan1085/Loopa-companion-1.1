import React, {useState} from 'react';
import {
  AppWindow,
  Check,
  ChevronUp,
  LayoutPanelLeft,
  MonitorSmartphone,
  Sliders,
  RefreshCw,
} from 'lucide-react';
import {CONNECTION_STATUS_LABELS} from '../connection';
import {LOOPA_SUITE_APPS} from '../demo/demoScene';
import {useCompanion} from '../state';

interface BottomBarProps {
  onOpenLayoutManager: () => void;
  onOpenDevices: () => void;
}

export const BottomBar: React.FC<BottomBarProps> = ({
  onOpenLayoutManager,
  onOpenDevices,
}) => {
  const {state, remote, dispatch, activeLayout} = useCompanion();
  const [openMenu, setOpenMenu] = useState<'layout' | 'app' | null>(null);

  const activeApp =
    LOOPA_SUITE_APPS.find((a) => a.id === state.activeAppId) ??
    LOOPA_SUITE_APPS[0];

  const isAuto = state.layoutMode === 'auto';

  return (
    <footer className="relative z-30 flex h-[52px] shrink-0 items-center border-t border-[#222825] bg-[#101312] px-2 sm:px-3 select-none">
      {/* Backdrop to dismiss quick popovers */}
      {openMenu ? (
        <div
          className="fixed inset-0 z-20"
          onClick={() => setOpenMenu(null)}
          aria-hidden="true"
        />
      ) : null}

      <div className="relative z-30 grid w-full grid-cols-4 gap-1 sm:flex sm:items-center sm:justify-between sm:gap-2">
        {/* Left group: Layout + App */}
        <div className="contents sm:flex sm:items-center sm:gap-2">
          {/* 1. Layout Switcher */}
          <div className="relative">
            <button
              type="button"
              onClick={() =>
                setOpenMenu((prev) => (prev === 'layout' ? null : 'layout'))
              }
              aria-expanded={openMenu === 'layout'}
              className={`flex h-10 w-full sm:w-auto flex-col sm:flex-row items-center justify-center sm:gap-2 rounded-md border px-1.5 sm:px-3 transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#22C55E] ${
                openMenu === 'layout'
                  ? 'border-[#22C55E]/50 bg-[#22C55E]/15 text-[#4ADE80]'
                  : 'border-transparent sm:border-[#262D2A] sm:bg-[#151917] text-[#D6DFDA] hover:bg-[#1B201E]'
              }`}
            >
              <LayoutPanelLeft className="h-4 w-4 shrink-0 text-[#4ADE80]" />
              <span className="truncate max-w-full text-[10px] sm:text-xs font-medium">
                {activeLayout.name}
              </span>
              <ChevronUp className="hidden sm:block h-3 w-3 text-[#66736B]" />
            </button>

            {openMenu === 'layout' ? (
              <div className="fixed sm:absolute bottom-[56px] sm:bottom-12 left-2 right-2 sm:left-0 sm:right-auto z-40 sm:w-64 rounded-lg border border-[#2E3733] bg-[#151917] p-1.5 shadow-2xl">
                <div className="px-2.5 py-1 text-[11px] font-medium text-[#66736B]">
                  Cambiar distribución
                </div>
                <div className="space-y-0.5">
                  {state.layouts.map((layout) => {
                    const active = layout.id === activeLayout.id;
                    return (
                      <button
                        key={layout.id}
                        type="button"
                        onClick={() => {
                          dispatch({
                            type: 'SET_ACTIVE_LAYOUT',
                            layoutId: layout.id,
                          });
                          setOpenMenu(null);
                        }}
                        className={`flex h-10 w-full items-center justify-between gap-2 rounded-md px-2.5 text-left text-xs transition-colors ${
                          active
                            ? 'bg-[#22C55E]/15 text-[#4ADE80] font-medium'
                            : 'text-[#D6DFDA] hover:bg-[#212825]'
                        }`}
                      >
                        <span className="truncate">{layout.name}</span>
                        {active ? <Check className="h-3.5 w-3.5 shrink-0" /> : null}
                      </button>
                    );
                  })}
                </div>
                <div className="mt-1.5 border-t border-[#222825] pt-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      setOpenMenu(null);
                      onOpenLayoutManager();
                    }}
                    className="flex h-9 w-full items-center justify-center gap-1.5 rounded-md border border-[#262D2A] bg-[#101312] text-xs font-medium text-[#E6ECE8] hover:border-[#22C55E]/40 hover:text-[#4ADE80]"
                  >
                    <Sliders className="h-3.5 w-3.5" />
                    <span>Configurar y guardar...</span>
                  </button>
                </div>
              </div>
            ) : null}
          </div>

          {/* 2. Active LOOPA App Switcher */}
          <div className="relative">
            <button
              type="button"
              onClick={() =>
                setOpenMenu((prev) => (prev === 'app' ? null : 'app'))
              }
              aria-expanded={openMenu === 'app'}
              className={`flex h-10 w-full sm:w-auto flex-col sm:flex-row items-center justify-center sm:gap-2 rounded-md border px-1.5 sm:px-3 transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#22C55E] ${
                openMenu === 'app'
                  ? 'border-[#22C55E]/50 bg-[#22C55E]/15 text-[#4ADE80]'
                  : 'border-transparent sm:border-[#262D2A] sm:bg-[#151917] text-[#D6DFDA] hover:bg-[#1B201E]'
              }`}
            >
              <AppWindow className="h-4 w-4 shrink-0 text-[#93A198]" />
              <span className="truncate max-w-full text-[10px] sm:text-xs font-medium">
                {activeApp.shortName}
              </span>
              <ChevronUp className="hidden sm:block h-3 w-3 text-[#66736B]" />
            </button>

            {openMenu === 'app' ? (
              <div className="fixed sm:absolute bottom-[56px] sm:bottom-12 left-2 right-2 sm:left-0 sm:right-auto z-40 sm:w-68 rounded-lg border border-[#2E3733] bg-[#151917] p-1.5 shadow-2xl">
                <div className="px-2.5 py-1 text-[11px] font-medium text-[#66736B]">
                  Aplicación activa (DEMO)
                </div>
                <div className="space-y-0.5">
                  {LOOPA_SUITE_APPS.map((app) => {
                    const active = app.id === activeApp.id;
                    return (
                      <button
                        key={app.id}
                        type="button"
                        onClick={() => {
                          dispatch({type: 'SET_ACTIVE_APP', appId: app.id});
                          setOpenMenu(null);
                        }}
                        className={`flex w-full items-center justify-between gap-2 rounded-md px-2.5 py-2 text-left transition-colors ${
                          active
                            ? 'bg-[#22C55E]/15 text-[#4ADE80]'
                            : 'text-[#D6DFDA] hover:bg-[#212825]'
                        }`}
                      >
                        <div className="min-w-0">
                          <div className="text-xs font-medium truncate">
                            {app.name}
                          </div>
                          <div className="text-[10px] text-[#66736B] truncate">
                            {app.recommendedPanels}
                          </div>
                        </div>
                        {active ? <Check className="h-3.5 w-3.5 shrink-0" /> : null}
                      </button>
                    );
                  })}
                </div>
              </div>
            ) : null}
          </div>
        </div>

        {/* Center desktop shortcut pills -> clean text buttons for fast preset jump */}
        <div className="hidden lg:flex items-center gap-1 rounded-md border border-[#222825] bg-[#0B0D0C] p-0.5">
          {state.layouts.slice(0, 4).map((layout) => {
            const active = layout.id === activeLayout.id;
            return (
              <button
                key={layout.id}
                type="button"
                onClick={() =>
                  dispatch({type: 'SET_ACTIVE_LAYOUT', layoutId: layout.id})
                }
                className={`h-8 rounded px-3 text-xs font-medium whitespace-nowrap transition-colors ${
                  active
                    ? 'bg-[#22C55E]/18 text-[#4ADE80]'
                    : 'text-[#93A198] hover:text-[#E6ECE8]'
                }`}
              >
                {layout.name}
              </button>
            );
          })}
        </div>

        {/* Right group: Auto/Custom mode + Devices */}
        <div className="contents sm:flex sm:items-center sm:gap-2">
          {/* 3. Auto vs Custom Mode Toggle */}
          <button
            type="button"
            onClick={() =>
              dispatch({
                type: 'SET_LAYOUT_MODE',
                mode: isAuto ? 'custom' : 'auto',
              })
            }
            aria-pressed={isAuto}
            title={
              isAuto
                ? 'Modo automático: cambia la distribución según la aplicación activa'
                : 'Modo personalizado: mantiene tus paneles elegidos'
            }
            className={`flex h-10 w-full sm:w-auto flex-col sm:flex-row items-center justify-center sm:gap-1.5 rounded-md border px-1.5 sm:px-3 transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#22C55E] ${
              isAuto
                ? 'border-transparent sm:border-[#22C55E]/40 sm:bg-[#22C55E]/12 text-[#4ADE80]'
                : 'border-transparent sm:border-[#262D2A] sm:bg-[#151917] text-[#D6DFDA] hover:bg-[#1B201E]'
            }`}
          >
            {isAuto ? (
              <RefreshCw className="h-4 w-4 shrink-0" />
            ) : (
              <Sliders className="h-4 w-4 shrink-0 text-[#93A198]" />
            )}
            <span className="truncate max-w-full text-[10px] sm:text-xs font-medium">
              {isAuto ? 'Automático' : 'Personalizado'}
            </span>
          </button>

          {/* 4. Connected Devices Shortcut */}
          <button
            type="button"
            onClick={() => {
              setOpenMenu(null);
              onOpenDevices();
            }}
            className="flex h-10 w-full sm:w-auto flex-col sm:flex-row items-center justify-center sm:gap-2 rounded-md border border-transparent sm:border-[#262D2A] sm:bg-[#151917] px-1.5 sm:px-3 text-[#D6DFDA] hover:bg-[#1B201E] transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#22C55E]"
          >
            <MonitorSmartphone
              className={`h-4 w-4 shrink-0 ${
                remote.status === 'connected' ? 'text-[#4ADE80]' : 'text-[#93A198]'
              }`}
            />
            <span className="truncate max-w-full text-[10px] sm:text-xs font-medium">
              <span className="sm:hidden">Equipos</span>
              <span className="hidden sm:inline">
                {remote.connectedDevice
                  ? remote.connectedDevice.name
                  : `${CONNECTION_STATUS_LABELS[remote.status]} (0)`}
              </span>
            </span>
          </button>
        </div>
      </div>
    </footer>
  );
};
