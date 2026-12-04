import {createInitialBrushState} from '../demo/demoBrushes';
import {createInitialDemoScene, DEMO_MATERIALS} from '../demo/demoScene';
import {createInitialToolParams} from '../demo/demoTools';
import {createBuiltInLayouts, getAutoPanelsForApp} from '../layouts/presets';
import {
  createDefaultModifierParams,
  MODIFIER_CATALOG,
  type ActionNotice,
  type BrushId,
  type BrushState,
  type LayoutDefinition,
  type LayoutId,
  type LayoutMode,
  type LocalPreferences,
  type LoopaAppId,
  type ModifierType,
  type ObjectGeneralProperties,
  type PanelId,
  type PanelInstanceConfig,
  type SceneCollection,
  type SceneModifier,
  type SceneObject,
  type SceneObjectType,
  type SceneSource,
  type ToolId,
  type ToolParamsStore,
  type ToolParamValue,
  type Vec3,
} from '../types';
import {loadLocalConfig} from './storage';

/**
 * Explicitly separated state slices:
 * - `demo`: Local demonstration scene, modifiers, tools & brush state.
 * - `local`: Device-local layouts, panel ordering/sizes, and UI preferences.
 * - `source`: Active scene data source ('demo' in Phase 1; prepared for 'remote').
 */
export interface CompanionAppState {
  source: SceneSource;
  activeAppId: LoopaAppId;
  activeLayoutId: LayoutId;
  layoutMode: LayoutMode;
  layouts: LayoutDefinition[];
  preferences: LocalPreferences;
  demo: {
    sceneName: string;
    collections: SceneCollection[];
    objects: SceneObject[];
    modifiers: SceneModifier[];
    activeObjectId: string | null;
    selectedObjectIds: string[];
    activeToolId: ToolId;
    toolParams: ToolParamsStore;
    brush: BrushState;
    deletedHistory: Array<{object: SceneObject; modifiers: SceneModifier[]}>;
  };
  notice: ActionNotice | null;
}

export const DEFAULT_PREFERENCES: LocalPreferences = {
  density: 'comfortable',
  toolbarExpanded: false,
  showDemoBanner: true,
  showTransformSliders: false,
  confirmDestructiveActions: true,
  hapticFeedback: true,
  activeMobilePanelId: 'outliner',
};

export function createInitialAppState(): CompanionAppState {
  const demoScene = createInitialDemoScene();
  const saved = loadLocalConfig();
  const layouts =
    saved && saved.layouts.length >= 3 ? saved.layouts : createBuiltInLayouts();
  const activeLayoutId =
    saved && layouts.some((l) => l.id === saved.activeLayoutId)
      ? saved.activeLayoutId
      : 'modeling';

  return {
    source: 'demo',
    activeAppId: saved?.activeAppId ?? 'loopa-model',
    activeLayoutId,
    layoutMode: saved?.layoutMode ?? 'auto',
    layouts,
    preferences: {...DEFAULT_PREFERENCES, ...(saved?.preferences ?? {})},
    demo: {
      sceneName: demoScene.sceneName,
      collections: demoScene.collections,
      objects: demoScene.objects,
      modifiers: demoScene.modifiers,
      activeObjectId: demoScene.activeObjectId,
      selectedObjectIds: demoScene.selectedObjectIds,
      activeToolId: 'select',
      toolParams: createInitialToolParams(),
      brush: createInitialBrushState(),
      deletedHistory: [],
    },
    notice: null,
  };
}

export type CompanionAction =
  | {type: 'SELECT_OBJECT'; objectId: string; multi?: boolean}
  | {type: 'TOGGLE_OBJECT_VISIBILITY'; objectId: string}
  | {type: 'TOGGLE_OBJECT_SELECTABLE'; objectId: string}
  | {type: 'TOGGLE_COLLECTION_EXPANDED'; collectionId: string}
  | {type: 'TOGGLE_COLLECTION_VISIBLE'; collectionId: string}
  | {type: 'RENAME_OBJECT'; objectId: string; name: string}
  | {type: 'CREATE_DEMO_OBJECT'; objectType: SceneObjectType; collectionId?: string}
  | {type: 'DELETE_OBJECT'; objectId: string}
  | {type: 'UNDO_DELETE_OBJECT'}
  | {type: 'UPDATE_TRANSFORM'; objectId: string; field: 'position' | 'rotation' | 'scale'; value: Vec3}
  | {type: 'TOGGLE_UNIFORM_SCALE'; objectId: string}
  | {type: 'UPDATE_DIMENSIONS'; objectId: string; value: Vec3}
  | {type: 'RESET_TRANSFORM'; objectId: string; field?: 'position' | 'rotation' | 'scale'}
  | {type: 'UPDATE_OBJECT_PROPERTIES'; objectId: string; patch: Partial<ObjectGeneralProperties>}
  | {type: 'UPDATE_OBJECT_MATERIAL'; objectId: string; materialId?: string; patch?: Partial<ObjectGeneralProperties['material']>}
  | {type: 'ADD_MODIFIER'; objectId: string; modifierType: ModifierType}
  | {type: 'REMOVE_MODIFIER'; modifierId: string}
  | {type: 'DUPLICATE_MODIFIER'; modifierId: string}
  | {type: 'REORDER_MODIFIER'; objectId: string; modifierId: string; direction: 'up' | 'down'}
  | {type: 'TOGGLE_MODIFIER_VIEWPORT'; modifierId: string}
  | {type: 'TOGGLE_MODIFIER_RENDER'; modifierId: string}
  | {type: 'TOGGLE_MODIFIER_EXPANDED'; modifierId: string}
  | {type: 'UPDATE_MODIFIER_PARAMS'; modifierId: string; patch: Record<string, unknown>}
  | {type: 'SUBDIVIDE_MULTIRES'; modifierId: string}
  | {type: 'SET_ACTIVE_TOOL'; toolId: ToolId}
  | {type: 'SET_TOOL_PARAM'; toolId: ToolId; key: string; value: ToolParamValue}
  | {type: 'RESET_TOOL_PARAMS'; toolId: ToolId}
  | {type: 'SET_ACTIVE_BRUSH'; brushId: BrushId; defaults: Partial<BrushState>}
  | {type: 'UPDATE_BRUSH'; patch: Partial<BrushState>}
  | {type: 'SET_ACTIVE_APP'; appId: LoopaAppId}
  | {type: 'SET_ACTIVE_LAYOUT'; layoutId: LayoutId}
  | {type: 'SET_LAYOUT_MODE'; mode: LayoutMode}
  | {type: 'TOGGLE_PANEL_VISIBLE'; panelId: PanelId; forceVisible?: boolean}
  | {type: 'TOGGLE_PANEL_COLLAPSED'; panelId: PanelId}
  | {type: 'MOVE_PANEL_ORDER'; panelId: PanelId; direction: 'prev' | 'next'}
  | {type: 'REORDER_PANEL_DROP'; sourceId: PanelId; targetId: PanelId}
  | {type: 'SET_PANEL_WEIGHTS'; updates: Array<{id: PanelId; weight: number}>}
  | {type: 'TOGGLE_PANEL_SPAN'; panelId: PanelId}
  | {type: 'SAVE_CUSTOM_LAYOUT'; name: string}
  | {type: 'DELETE_SAVED_LAYOUT'; layoutId: LayoutId}
  | {type: 'RESET_LAYOUTS'}
  | {type: 'RESET_DEMO_SCENE'}
  | {type: 'UPDATE_PREFERENCES'; patch: Partial<LocalPreferences>}
  | {type: 'SET_NOTICE'; notice: ActionNotice | null};

function updateCurrentLayoutPanels(
  state: CompanionAppState,
  updater: (panels: PanelInstanceConfig[]) => PanelInstanceConfig[]
): LayoutDefinition[] {
  return state.layouts.map((layout) => {
    if (layout.id !== state.activeLayoutId) return layout;
    const nextPanels = updater(layout.panels)
      .slice()
      .sort((a, b) => a.order - b.order)
      .map((panel, index) => ({...panel, order: index}));
    return {...layout, panels: nextPanels};
  });
}

function makeNotice(message: string, tone: ActionNotice['tone'] = 'neutral'): ActionNotice {
  return {
    id: `n-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    message,
    tone,
    timestamp: Date.now(),
  };
}

export function companionReducer(
  state: CompanionAppState,
  action: CompanionAction
): CompanionAppState {
  switch (action.type) {
    case 'SELECT_OBJECT': {
      const target = state.demo.objects.find((o) => o.id === action.objectId);
      if (!target) return state;
      let selectedObjectIds: string[];
      if (action.multi) {
        selectedObjectIds = state.demo.selectedObjectIds.includes(action.objectId)
          ? state.demo.selectedObjectIds.filter((id) => id !== action.objectId)
          : [...state.demo.selectedObjectIds, action.objectId];
        if (selectedObjectIds.length === 0) selectedObjectIds = [action.objectId];
      } else {
        selectedObjectIds = [action.objectId];
      }
      return {
        ...state,
        demo: {
          ...state.demo,
          activeObjectId: action.objectId,
          selectedObjectIds,
        },
      };
    }

    case 'TOGGLE_OBJECT_VISIBILITY': {
      return {
        ...state,
        demo: {
          ...state.demo,
          objects: state.demo.objects.map((o) =>
            o.id === action.objectId ? {...o, visible: !o.visible} : o
          ),
        },
      };
    }

    case 'TOGGLE_OBJECT_SELECTABLE': {
      return {
        ...state,
        demo: {
          ...state.demo,
          objects: state.demo.objects.map((o) =>
            o.id === action.objectId ? {...o, selectable: !o.selectable} : o
          ),
        },
      };
    }

    case 'TOGGLE_COLLECTION_EXPANDED': {
      return {
        ...state,
        demo: {
          ...state.demo,
          collections: state.demo.collections.map((c) =>
            c.id === action.collectionId ? {...c, expanded: !c.expanded} : c
          ),
        },
      };
    }

    case 'TOGGLE_COLLECTION_VISIBLE': {
      return {
        ...state,
        demo: {
          ...state.demo,
          collections: state.demo.collections.map((c) =>
            c.id === action.collectionId ? {...c, visible: !c.visible} : c
          ),
        },
      };
    }

    case 'RENAME_OBJECT': {
      const trimmed = action.name.trim();
      if (!trimmed) return state;
      return {
        ...state,
        demo: {
          ...state.demo,
          objects: state.demo.objects.map((o) =>
            o.id === action.objectId ? {...o, name: trimmed} : o
          ),
        },
      };
    }

    case 'CREATE_DEMO_OBJECT': {
      const colId = action.collectionId ?? state.demo.collections[0]?.id ?? 'col-main';
      const labels: Record<SceneObjectType, string> = {
        mesh: 'Bloque_Mesh',
        curve: 'Curva_Perfil',
        light: 'Luz_Area',
        camera: 'Camara',
        empty: 'Empty_Pivote',
      };
      const existingCount = state.demo.objects.filter((o) => o.type === action.objectType).length;
      const newId = `obj-${Date.now().toString(36)}`;
      const newName = `${labels[action.objectType]}_${String(existingCount + 1).padStart(2, '0')}`;
      const newObj: SceneObject = {
        id: newId,
        name: newName,
        type: action.objectType,
        collectionId: colId,
        parentId: null,
        visible: true,
        selectable: true,
        transform: {
          position: {x: 0, y: 0, z: 0.5},
          rotation: {x: 0, y: 0, z: 0},
          scale: {x: 1, y: 1, z: 1},
          uniformScaleLocked: false,
        },
        baseDimensions:
          action.objectType === 'mesh'
            ? {x: 0.6, y: 0.6, z: 0.6}
            : {x: 0.4, y: 0.4, z: 0.4},
        stats:
          action.objectType === 'mesh'
            ? {vertices: 24, edges: 36, faces: 12}
            : action.objectType === 'curve'
              ? {vertices: 8, edges: 7, faces: 0}
              : null,
        properties: {
          shading: action.objectType === 'mesh' ? 'auto-smooth' : 'flat',
          autoSmoothAngle: 30,
          showWireframe: false,
          showNameInViewport: false,
          showAxes: action.objectType === 'empty',
          castShadows: action.objectType === 'mesh' || action.objectType === 'light',
          lockTransform: false,
          material: {...DEMO_MATERIALS[action.objectType === 'mesh' ? 1 : 5]},
        },
        modifierIds: [],
      };
      return {
        ...state,
        demo: {
          ...state.demo,
          collections: state.demo.collections.map((c) =>
            c.id === colId ? {...c, expanded: true} : c
          ),
          objects: [...state.demo.objects, newObj],
          activeObjectId: newId,
          selectedObjectIds: [newId],
        },
        notice: makeNotice(`Objeto demo "${newName}" añadido`, 'accent'),
      };
    }

    case 'DELETE_OBJECT': {
      const target = state.demo.objects.find((o) => o.id === action.objectId);
      if (!target) return state;
      const removedMods = state.demo.modifiers.filter((m) => m.objectId === action.objectId);
      const remainingObjects = state.demo.objects
        .filter((o) => o.id !== action.objectId)
        .map((o) => (o.parentId === action.objectId ? {...o, parentId: null} : o));
      const remainingMods = state.demo.modifiers
        .filter((m) => m.objectId !== action.objectId)
        .map((m) =>
          m.type === 'boolean' && m.params.targetObjectId === action.objectId
            ? {...m, params: {...m.params, targetObjectId: null}}
            : m
        );
      const nextActive =
        state.demo.activeObjectId === action.objectId
          ? remainingObjects[0]?.id ?? null
          : state.demo.activeObjectId;

      return {
        ...state,
        demo: {
          ...state.demo,
          objects: remainingObjects,
          modifiers: remainingMods,
          activeObjectId: nextActive,
          selectedObjectIds: nextActive ? [nextActive] : [],
          deletedHistory: [
            {object: target, modifiers: removedMods},
            ...state.demo.deletedHistory,
          ].slice(0, 8),
        },
        notice: makeNotice(`"${target.name}" eliminado (DEMO)`, 'warning'),
      };
    }

    case 'UNDO_DELETE_OBJECT': {
      const last = state.demo.deletedHistory[0];
      if (!last) return state;
      return {
        ...state,
        demo: {
          ...state.demo,
          objects: [...state.demo.objects, last.object],
          modifiers: [...state.demo.modifiers, ...last.modifiers],
          activeObjectId: last.object.id,
          selectedObjectIds: [last.object.id],
          deletedHistory: state.demo.deletedHistory.slice(1),
        },
        notice: makeNotice(`"${last.object.name}" restaurado`, 'accent'),
      };
    }

    case 'UPDATE_TRANSFORM': {
      return {
        ...state,
        demo: {
          ...state.demo,
          objects: state.demo.objects.map((o) => {
            if (o.id !== action.objectId || o.properties.lockTransform) return o;
            return {
              ...o,
              transform: {
                ...o.transform,
                [action.field]: action.value,
              },
            };
          }),
        },
      };
    }

    case 'TOGGLE_UNIFORM_SCALE': {
      return {
        ...state,
        demo: {
          ...state.demo,
          objects: state.demo.objects.map((o) =>
            o.id === action.objectId
              ? {
                  ...o,
                  transform: {
                    ...o.transform,
                    uniformScaleLocked: !o.transform.uniformScaleLocked,
                  },
                }
              : o
          ),
        },
      };
    }

    case 'UPDATE_DIMENSIONS': {
      return {
        ...state,
        demo: {
          ...state.demo,
          objects: state.demo.objects.map((o) => {
            if (o.id !== action.objectId || o.properties.lockTransform) return o;
            const safeScale = (dim: number, base: number) =>
              base > 0.0001 ? Math.max(0.001, Number((dim / base).toFixed(4))) : 1;
            return {
              ...o,
              transform: {
                ...o.transform,
                scale: {
                  x: safeScale(action.value.x, o.baseDimensions.x),
                  y: safeScale(action.value.y, o.baseDimensions.y),
                  z: safeScale(action.value.z, o.baseDimensions.z),
                },
              },
            };
          }),
        },
      };
    }

    case 'RESET_TRANSFORM': {
      return {
        ...state,
        demo: {
          ...state.demo,
          objects: state.demo.objects.map((o) => {
            if (o.id !== action.objectId || o.properties.lockTransform) return o;
            const field = action.field;
            return {
              ...o,
              transform: {
                ...o.transform,
                position: !field || field === 'position' ? {x: 0, y: 0, z: 0} : o.transform.position,
                rotation: !field || field === 'rotation' ? {x: 0, y: 0, z: 0} : o.transform.rotation,
                scale: !field || field === 'scale' ? {x: 1, y: 1, z: 1} : o.transform.scale,
              },
            };
          }),
        },
        notice: makeNotice('Transformación restablecida (DEMO)'),
      };
    }

    case 'UPDATE_OBJECT_PROPERTIES': {
      return {
        ...state,
        demo: {
          ...state.demo,
          objects: state.demo.objects.map((o) =>
            o.id === action.objectId
              ? {...o, properties: {...o.properties, ...action.patch}}
              : o
          ),
        },
      };
    }

    case 'UPDATE_OBJECT_MATERIAL': {
      return {
        ...state,
        demo: {
          ...state.demo,
          objects: state.demo.objects.map((o) => {
            if (o.id !== action.objectId) return o;
            const preset = action.materialId
              ? DEMO_MATERIALS.find((m) => m.id === action.materialId)
              : undefined;
            const base = preset ? {...preset} : o.properties.material;
            return {
              ...o,
              properties: {
                ...o.properties,
                material: {...base, ...(action.patch ?? {})},
              },
            };
          }),
        },
      };
    }

    case 'ADD_MODIFIER': {
      const obj = state.demo.objects.find((o) => o.id === action.objectId);
      if (!obj || obj.type !== 'mesh') return state;
      const meta = MODIFIER_CATALOG.find((c) => c.type === action.modifierType);
      const count = state.demo.modifiers.filter(
        (m) => m.objectId === action.objectId && m.type === action.modifierType
      ).length;
      const modId = `mod-${action.modifierType}-${Date.now().toString(36)}`;
      const baseName = meta?.label ?? action.modifierType;
      const newMod = {
        id: modId,
        objectId: action.objectId,
        type: action.modifierType,
        name: count > 0 ? `${baseName}.${String(count).padStart(3, '0')}` : baseName,
        enabledViewport: true,
        enabledRender: true,
        expanded: true,
        params: createDefaultModifierParams(action.modifierType),
      } as SceneModifier;

      return {
        ...state,
        demo: {
          ...state.demo,
          modifiers: [...state.demo.modifiers, newMod],
          objects: state.demo.objects.map((o) =>
            o.id === action.objectId
              ? {...o, modifierIds: [...o.modifierIds, modId]}
              : o
          ),
        },
        notice: makeNotice(`Modificador ${newMod.name} añadido`, 'accent'),
      };
    }

    case 'REMOVE_MODIFIER': {
      const mod = state.demo.modifiers.find((m) => m.id === action.modifierId);
      if (!mod) return state;
      return {
        ...state,
        demo: {
          ...state.demo,
          modifiers: state.demo.modifiers.filter((m) => m.id !== action.modifierId),
          objects: state.demo.objects.map((o) =>
            o.id === mod.objectId
              ? {...o, modifierIds: o.modifierIds.filter((id) => id !== action.modifierId)}
              : o
          ),
        },
        notice: makeNotice(`Modificador ${mod.name} eliminado`),
      };
    }

    case 'DUPLICATE_MODIFIER': {
      const mod = state.demo.modifiers.find((m) => m.id === action.modifierId);
      if (!mod) return state;
      const copyId = `mod-${mod.type}-${Date.now().toString(36)}`;
      const copy: SceneModifier = {
        ...mod,
        id: copyId,
        name: `${mod.name} (Copia)`,
        params: {...mod.params},
      } as SceneModifier;
      return {
        ...state,
        demo: {
          ...state.demo,
          modifiers: [...state.demo.modifiers, copy],
          objects: state.demo.objects.map((o) => {
            if (o.id !== mod.objectId) return o;
            const idx = o.modifierIds.indexOf(mod.id);
            const next = [...o.modifierIds];
            next.splice(idx + 1, 0, copyId);
            return {...o, modifierIds: next};
          }),
        },
        notice: makeNotice(`Modificador duplicado`),
      };
    }

    case 'REORDER_MODIFIER': {
      return {
        ...state,
        demo: {
          ...state.demo,
          objects: state.demo.objects.map((o) => {
            if (o.id !== action.objectId) return o;
            const idx = o.modifierIds.indexOf(action.modifierId);
            if (idx === -1) return o;
            const targetIdx = action.direction === 'up' ? idx - 1 : idx + 1;
            if (targetIdx < 0 || targetIdx >= o.modifierIds.length) return o;
            const next = [...o.modifierIds];
            const [item] = next.splice(idx, 1);
            next.splice(targetIdx, 0, item);
            return {...o, modifierIds: next};
          }),
        },
      };
    }

    case 'TOGGLE_MODIFIER_VIEWPORT': {
      return {
        ...state,
        demo: {
          ...state.demo,
          modifiers: state.demo.modifiers.map((m) =>
            m.id === action.modifierId
              ? ({...m, enabledViewport: !m.enabledViewport} as SceneModifier)
              : m
          ),
        },
      };
    }

    case 'TOGGLE_MODIFIER_RENDER': {
      return {
        ...state,
        demo: {
          ...state.demo,
          modifiers: state.demo.modifiers.map((m) =>
            m.id === action.modifierId
              ? ({...m, enabledRender: !m.enabledRender} as SceneModifier)
              : m
          ),
        },
      };
    }

    case 'TOGGLE_MODIFIER_EXPANDED': {
      return {
        ...state,
        demo: {
          ...state.demo,
          modifiers: state.demo.modifiers.map((m) =>
            m.id === action.modifierId
              ? ({...m, expanded: !m.expanded} as SceneModifier)
              : m
          ),
        },
      };
    }

    case 'UPDATE_MODIFIER_PARAMS': {
      return {
        ...state,
        demo: {
          ...state.demo,
          modifiers: state.demo.modifiers.map((m) =>
            m.id === action.modifierId
              ? ({...m, params: {...m.params, ...action.patch}} as SceneModifier)
              : m
          ),
        },
      };
    }

    case 'SUBDIVIDE_MULTIRES': {
      return {
        ...state,
        demo: {
          ...state.demo,
          modifiers: state.demo.modifiers.map((m) => {
            if (m.id !== action.modifierId || m.type !== 'multiresolution') return m;
            const nextMax = Math.min(6, m.params.maxSubdividedLevel + 1);
            return {
              ...m,
              params: {
                ...m.params,
                maxSubdividedLevel: nextMax,
                levelViewport: nextMax,
                levelSculpt: nextMax,
                levelRender: nextMax,
              },
            };
          }),
        },
        notice: makeNotice('Nivel Multiresolution subdividido (DEMO)', 'accent'),
      };
    }

    case 'SET_ACTIVE_TOOL': {
      return {
        ...state,
        demo: {
          ...state.demo,
          activeToolId: action.toolId,
        },
      };
    }

    case 'SET_TOOL_PARAM': {
      return {
        ...state,
        demo: {
          ...state.demo,
          toolParams: {
            ...state.demo.toolParams,
            [action.toolId]: {
              ...state.demo.toolParams[action.toolId],
              [action.key]: action.value,
            },
          },
        },
      };
    }

    case 'RESET_TOOL_PARAMS': {
      const defaults = createInitialToolParams()[action.toolId];
      return {
        ...state,
        demo: {
          ...state.demo,
          toolParams: {
            ...state.demo.toolParams,
            [action.toolId]: defaults,
          },
        },
        notice: makeNotice('Parámetros de herramienta restablecidos'),
      };
    }

    case 'SET_ACTIVE_BRUSH': {
      return {
        ...state,
        demo: {
          ...state.demo,
          brush: {
            ...state.demo.brush,
            activeBrushId: action.brushId,
            ...action.defaults,
          },
        },
      };
    }

    case 'UPDATE_BRUSH': {
      return {
        ...state,
        demo: {
          ...state.demo,
          brush: {
            ...state.demo.brush,
            ...action.patch,
          },
        },
      };
    }

    case 'SET_ACTIVE_APP': {
      if (state.layoutMode === 'auto') {
        const auto = getAutoPanelsForApp(action.appId);
        let nextLayouts = state.layouts;
        if (auto.overrideVisible) {
          nextLayouts = state.layouts.map((l) => {
            if (l.id !== 'custom') return l;
            return {
              ...l,
              panels: l.panels.map((p) => ({
                ...p,
                visible: auto.overrideVisible!.includes(p.id),
                collapsed: false,
              })),
            };
          });
        }
        const targetLayout = nextLayouts.find((l) => l.id === auto.layoutId);
        const firstNonRail = targetLayout?.panels.find(
          (p) => p.visible && p.id !== 'toolbar'
        )?.id;
        return {
          ...state,
          activeAppId: action.appId,
          activeLayoutId: auto.layoutId,
          layouts: nextLayouts,
          preferences: {
            ...state.preferences,
            activeMobilePanelId: firstNonRail ?? state.preferences.activeMobilePanelId,
          },
        };
      }
      return {
        ...state,
        activeAppId: action.appId,
      };
    }

    case 'SET_ACTIVE_LAYOUT': {
      const target = state.layouts.find((l) => l.id === action.layoutId);
      if (!target) return state;
      const firstNonRail = target.panels
        .slice()
        .sort((a, b) => a.order - b.order)
        .find((p) => p.visible && p.id !== 'toolbar')?.id;
      return {
        ...state,
        activeLayoutId: action.layoutId,
        preferences: {
          ...state.preferences,
          activeMobilePanelId: firstNonRail ?? state.preferences.activeMobilePanelId,
        },
      };
    }

    case 'SET_LAYOUT_MODE': {
      if (action.mode === 'auto') {
        const auto = getAutoPanelsForApp(state.activeAppId);
        return {
          ...state,
          layoutMode: 'auto',
          activeLayoutId: auto.layoutId,
          notice: makeNotice('Modo automático activado'),
        };
      }
      return {
        ...state,
        layoutMode: 'custom',
        notice: makeNotice('Modo personalizado activado'),
      };
    }

    case 'TOGGLE_PANEL_VISIBLE': {
      const layouts = updateCurrentLayoutPanels(state, (panels) =>
        panels.map((p) => {
          if (p.id !== action.panelId) return p;
          const nextVis =
            action.forceVisible !== undefined ? action.forceVisible : !p.visible;
          return {...p, visible: nextVis, collapsed: nextVis ? false : p.collapsed};
        })
      );
      const current = layouts.find((l) => l.id === state.activeLayoutId);
      const toggled = current?.panels.find((p) => p.id === action.panelId);
      let nextMobile = state.preferences.activeMobilePanelId;
      if (toggled?.visible && toggled.id !== 'toolbar') {
        nextMobile = toggled.id;
      } else if (!toggled?.visible && nextMobile === action.panelId) {
        nextMobile =
          current?.panels.find((p) => p.visible && p.id !== 'toolbar')?.id ?? null;
      }
      return {
        ...state,
        layouts,
        preferences: {...state.preferences, activeMobilePanelId: nextMobile},
      };
    }

    case 'TOGGLE_PANEL_COLLAPSED': {
      return {
        ...state,
        layouts: updateCurrentLayoutPanels(state, (panels) =>
          panels.map((p) =>
            p.id === action.panelId ? {...p, collapsed: !p.collapsed} : p
          )
        ),
      };
    }

    case 'MOVE_PANEL_ORDER': {
      return {
        ...state,
        layouts: updateCurrentLayoutPanels(state, (panels) => {
          const visible = panels
            .filter((p) => p.visible && p.id !== 'toolbar')
            .sort((a, b) => a.order - b.order);
          const idx = visible.findIndex((p) => p.id === action.panelId);
          if (idx === -1) return panels;
          const swapIdx = action.direction === 'prev' ? idx - 1 : idx + 1;
          if (swapIdx < 0 || swapIdx >= visible.length) return panels;
          const a = visible[idx];
          const b = visible[swapIdx];
          return panels.map((p) => {
            if (p.id === a.id) return {...p, order: b.order};
            if (p.id === b.id) return {...p, order: a.order};
            return p;
          });
        }),
      };
    }

    case 'REORDER_PANEL_DROP': {
      if (action.sourceId === action.targetId) return state;
      return {
        ...state,
        layouts: updateCurrentLayoutPanels(state, (panels) => {
          const sorted = panels.slice().sort((a, b) => a.order - b.order);
          const srcIdx = sorted.findIndex((p) => p.id === action.sourceId);
          const tgtIdx = sorted.findIndex((p) => p.id === action.targetId);
          if (srcIdx === -1 || tgtIdx === -1) return panels;
          const [moved] = sorted.splice(srcIdx, 1);
          sorted.splice(tgtIdx, 0, moved);
          return sorted.map((p, idx) => ({...p, order: idx}));
        }),
      };
    }

    case 'SET_PANEL_WEIGHTS': {
      const map = new Map(action.updates.map((u) => [u.id, u.weight]));
      return {
        ...state,
        layouts: updateCurrentLayoutPanels(state, (panels) =>
          panels.map((p) => {
            const w = map.get(p.id);
            return w !== undefined ? {...p, weight: Math.max(0.55, Math.min(2.4, w))} : p;
          })
        ),
      };
    }

    case 'TOGGLE_PANEL_SPAN': {
      return {
        ...state,
        layouts: updateCurrentLayoutPanels(state, (panels) =>
          panels.map((p) =>
            p.id === action.panelId
              ? {...p, weight: p.weight > 1.35 ? 1 : 1.65}
              : p
          )
        ),
      };
    }

    case 'SAVE_CUSTOM_LAYOUT': {
      const cleanName = action.name.trim();
      if (!cleanName) return state;
      const current = state.layouts.find((l) => l.id === state.activeLayoutId);
      if (!current) return state;
      const id = `saved-${Date.now().toString(36)}` as LayoutId;
      const newLayout: LayoutDefinition = {
        id,
        name: cleanName,
        description: `Guardada el ${new Date().toLocaleDateString('es-ES')}`,
        builtIn: false,
        createdAt: new Date().toISOString(),
        panels: current.panels.map((p) => ({...p})),
      };
      return {
        ...state,
        layoutMode: 'custom',
        activeLayoutId: id,
        layouts: [...state.layouts, newLayout],
        notice: makeNotice(`Distribución "${cleanName}" guardada`, 'accent'),
      };
    }

    case 'DELETE_SAVED_LAYOUT': {
      const target = state.layouts.find((l) => l.id === action.layoutId);
      if (!target || target.builtIn) return state;
      const remaining = state.layouts.filter((l) => l.id !== action.layoutId);
      return {
        ...state,
        layouts: remaining,
        activeLayoutId:
          state.activeLayoutId === action.layoutId ? 'modeling' : state.activeLayoutId,
        notice: makeNotice(`Distribución "${target.name}" eliminada`),
      };
    }

    case 'RESET_LAYOUTS': {
      const builtIns = createBuiltInLayouts();
      return {
        ...state,
        layouts: builtIns,
        activeLayoutId: 'modeling',
        layoutMode: 'auto',
        preferences: {...state.preferences, activeMobilePanelId: 'outliner'},
        notice: makeNotice('Distribuciones restablecidas por defecto'),
      };
    }

    case 'RESET_DEMO_SCENE': {
      const fresh = createInitialDemoScene();
      return {
        ...state,
        demo: {
          sceneName: fresh.sceneName,
          collections: fresh.collections,
          objects: fresh.objects,
          modifiers: fresh.modifiers,
          activeObjectId: fresh.activeObjectId,
          selectedObjectIds: fresh.selectedObjectIds,
          activeToolId: 'select',
          toolParams: createInitialToolParams(),
          brush: createInitialBrushState(),
          deletedHistory: [],
        },
        notice: makeNotice('Escena de demostración restablecida', 'accent'),
      };
    }

    case 'UPDATE_PREFERENCES': {
      return {
        ...state,
        preferences: {...state.preferences, ...action.patch},
      };
    }

    case 'SET_NOTICE': {
      return {...state, notice: action.notice};
    }

    default:
      return state;
  }
}
