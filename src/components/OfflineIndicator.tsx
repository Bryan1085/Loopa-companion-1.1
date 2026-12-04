import React from 'react';
import {WifiOff} from 'lucide-react';
import {useOnlineStatus} from '../hooks';

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();
  if (isOnline) return null;

  return (
    <div
      role="status"
      className="fixed bottom-16 left-3 z-40 flex items-center gap-2 rounded-md border border-[#D97706]/50 bg-[#1B1711] px-3 py-2 text-xs font-medium text-[#FBBF24]"
    >
      <WifiOff className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      <span>Sin conexión — usando caché local</span>
    </div>
  );
};
