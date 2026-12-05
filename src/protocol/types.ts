/**
 * Shared protocol types between LOOPA Companion and LOOPA Core (LOOPA 2.1+).
 * Kept free of React/DOM imports so this module can be extracted
 * directly into a shared workspace package (@loopa/companion-protocol).
 */

export const COMPANION_PROTOCOL_VERSION = '1.0.0';
export const SUPPORTED_PROTOCOL_MAJORS = [1, 2] as const;

export type ConnectionStatus =
  | 'disconnected'
  | 'searching'
  | 'connecting'
  | 'connected'
  | 'reconnecting';

export type TransportKind = 'websocket' | 'webrtc';

export type SyncStageStatus = 'idle' | 'pending' | 'ok' | 'warning' | 'error';

export interface HandshakeStageState {
  status: SyncStageStatus;
  detail: string;
  updatedAt: number | null;
}

export interface BridgeHandshakeDiagnostics {
  sessionId: string | null;
  hostDeviceId: string | null;
  targetEndpoint: string | null;
  hostReached: HandshakeStageState;
  authenticated: HandshakeStageState;
  channelOpen: HandshakeStageState;
  bidirectionalVerified: HandshakeStageState;
  lastRttMs: number | null;
}

export interface BridgeDeviceInfo {
  deviceId: string;
  name: string;
  platform: 'windows' | 'macos' | 'linux' | 'ipad' | 'android' | 'unknown';
  host: string;
  port: number;
  transport: TransportKind;
  detectedApp: string;
  appVersion: string;
  protocolVersion: string;
  lastSeenAt: number;
  paired: boolean;
}

/**
 * Canonical shared QR pairing payload specification (LOOPA 2.1 <-> LOOPA Companion).
 */
export interface PairingQRPayload {
  protocol: 'loopa-bridge';
  version: string;
  sessionId: string;
  hostDeviceId: string;
  deviceName: string;
  sessionToken: string;
  transport: TransportKind;
  host: string;
  port: number;
  path?: string;
  endpoint?: string;
  expiresAt: number;
}

export interface ReconnectPolicy {
  enabled: boolean;
  maxAttempts: number;
  initialDelayMs: number;
  maxDelayMs: number;
  backoffMultiplier: number;
}

export interface RemoteSessionState {
  status: ConnectionStatus;
  connectedDevice: BridgeDeviceInfo | null;
  detectedAppName: string | null;
  detectedAppVersion: string | null;
  discoveredDevices: BridgeDeviceInfo[];
  lastError: string | null;
  lastScanAt: number | null;
  reconnectAttempt: number;
  transport: TransportKind;
  endpointUrl: string;
  handshake: BridgeHandshakeDiagnostics;
}

export interface QueuedProtocolRecord {
  id: string;
  type: string;
  direction: 'outbound' | 'inbound';
  timestamp: number;
  delivered: boolean;
  reason: string;
  payload: unknown;
}
