export type PanelId =
  | 'toolbar'
  | 'brush-controls'
  | 'outliner'
  | 'modifiers'
  | 'transform'
  | 'properties'
  | 'tool-settings';

export type PanelWidthSpan = 1 | 2;

export interface PanelInstanceConfig {
  id: PanelId;
  visible: boolean;
  collapsed: boolean;
  order: number;
  /** Weight used for horizontal column resize on tablet/desktop/landscape */
  weight: number;
  span?: PanelWidthSpan;
}

export type BuiltInLayoutId = 'modeling' | 'sculpting' | 'custom';
export type LayoutId = BuiltInLayoutId | `saved-${string}`;

export type LayoutMode = 'auto' | 'custom';

export interface LayoutDefinition {
  id: LayoutId;
  name: string;
  description: string;
  builtIn: boolean;
  panels: PanelInstanceConfig[];
  createdAt?: string;
}

export type ViewportOrientation = 'portrait' | 'landscape';

export interface ViewportMetrics {
  width: number;
  height: number;
  orientation: ViewportOrientation;
  isMobile: boolean;
  isTablet: boolean;
  isDesktop: boolean;
}

export interface PanelMeta {
  id: PanelId;
  title: string;
  shortTitle: string;
  description: string;
  isRail?: boolean;
}
