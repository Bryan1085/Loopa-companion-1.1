import type {
  LoopaAppDescriptor,
  ObjectMaterialSummary,
  SceneCollection,
  SceneModifier,
  SceneObject,
} from '../types';

export const LOOPA_SUITE_APPS: LoopaAppDescriptor[] = [
  {
    id: 'loopa-model',
    name: 'LOOPA 2.1',
    shortName: 'LOOPA 2.1',
    versionLabel: '2.1 (Demo)',
    recommendedLayout: 'modeling',
    recommendedPanels: 'Toolbar · Outliner · Modifiers',
  },
  {
    id: 'loopa-sculpt',
    name: 'LOOPA Sculpt',
    shortName: 'Sculpt',
    versionLabel: '2.1 (Demo)',
    recommendedLayout: 'sculpting',
    recommendedPanels: 'Brush Controls · Tool Settings',
  },
  {
    id: 'loopa-uv',
    name: 'LOOPA UV',
    shortName: 'UV',
    versionLabel: '2.1 (Demo)',
    recommendedLayout: 'custom',
    recommendedPanels: 'Toolbar · Tool Settings · Properties',
  },
  {
    id: 'loopa-scene',
    name: 'LOOPA Scene',
    shortName: 'Scene',
    versionLabel: '2.1 (Demo)',
    recommendedLayout: 'custom',
    recommendedPanels: 'Outliner · Transform · Properties',
  },
];

export const DEMO_MATERIALS: ObjectMaterialSummary[] = [
  {
    id: 'mat-anodized',
    name: 'Aluminio Anodizado',
    baseColor: '#2A312D',
    roughness: 0.34,
    metallic: 0.88,
  },
  {
    id: 'mat-carbon',
    name: 'Polímero Mate',
    baseColor: '#1E2220',
    roughness: 0.62,
    metallic: 0.12,
  },
  {
    id: 'mat-accent',
    name: 'Acabado Verde LOOPA',
    baseColor: '#22C55E',
    roughness: 0.28,
    metallic: 0.25,
  },
  {
    id: 'mat-optic',
    name: 'Vidrio Óptico AR',
    baseColor: '#4B6478',
    roughness: 0.06,
    metallic: 0.0,
  },
  {
    id: 'mat-clay',
    name: 'Arcilla Esculpido',
    baseColor: '#7C6E65',
    roughness: 0.72,
    metallic: 0.0,
  },
  {
    id: 'mat-none',
    name: 'Sin material',
    baseColor: '#6B7280',
    roughness: 0.5,
    metallic: 0.0,
  },
];

export interface DemoSceneDataset {
  sceneName: string;
  collections: SceneCollection[];
  objects: SceneObject[];
  modifiers: SceneModifier[];
  activeObjectId: string;
  selectedObjectIds: string[];
}

export function createInitialDemoScene(): DemoSceneDataset {
  const collections: SceneCollection[] = [
    {
      id: 'col-main',
      name: 'Ensamblaje Principal',
      expanded: true,
      visible: true,
    },
    {
      id: 'col-optics',
      name: 'Módulo Óptico',
      expanded: true,
      visible: true,
    },
    {
      id: 'col-studio',
      name: 'Iluminación y Cámaras',
      expanded: false,
      visible: true,
    },
  ];

  const objects: SceneObject[] = [
    {
      id: 'obj-chasis',
      name: 'Chasis_Superior',
      type: 'mesh',
      collectionId: 'col-main',
      parentId: null,
      visible: true,
      selectable: true,
      transform: {
        position: {x: 0.0, y: 0.0, z: 0.42},
        rotation: {x: 0.0, y: 0.0, z: 0.0},
        scale: {x: 1.0, y: 1.0, z: 1.0},
        uniformScaleLocked: false,
      },
      baseDimensions: {x: 1.48, y: 0.96, z: 0.34},
      stats: {vertices: 1842, edges: 3620, faces: 1784},
      properties: {
        shading: 'auto-smooth',
        autoSmoothAngle: 32,
        showWireframe: false,
        showNameInViewport: false,
        showAxes: false,
        castShadows: true,
        lockTransform: false,
        material: {...DEMO_MATERIALS[0]},
      },
      modifierIds: ['mod-mirror-1', 'mod-bevel-1', 'mod-subsurf-1'],
    },
    {
      id: 'obj-base',
      name: 'Carcasa_Base',
      type: 'mesh',
      collectionId: 'col-main',
      parentId: 'obj-chasis',
      visible: true,
      selectable: true,
      transform: {
        position: {x: 0.0, y: 0.0, z: 0.14},
        rotation: {x: 0.0, y: 0.0, z: 0.0},
        scale: {x: 1.0, y: 1.0, z: 1.0},
        uniformScaleLocked: false,
      },
      baseDimensions: {x: 1.42, y: 0.92, z: 0.22},
      stats: {vertices: 924, edges: 1812, faces: 892},
      properties: {
        shading: 'auto-smooth',
        autoSmoothAngle: 35,
        showWireframe: false,
        showNameInViewport: false,
        showAxes: false,
        castShadows: true,
        lockTransform: false,
        material: {...DEMO_MATERIALS[1]},
      },
      modifierIds: ['mod-solidify-1', 'mod-bevel-2'],
    },
    {
      id: 'obj-panel',
      name: 'Panel_Lateral',
      type: 'mesh',
      collectionId: 'col-main',
      parentId: 'obj-chasis',
      visible: true,
      selectable: true,
      transform: {
        position: {x: 0.68, y: 0.0, z: 0.32},
        rotation: {x: 0.0, y: 12.5, z: 0.0},
        scale: {x: 1.0, y: 1.0, z: 1.0},
        uniformScaleLocked: false,
      },
      baseDimensions: {x: 0.08, y: 0.72, z: 0.24},
      stats: {vertices: 312, edges: 604, faces: 294},
      properties: {
        shading: 'flat',
        autoSmoothAngle: 30,
        showWireframe: false,
        showNameInViewport: false,
        showAxes: false,
        castShadows: true,
        lockTransform: false,
        material: {...DEMO_MATERIALS[2]},
      },
      modifierIds: ['mod-mirror-2', 'mod-solidify-2'],
    },
    {
      id: 'obj-cutter',
      name: 'Cortador_Ventilacion',
      type: 'mesh',
      collectionId: 'col-main',
      parentId: null,
      visible: false,
      selectable: true,
      transform: {
        position: {x: 0.0, y: 0.36, z: 0.44},
        rotation: {x: 15.0, y: 0.0, z: 0.0},
        scale: {x: 0.64, y: 0.22, z: 0.18},
        uniformScaleLocked: false,
      },
      baseDimensions: {x: 1.0, y: 1.0, z: 1.0},
      stats: {vertices: 64, edges: 128, faces: 62},
      properties: {
        shading: 'flat',
        autoSmoothAngle: 30,
        showWireframe: true,
        showNameInViewport: true,
        showAxes: false,
        castShadows: false,
        lockTransform: false,
        material: {...DEMO_MATERIALS[5]},
      },
      modifierIds: [],
    },
    {
      id: 'obj-lens',
      name: 'Anillo_Lente',
      type: 'mesh',
      collectionId: 'col-optics',
      parentId: 'obj-gimbal',
      visible: true,
      selectable: true,
      transform: {
        position: {x: 0.0, y: -0.56, z: 0.36},
        rotation: {x: 90.0, y: 0.0, z: 0.0},
        scale: {x: 1.0, y: 1.0, z: 1.0},
        uniformScaleLocked: true,
      },
      baseDimensions: {x: 0.32, y: 0.32, z: 0.19},
      stats: {vertices: 768, edges: 1536, faces: 768},
      properties: {
        shading: 'smooth',
        autoSmoothAngle: 40,
        showWireframe: false,
        showNameInViewport: false,
        showAxes: false,
        castShadows: true,
        lockTransform: false,
        material: {...DEMO_MATERIALS[3]},
      },
      modifierIds: ['mod-boolean-1', 'mod-subsurf-2'],
    },
    {
      id: 'obj-grip',
      name: 'Empunadura_Sculpt',
      type: 'mesh',
      collectionId: 'col-optics',
      parentId: null,
      visible: true,
      selectable: true,
      transform: {
        position: {x: 0.0, y: 0.58, z: 0.28},
        rotation: {x: -18.0, y: 0.0, z: 0.0},
        scale: {x: 1.0, y: 1.0, z: 1.0},
        uniformScaleLocked: false,
      },
      baseDimensions: {x: 0.28, y: 0.24, z: 0.48},
      stats: {vertices: 4096, edges: 8190, faces: 4094},
      properties: {
        shading: 'smooth',
        autoSmoothAngle: 45,
        showWireframe: false,
        showNameInViewport: false,
        showAxes: false,
        castShadows: true,
        lockTransform: false,
        material: {...DEMO_MATERIALS[4]},
      },
      modifierIds: ['mod-multires-1'],
    },
    {
      id: 'obj-cable',
      name: 'Perfil_Cableado',
      type: 'curve',
      collectionId: 'col-optics',
      parentId: null,
      visible: true,
      selectable: true,
      transform: {
        position: {x: -0.24, y: -0.18, z: 0.31},
        rotation: {x: 0.0, y: 0.0, z: 0.0},
        scale: {x: 1.0, y: 1.0, z: 1.0},
        uniformScaleLocked: false,
      },
      baseDimensions: {x: 0.45, y: 0.52, z: 0.14},
      stats: {vertices: 24, edges: 23, faces: 0},
      properties: {
        shading: 'smooth',
        autoSmoothAngle: 30,
        showWireframe: false,
        showNameInViewport: false,
        showAxes: false,
        castShadows: false,
        lockTransform: false,
        material: {...DEMO_MATERIALS[1]},
      },
      modifierIds: [],
    },
    {
      id: 'obj-gimbal',
      name: 'Pivote_Gimbal',
      type: 'empty',
      collectionId: 'col-optics',
      parentId: null,
      visible: true,
      selectable: true,
      transform: {
        position: {x: 0.0, y: -0.48, z: 0.36},
        rotation: {x: 0.0, y: 0.0, z: 0.0},
        scale: {x: 0.4, y: 0.4, z: 0.4},
        uniformScaleLocked: true,
      },
      baseDimensions: {x: 0.5, y: 0.5, z: 0.5},
      stats: null,
      properties: {
        shading: 'flat',
        autoSmoothAngle: 30,
        showWireframe: false,
        showNameInViewport: true,
        showAxes: true,
        castShadows: false,
        lockTransform: false,
        material: {...DEMO_MATERIALS[5]},
      },
      modifierIds: [],
    },
    {
      id: 'obj-light-key',
      name: 'Luz_Principal_Area',
      type: 'light',
      collectionId: 'col-studio',
      parentId: null,
      visible: true,
      selectable: true,
      transform: {
        position: {x: 2.8, y: -2.4, z: 3.6},
        rotation: {x: 52.0, y: 0.0, z: 42.0},
        scale: {x: 1.8, y: 1.2, z: 1.0},
        uniformScaleLocked: false,
      },
      baseDimensions: {x: 1.0, y: 1.0, z: 0.05},
      stats: null,
      properties: {
        shading: 'flat',
        autoSmoothAngle: 30,
        showWireframe: false,
        showNameInViewport: false,
        showAxes: false,
        castShadows: true,
        lockTransform: false,
        material: {...DEMO_MATERIALS[5]},
      },
      modifierIds: [],
    },
    {
      id: 'obj-light-rim',
      name: 'Luz_Contorno',
      type: 'light',
      collectionId: 'col-studio',
      parentId: null,
      visible: true,
      selectable: false,
      transform: {
        position: {x: -2.2, y: 2.6, z: 2.1},
        rotation: {x: -38.0, y: 14.0, z: -140.0},
        scale: {x: 1.0, y: 2.2, z: 1.0},
        uniformScaleLocked: false,
      },
      baseDimensions: {x: 0.8, y: 0.8, z: 0.05},
      stats: null,
      properties: {
        shading: 'flat',
        autoSmoothAngle: 30,
        showWireframe: false,
        showNameInViewport: false,
        showAxes: false,
        castShadows: false,
        lockTransform: true,
        material: {...DEMO_MATERIALS[5]},
      },
      modifierIds: [],
    },
    {
      id: 'obj-cam',
      name: 'Camara_Producto',
      type: 'camera',
      collectionId: 'col-studio',
      parentId: null,
      visible: true,
      selectable: true,
      transform: {
        position: {x: 2.45, y: -3.15, z: 1.55},
        rotation: {x: 68.4, y: 0.0, z: 36.2},
        scale: {x: 1.0, y: 1.0, z: 1.0},
        uniformScaleLocked: true,
      },
      baseDimensions: {x: 0.36, y: 0.24, z: 0.28},
      stats: null,
      properties: {
        shading: 'flat',
        autoSmoothAngle: 30,
        showWireframe: false,
        showNameInViewport: false,
        showAxes: false,
        castShadows: false,
        lockTransform: false,
        material: {...DEMO_MATERIALS[5]},
      },
      modifierIds: [],
    },
  ];

  const modifiers: SceneModifier[] = [
    {
      id: 'mod-mirror-1',
      objectId: 'obj-chasis',
      type: 'mirror',
      name: 'Mirror',
      enabledViewport: true,
      enabledRender: true,
      expanded: true,
      params: {
        axisX: true,
        axisY: false,
        axisZ: false,
        bisectX: true,
        bisectY: false,
        bisectZ: false,
        clipping: true,
        mergeDistance: 0.002,
      },
    },
    {
      id: 'mod-bevel-1',
      objectId: 'obj-chasis',
      type: 'bevel',
      name: 'Bevel',
      enabledViewport: true,
      enabledRender: true,
      expanded: true,
      params: {
        amount: 0.018,
        segments: 3,
        profile: 0.55,
        limitMethod: 'angle',
        angleLimit: 30,
        clampOverlap: true,
        hardenNormals: true,
      },
    },
    {
      id: 'mod-subsurf-1',
      objectId: 'obj-chasis',
      type: 'subdivision',
      name: 'Subdivision Surface',
      enabledViewport: true,
      enabledRender: true,
      expanded: false,
      params: {
        algorithm: 'catmull-clark',
        levelsViewport: 2,
        levelsRender: 3,
        optimalDisplay: true,
        useCreases: true,
      },
    },
    {
      id: 'mod-solidify-1',
      objectId: 'obj-base',
      type: 'solidify',
      name: 'Solidify',
      enabledViewport: true,
      enabledRender: true,
      expanded: true,
      params: {
        mode: 'complex',
        thickness: 0.032,
        offset: -1.0,
        evenThickness: true,
        fillRim: true,
        onlyRim: false,
      },
    },
    {
      id: 'mod-bevel-2',
      objectId: 'obj-base',
      type: 'bevel',
      name: 'Bevel',
      enabledViewport: true,
      enabledRender: true,
      expanded: false,
      params: {
        amount: 0.012,
        segments: 2,
        profile: 0.5,
        limitMethod: 'angle',
        angleLimit: 35,
        clampOverlap: true,
        hardenNormals: false,
      },
    },
    {
      id: 'mod-mirror-2',
      objectId: 'obj-panel',
      type: 'mirror',
      name: 'Mirror',
      enabledViewport: true,
      enabledRender: true,
      expanded: true,
      params: {
        axisX: true,
        axisY: false,
        axisZ: false,
        bisectX: false,
        bisectY: false,
        bisectZ: false,
        clipping: false,
        mergeDistance: 0.001,
      },
    },
    {
      id: 'mod-solidify-2',
      objectId: 'obj-panel',
      type: 'solidify',
      name: 'Solidify',
      enabledViewport: true,
      enabledRender: true,
      expanded: false,
      params: {
        mode: 'simple',
        thickness: 0.016,
        offset: 0.0,
        evenThickness: true,
        fillRim: true,
        onlyRim: false,
      },
    },
    {
      id: 'mod-boolean-1',
      objectId: 'obj-lens',
      type: 'boolean',
      name: 'Boolean',
      enabledViewport: true,
      enabledRender: true,
      expanded: true,
      params: {
        operation: 'difference',
        targetObjectId: 'obj-cutter',
        solver: 'exact',
        selfIntersection: false,
      },
    },
    {
      id: 'mod-subsurf-2',
      objectId: 'obj-lens',
      type: 'subdivision',
      name: 'Subdivision Surface',
      enabledViewport: true,
      enabledRender: true,
      expanded: false,
      params: {
        algorithm: 'catmull-clark',
        levelsViewport: 2,
        levelsRender: 3,
        optimalDisplay: true,
        useCreases: false,
      },
    },
    {
      id: 'mod-multires-1',
      objectId: 'obj-grip',
      type: 'multiresolution',
      name: 'Multiresolution',
      enabledViewport: true,
      enabledRender: true,
      expanded: true,
      params: {
        levelViewport: 2,
        levelSculpt: 3,
        levelRender: 4,
        maxSubdividedLevel: 4,
        quality: 4,
        optimalDisplay: true,
      },
    },
  ];

  return {
    sceneName: 'Chasis_Modular_04.loopa',
    collections,
    objects,
    modifiers,
    activeObjectId: 'obj-chasis',
    selectedObjectIds: ['obj-chasis'],
  };
}

/** Computes estimated geometry counts in DEMO mode based on active modifiers. */
export function estimateModifiedStats(
  object: SceneObject,
  modifiers: SceneModifier[]
): {vertices: number; edges: number; faces: number} | null {
  if (!object.stats) return null;
  let {vertices, edges, faces} = object.stats;

  for (const mod of modifiers) {
    if (!mod.enabledViewport) continue;
    switch (mod.type) {
      case 'mirror': {
        const axes =
          (mod.params.axisX ? 1 : 0) +
          (mod.params.axisY ? 1 : 0) +
          (mod.params.axisZ ? 1 : 0);
        const factor = Math.pow(2, axes);
        vertices = Math.round(vertices * factor * (mod.params.clipping ? 0.94 : 1));
        edges = Math.round(edges * factor);
        faces = Math.round(faces * factor);
        break;
      }
      case 'bevel': {
        const mult = 1 + mod.params.segments * 0.35;
        vertices = Math.round(vertices * mult);
        edges = Math.round(edges * mult * 1.05);
        faces = Math.round(faces * mult);
        break;
      }
      case 'solidify': {
        vertices = vertices * 2;
        edges = edges * 2 + Math.round(vertices * 0.2);
        faces = faces * 2 + (mod.params.fillRim ? Math.round(faces * 0.15) : 0);
        break;
      }
      case 'subdivision': {
        const lvl = Math.min(mod.params.levelsViewport, 4);
        const factor = Math.pow(4, lvl);
        faces = faces * factor;
        edges = edges * factor;
        vertices = Math.round(vertices * factor * 0.92);
        break;
      }
      case 'multiresolution': {
        const lvl = Math.min(mod.params.levelViewport, 4);
        const factor = Math.pow(4, lvl);
        faces = faces * factor;
        edges = edges * factor;
        vertices = Math.round(vertices * factor * 0.95);
        break;
      }
      case 'boolean': {
        if (mod.params.targetObjectId) {
          vertices += 96;
          edges += 192;
          faces += 84;
        }
        break;
      }
    }
  }

  return {vertices, edges, faces};
}
