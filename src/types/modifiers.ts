export type ModifierType =
  | 'mirror'
  | 'subdivision'
  | 'bevel'
  | 'solidify'
  | 'boolean'
  | 'multiresolution';

export interface MirrorParams {
  axisX: boolean;
  axisY: boolean;
  axisZ: boolean;
  bisectX: boolean;
  bisectY: boolean;
  bisectZ: boolean;
  clipping: boolean;
  mergeDistance: number;
}

export interface SubdivisionParams {
  algorithm: 'catmull-clark' | 'simple';
  levelsViewport: number;
  levelsRender: number;
  optimalDisplay: boolean;
  useCreases: boolean;
}

export interface BevelParams {
  amount: number;
  segments: number;
  profile: number;
  limitMethod: 'none' | 'angle' | 'weight';
  angleLimit: number;
  clampOverlap: boolean;
  hardenNormals: boolean;
}

export interface SolidifyParams {
  mode: 'simple' | 'complex';
  thickness: number;
  offset: number;
  evenThickness: boolean;
  fillRim: boolean;
  onlyRim: boolean;
}

export interface BooleanParams {
  operation: 'difference' | 'union' | 'intersect';
  targetObjectId: string | null;
  solver: 'exact' | 'fast';
  selfIntersection: boolean;
}

export interface MultiresolutionParams {
  levelViewport: number;
  levelSculpt: number;
  levelRender: number;
  maxSubdividedLevel: number;
  quality: number;
  optimalDisplay: boolean;
}

export type ModifierParamsMap = {
  mirror: MirrorParams;
  subdivision: SubdivisionParams;
  bevel: BevelParams;
  solidify: SolidifyParams;
  boolean: BooleanParams;
  multiresolution: MultiresolutionParams;
};

export interface BaseModifier<T extends ModifierType> {
  id: string;
  objectId: string;
  type: T;
  name: string;
  enabledViewport: boolean;
  enabledRender: boolean;
  expanded: boolean;
  params: ModifierParamsMap[T];
}

export type SceneModifier =
  | BaseModifier<'mirror'>
  | BaseModifier<'subdivision'>
  | BaseModifier<'bevel'>
  | BaseModifier<'solidify'>
  | BaseModifier<'boolean'>
  | BaseModifier<'multiresolution'>;

export interface ModifierCatalogEntry {
  type: ModifierType;
  label: string;
  shortLabel: string;
  category: 'Generar' | 'Deformar';
  description: string;
}

export const MODIFIER_CATALOG: ModifierCatalogEntry[] = [
  {
    type: 'mirror',
    label: 'Mirror',
    shortLabel: 'Mirror',
    category: 'Generar',
    description: 'Simetría paramétrica en ejes X, Y o Z con fusión central.',
  },
  {
    type: 'subdivision',
    label: 'Subdivision Surface',
    shortLabel: 'Subsurf',
    category: 'Generar',
    description: 'Suavizado y subdivisión Catmull-Clark o simple.',
  },
  {
    type: 'bevel',
    label: 'Bevel',
    shortLabel: 'Bevel',
    category: 'Generar',
    description: 'Biselado de aristas con control de segmentos y perfil.',
  },
  {
    type: 'solidify',
    label: 'Solidify',
    shortLabel: 'Solidify',
    category: 'Generar',
    description: 'Añade grosor físico y bordes a superficies abiertas.',
  },
  {
    type: 'boolean',
    label: 'Boolean',
    shortLabel: 'Boolean',
    category: 'Generar',
    description: 'Operaciones de diferencia, unión o intersección con otro objeto.',
  },
  {
    type: 'multiresolution',
    label: 'Multiresolution',
    shortLabel: 'Multires',
    category: 'Generar',
    description: 'Niveles independientes para esculpido, visor y render.',
  },
];

export function createDefaultModifierParams<T extends ModifierType>(
  type: T
): ModifierParamsMap[T] {
  switch (type) {
    case 'mirror':
      return {
        axisX: true,
        axisY: false,
        axisZ: false,
        bisectX: false,
        bisectY: false,
        bisectZ: false,
        clipping: true,
        mergeDistance: 0.001,
      } as ModifierParamsMap[T];
    case 'subdivision':
      return {
        algorithm: 'catmull-clark',
        levelsViewport: 2,
        levelsRender: 3,
        optimalDisplay: true,
        useCreases: true,
      } as ModifierParamsMap[T];
    case 'bevel':
      return {
        amount: 0.025,
        segments: 3,
        profile: 0.5,
        limitMethod: 'angle',
        angleLimit: 30,
        clampOverlap: true,
        hardenNormals: false,
      } as ModifierParamsMap[T];
    case 'solidify':
      return {
        mode: 'simple',
        thickness: 0.04,
        offset: -1,
        evenThickness: true,
        fillRim: true,
        onlyRim: false,
      } as ModifierParamsMap[T];
    case 'boolean':
      return {
        operation: 'difference',
        targetObjectId: null,
        solver: 'exact',
        selfIntersection: false,
      } as ModifierParamsMap[T];
    case 'multiresolution':
      return {
        levelViewport: 1,
        levelSculpt: 2,
        levelRender: 3,
        maxSubdividedLevel: 3,
        quality: 4,
        optimalDisplay: true,
      } as ModifierParamsMap[T];
  }
}
