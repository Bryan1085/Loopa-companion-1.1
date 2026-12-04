export type ToolId =
  | 'select'
  | 'move'
  | 'rotate'
  | 'scale'
  | 'extrude'
  | 'cut'
  | 'bevel'
  | 'inset'
  | 'loop-cut'
  | 'knife'
  | 'delete';

export type ToolCategory = 'navigation' | 'transform' | 'mesh' | 'action';

export type ToolParamValue = number | boolean | string;

export interface ToolParamOption {
  value: string;
  label: string;
}

export interface ToolParamSchema {
  key: string;
  label: string;
  kind: 'slider' | 'number' | 'switch' | 'select';
  defaultValue: ToolParamValue;
  min?: number;
  max?: number;
  step?: number;
  unit?: string;
  precision?: number;
  options?: ToolParamOption[];
  description?: string;
}

export interface ToolDefinition {
  id: ToolId;
  label: string;
  shortLabel: string;
  shortcut: string;
  category: ToolCategory;
  categoryLabel: string;
  description: string;
  iconName:
    | 'mouse-pointer'
    | 'move'
    | 'rotate-cw'
    | 'maximize'
    | 'box-select'
    | 'scissors'
    | 'diamond'
    | 'square-dashed'
    | 'git-commit-vertical'
    | 'pen-tool'
    | 'trash';
  destructive?: boolean;
  params: ToolParamSchema[];
}

export type ToolParamsStore = Record<ToolId, Record<string, ToolParamValue>>;

export type BrushId =
  | 'draw'
  | 'clay-strips'
  | 'smooth'
  | 'grab'
  | 'crease'
  | 'inflate'
  | 'pinch'
  | 'flatten';

export type BrushFalloff = 'smooth' | 'sphere' | 'sharp' | 'constant';

export interface BrushDefinition {
  id: BrushId;
  label: string;
  shortLabel: string;
  description: string;
  defaultRadius: number;
  defaultStrength: number;
  defaultFalloff: BrushFalloff;
}

export interface BrushState {
  activeBrushId: BrushId;
  radius: number; // px
  strength: number; // 0..1
  autoSmooth: number; // 0..1
  hardness: number; // 0..1
  direction: 'add' | 'subtract';
  falloff: BrushFalloff;
  symmetryX: boolean;
  symmetryY: boolean;
  symmetryZ: boolean;
  dyntopo: boolean;
  dyntopoDetailPx: number;
  frontFacesOnly: boolean;
}
