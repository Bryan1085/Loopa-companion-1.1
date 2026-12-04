import type {LayoutDefinition, LoopaAppId, PanelId, PanelInstanceConfig, PanelMeta} from '../types';

export const PANEL_METADATA: Record<PanelId, PanelMeta> = {
  toolbar: {
    id: 'toolbar',
    title: 'Toolbar',
    shortTitle: 'Toolbar',
    description: 'Barra vertical de herramientas de selección, transformación y malla.',
    isRail: true,
  },
  'brush-controls': {
    id: 'brush-controls',
    title: 'Brush Controls',
    shortTitle: 'Pinceles',
    description: 'Pinceles de esculpido, radio, fuerza, simetría y topología dinámica.',
  },
  outliner: {
    id: 'outliner',
    title: 'Outliner / Liner',
    shortTitle: 'Outliner',
    description: 'Jerarquía de colecciones y objetos con visibilidad y selección.',
  },
  modifiers: {
    id: 'modifiers',
    title: 'Modifiers',
    shortTitle: 'Modifiers',
    description: 'Pila de modificadores editables del objeto activo.',
  },
  transform: {
    id: 'transform',
    title: 'Transform',
    shortTitle: 'Transform',
    description: 'Posición, rotación, escala y dimensiones precisas en X, Y, Z.',
  },
  properties: {
    id: 'properties',
    title: 'Properties',
    shortTitle: 'Properties',
    description: 'Información de malla, sombreado, material y opciones del objeto.',
  },
  'tool-settings': {
    id: 'tool-settings',
    title: 'Tool Settings',
    shortTitle: 'Ajustes',
    description: 'Parámetros dinámicos de la herramienta o pincel activo.',
  },
};

export const ALL_PANEL_IDS: PanelId[] = [
  'toolbar',
  'outliner',
  'modifiers',
  'transform',
  'properties',
  'tool-settings',
  'brush-controls',
];

function buildPanels(
  visibleIds: PanelId[],
  weights: Partial<Record<PanelId, number>> = {}
): PanelInstanceConfig[] {
  const ordered: PanelId[] = [
    ...visibleIds,
    ...ALL_PANEL_IDS.filter((id) => !visibleIds.includes(id)),
  ];
  return ordered.map((id, idx) => ({
    id,
    visible: visibleIds.includes(id),
    collapsed: false,
    order: idx,
    weight: weights[id] ?? 1,
    span: 1,
  }));
}

export function createBuiltInLayouts(): LayoutDefinition[] {
  return [
    {
      id: 'modeling',
      name: 'Modelado',
      description: 'Toolbar + Outliner / Liner + Modifiers para flujo de modelado.',
      builtIn: true,
      panels: buildPanels(['toolbar', 'outliner', 'modifiers'], {
        outliner: 0.9,
        modifiers: 1.35,
      }),
    },
    {
      id: 'sculpting',
      name: 'Esculpido',
      description: 'Brush Controls + Tool Settings optimizados para esculpido táctil.',
      builtIn: true,
      panels: buildPanels(['brush-controls', 'tool-settings'], {
        'brush-controls': 1.25,
        'tool-settings': 1,
      }),
    },
    {
      id: 'custom',
      name: 'Personalizado',
      description: 'Configuración abierta: decide qué paneles mostrar y en qué orden.',
      builtIn: true,
      panels: buildPanels(
        ['toolbar', 'outliner', 'modifiers', 'transform', 'properties', 'tool-settings'],
        {
          outliner: 0.9,
          modifiers: 1.15,
          transform: 0.95,
          properties: 0.95,
          'tool-settings': 0.95,
        }
      ),
    },
  ];
}

export function getAutoPanelsForApp(appId: LoopaAppId): {
  layoutId: 'modeling' | 'sculpting' | 'custom';
  overrideVisible?: PanelId[];
} {
  switch (appId) {
    case 'loopa-model':
      return {layoutId: 'modeling'};
    case 'loopa-sculpt':
      return {layoutId: 'sculpting'};
    case 'loopa-uv':
      return {
        layoutId: 'custom',
        overrideVisible: ['toolbar', 'tool-settings', 'properties'],
      };
    case 'loopa-scene':
      return {
        layoutId: 'custom',
        overrideVisible: ['outliner', 'transform', 'properties'],
      };
  }
}
