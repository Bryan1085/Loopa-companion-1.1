import React, {useEffect, useState} from 'react';
import {OfflineIndicator} from '../components';
import {DevicesModal} from '../devices';
import {LayoutManagerModal, LayoutWorkspace} from '../layouts';
import {useCompanion} from '../state';
import {BottomBar} from './BottomBar';
import {SettingsModal} from './SettingsModal';
import {TopBar} from './TopBar';

export const AppShell: React.FC = () => {
  const {state, dispatch} = useCompanion();
  const [devicesOpen, setDevicesOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [layoutManagerOpen, setLayoutManagerOpen] = useState(false);

  // Close open modal with Escape key
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setDevicesOpen(false);
        setSettingsOpen(false);
        setLayoutManagerOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  return (
    <div className="flex h-[100dvh] w-full flex-col overflow-hidden bg-[#0B0D0C] text-[#E6ECE8]">
      <TopBar
        onOpenDevices={() => setDevicesOpen(true)}
        onOpenSettings={() => setSettingsOpen(true)}
      />

      <LayoutWorkspace
        onOpenLayoutManager={() => setLayoutManagerOpen(true)}
      />

      <BottomBar
        onOpenLayoutManager={() => setLayoutManagerOpen(true)}
        onOpenDevices={() => setDevicesOpen(true)}
      />

      {/* Transient action feedback toast */}
      {state.notice ? (
        <div
          role="status"
          aria-live="polite"
          onClick={() => dispatch({type: 'SET_NOTICE', notice: null})}
          className={`fixed bottom-16 right-3 z-40 max-w-xs cursor-pointer rounded-md border px-3 py-2 text-xs font-medium shadow-xl transition-opacity ${
            state.notice.tone === 'accent'
              ? 'border-[#22C55E]/45 bg-[#111C15] text-[#86EFAC]'
              : state.notice.tone === 'warning'
                ? 'border-[#D97706]/45 bg-[#1D170E] text-[#FCD34D]'
                : 'border-[#2E3733] bg-[#151917] text-[#E6ECE8]'
          }`}
        >
          {state.notice.message}
        </div>
      ) : null}

      <OfflineIndicator />

      <DevicesModal
        open={devicesOpen}
        onClose={() => setDevicesOpen(false)}
      />
      <LayoutManagerModal
        open={layoutManagerOpen}
        onClose={() => setLayoutManagerOpen(false)}
      />
      <SettingsModal
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
      />
    </div>
  );
};
