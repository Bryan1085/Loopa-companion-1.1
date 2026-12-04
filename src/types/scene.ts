export interface Vec3 {
  x: number;
  y: number;
  z: number;
}

export type SceneObjectType =
  | 'mesh'
  | 'curve'
  | 'light'
  | 'camera'
  | 'empty';

export type ShadingMode = 'smooth' | 'flat' | 'auto-smooth';

export interface ObjectTransform {
  position: Vec3;
  rotation: Vec3; // degrees
  scale: Vec3;
  uniformScaleLocked: boolean;
}

export interface ObjectMaterialSummary {
  id: string;
  name: string;
  baseColor: string;
  roughness: number;
  metallic: number;
}

export interface ObjectGeneralProperties {
  shading: ShadingMode;
  autoSmoothAngle: number;
  showWireframe: boolean;
  showNameInViewport: boolean;
  showAxes: boolean;
  castShadows: boolean;
  lockTransform: boolean;
  material: ObjectMaterialSummary;
}

export interface ObjectMeshStats {
  vertices: number;
  edges: number;
  faces: number;
}

export interface SceneObject {
  id: string;
  name: string;
  type: SceneObjectType;
  collectionId: string;
  parentId: string | null;
  visible: boolean;
  selectable: boolean;
  transform: ObjectTransform;
  /** Unscaled reference dimensions in meters (used to compute live dimensions = base * scale). */
  baseDimensions: Vec3;
  stats: ObjectMeshStats | null;
  properties: ObjectGeneralProperties;
  modifierIds: string[];
}

export interface SceneCollection {
  id: string;
  name: string;
  expanded: boolean;
  visible: boolean;
  colorTag?: string;
}

export interface DemoSceneSnapshot {
  sceneName: string;
  unitSystem: 'metric' | 'imperial';
  collections: SceneCollection[];
  objects: SceneObject[];
  activeObjectId: string | null;
  selectedObjectIds: string[];
}
