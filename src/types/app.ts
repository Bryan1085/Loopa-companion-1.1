import type {BuiltInLayoutId} from './layout';

export type LoopaAppId =
  | 'loopa-model'
  | 'loopa-sculpt'
  | 'loopa-uv'
  | 'loopa-scene';

export interface LoopaAppDescriptor {
  id: LoopaAppId;
  name: string;
  shortName: string;
  versionLabel: string;
  recommendedLayout: BuiltInLayoutId;
  recommendedPanels: string;
}

export type TouchDensity = 'compact' | 'comfortable';

export type SceneSource = 'demo' | 'remote';

export interface LocalPreferences {
  density: TouchDensity;
  toolbarExpanded: boolean;
  showDemoBanner: boolean;
  showTransformSliders: boolean;
  confirmDestructiveActions: boolean;
  hapticFeedback: boolean;
  activeMobilePanelId: string | null;
}

export interface ActionNotice {
  id: string;
  message: string;
  tone: 'neutral' | 'accent' | 'warning';
  timestamp: number;
}
