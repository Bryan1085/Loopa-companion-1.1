/**
 * Shared protocol types between LOOPA Companion and LOOPA Core.
 * Kept free of React/DOM imports so this module can be extracted
 * directly into a shared workspace package (@loopa/companion-protocol).
 */

export const COMPANION_PROTOCOL_VERSION = '1.0.0';

export type ConnectionStatus =
  | 'disconnected'
  | 'searching'
  | 'connecting'
  | 'connected'
  | 'reconnecting';

export type TransportKind = 'websocket' | 'webrtc';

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

export interface PairingQRPayload {
  protocol: 'loopa-bridge';
  version: string;
  sessionToken: string;
  host: string;
  port: number;
  transport: TransportKind;
  deviceName: string;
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
