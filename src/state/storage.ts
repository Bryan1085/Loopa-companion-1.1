import type {LayoutDefinition, LayoutId, LayoutMode, LocalPreferences, LoopaAppId} from '../types';

const STORAGE_KEY = 'loopa_companion_local_v1';

export interface PersistedLocalConfig {
  version: number;
  activeAppId: LoopaAppId;
  activeLayoutId: LayoutId;
  layoutMode: LayoutMode;
  layouts: LayoutDefinition[];
  preferences: LocalPreferences;
}

export function loadLocalConfig(): PersistedLocalConfig | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<PersistedLocalConfig>;
    if (parsed.version !== 1 || !Array.isArray(parsed.layouts)) {
      return null;
    }
    return parsed as PersistedLocalConfig;
  } catch {
    return null;
  }
}

export function saveLocalConfig(config: PersistedLocalConfig): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(config));
  } catch {
    // Ignore storage quota errors in restricted iframe/private modes
  }
}

export function clearLocalConfig(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Ignore
  }
}
