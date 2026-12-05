import type {
  ModifierParamsMap,
  ModifierType,
  SceneCollection,
  SceneModifier,
  SceneObject,
  ToolDefinition,
  ToolId,
  ToolParamValue,
  Vec3,
} from '../types';
import type {BridgeDeviceInfo} from './types';

export interface MessageEnvelope<TType extends string, TPayload> {
  id: string;
  version: string;
  type: TType;
  timestamp: number;
  source: 'companion' | 'host';
  correlationId?: string;
  payload: TPayload;
}

/* ── Session & Pairing ─────────────────────────────────────────────── */

export type HelloMessage = MessageEnvelope<
  'session.hello',
  {
    clientId: string;
    clientName: string;
    deviceType: 'phone' | 'tablet' | 'desktop';
    capabilities: string[];
  }
>;

export type PairRequestMessage = MessageEnvelope<
  'session.pair.request',
  {
    sessionToken: string;
    sessionId?: string;
    hostDeviceId?: string;
    clientId: string;
    clientName: string;
  }
>;

export type PairAckMessage = MessageEnvelope<
  'session.pair.ack',
  {
    accepted: boolean;
    sessionId?: string;
    device?: BridgeDeviceInfo;
    authToken?: string;
    reason?: string;
  }
>;

export type HeartbeatMessage = MessageEnvelope<
  'session.heartbeat',
  {
    seq: number;
  }
>;

/* ── Inbound Remote State Sync (Host -> Companion) ─────────────────── */

export type AppStateSnapshotMessage = MessageEnvelope<
  'state.snapshot',
  {
    appId: string;
    appName: string;
    appVersion: string;
    sceneName: string;
    activeMode: 'object' | 'edit' | 'sculpt' | 'uv';
    activeToolId: ToolId;
    activeObjectId: string | null;
    selectedObjectIds: string[];
  }
>;

export type SceneHierarchyMessage = MessageEnvelope<
  'scene.hierarchy',
  {
    collections: SceneCollection[];
    objects: SceneObject[];
    modifiers: SceneModifier[];
  }
>;

export type ToolsCatalogMessage = MessageEnvelope<
  'tools.catalog',
  {
    tools: ToolDefinition[];
    activeToolId: ToolId;
  }
>;

export type ObjectUpdateMessage = MessageEnvelope<
  'scene.object.update',
  {
    objectId: string;
    patch: Partial<SceneObject>;
  }
>;

export type ModifierUpdateMessage = MessageEnvelope<
  'scene.modifier.update',
  {
    objectId: string;
    modifierId: string;
    patch: Partial<SceneModifier>;
  }
>;

/* ── Outbound Commands & Parameter Changes (Companion -> Host) ─────── */

export type BridgeCommandName =
  | 'scene.selectObject'
  | 'scene.toggleVisibility'
  | 'scene.toggleSelectable'
  | 'scene.toggleCollection'
  | 'scene.renameObject'
  | 'scene.deleteObject'
  | 'scene.createObject'
  | 'tool.activate'
  | 'tool.execute'
  | 'brush.activate'
  | 'transform.reset'
  | 'modifier.add'
  | 'modifier.remove'
  | 'modifier.reorder'
  | 'modifier.duplicate'
  | 'modifier.toggleViewport'
  | 'modifier.multiresSubdivide'
  | 'app.switchContext';

export type CommandMessage = MessageEnvelope<
  'command.dispatch',
  {
    command: BridgeCommandName;
    targetId?: string;
    args?: Record<string, unknown>;
  }
>;

export type ParameterChangeTarget =
  | {scope: 'transform'; objectId: string; field: 'position' | 'rotation' | 'scale'; value: Vec3}
  | {scope: 'dimensions'; objectId: string; value: Vec3}
  | {scope: 'property'; objectId: string; key: string; value: unknown}
  | {
      scope: 'modifier';
      objectId: string;
      modifierId: string;
      modifierType: ModifierType;
      patch: Partial<ModifierParamsMap[ModifierType]>;
    }
  | {scope: 'tool'; toolId: ToolId; key: string; value: ToolParamValue}
  | {scope: 'brush'; key: string; value: unknown};

export type ParameterChangeMessage = MessageEnvelope<
  'param.change',
  ParameterChangeTarget
>;

/* ── Confirmations & Errors ────────────────────────────────────────── */

export type CommandAckMessage = MessageEnvelope<
  'command.ack',
  {
    commandId: string;
    ok: boolean;
    message?: string;
    revision?: number;
  }
>;

export type ProtocolErrorMessage = MessageEnvelope<
  'protocol.error',
  {
    code:
      | 'UNSUPPORTED_VERSION'
      | 'UNAUTHORIZED'
      | 'INVALID_PAYLOAD'
      | 'TARGET_NOT_FOUND'
      | 'TRANSPORT_UNAVAILABLE';
    message: string;
  }
>;

export type InboundBridgeMessage =
  | PairAckMessage
  | HeartbeatMessage
  | AppStateSnapshotMessage
  | SceneHierarchyMessage
  | ToolsCatalogMessage
  | ObjectUpdateMessage
  | ModifierUpdateMessage
  | CommandAckMessage
  | ProtocolErrorMessage;

export type OutboundBridgeMessage =
  | HelloMessage
  | PairRequestMessage
  | HeartbeatMessage
  | CommandMessage
  | ParameterChangeMessage;

export type AnyBridgeMessage = InboundBridgeMessage | OutboundBridgeMessage;
