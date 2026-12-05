import type {AnyBridgeMessage, MessageEnvelope} from './messages';
import {COMPANION_PROTOCOL_VERSION, type PairingQRPayload, type TransportKind} from './types';

let seqCounter = 0;

const SENSITIVE_KEY_PATTERN =
  /^(k|token|tkn|secret|password|passcode|pin|code|auth|authkey|auth_key|apikey|api_key|credential|sessionkey|session_key|sessiontoken|session_token|authtoken|auth_token|pairingtoken|pairing_token|invitetoken|invite_token|accesstoken|access_token|pairingcode|pairing_code|paircode|refreshtoken|refresh_token)$/i;

const FORBIDDEN_PROTO_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

export function nextMessageId(prefix = 'msg'): string {
  seqCounter += 1;
  return `${prefix}-${Date.now().toString(36)}-${seqCounter.toString(36)}`;
}

/**
 * Masks secret tokens for safe display in UI diagnostics and logs.
 * Never returns the full unmasked secret.
 */
export function maskSecretToken(token: string | null | undefined): string {
  if (!token) return '(vacío)';
  const trimmed = token.trim();
  if (!trimmed) return '(vacío)';
  if (trimmed.length <= 4) return '••••';
  if (trimmed.length <= 10) {
    return `${trimmed.slice(0, 2)}••••${trimmed.slice(-2)} (${trimmed.length} car.)`;
  }
  return `${trimmed.slice(0, 4)}••••${trimmed.slice(-4)} (${trimmed.length} car.)`;
}

/**
 * Deeply clones a payload object while masking any secret/token field values
 * so protocol logs and diagnostics never store or display raw credentials.
 */
export function redactSensitivePayload<T>(value: T, depth = 0): T {
  if (depth > 8 || value === null || value === undefined) return value;
  if (typeof value !== 'object') return value;
  if (Array.isArray(value)) {
    return value.map((item) => redactSensitivePayload(item, depth + 1)) as unknown as T;
  }
  const source = value as Record<string, unknown>;
  const safe: Record<string, unknown> = {};
  for (const key of Object.keys(source)) {
    if (FORBIDDEN_PROTO_KEYS.has(key)) continue;
    const val = source[key];
    if (SENSITIVE_KEY_PATTERN.test(key) && (typeof val === 'string' || typeof val === 'number')) {
      safe[key] = maskSecretToken(String(val));
    } else {
      safe[key] = redactSensitivePayload(val, depth + 1);
    }
  }
  return safe as T;
}

export function createEnvelope<TType extends string, TPayload>(
  type: TType,
  payload: TPayload,
  source: 'companion' | 'host' = 'companion',
  correlationId?: string
): MessageEnvelope<TType, TPayload> {
  return {
    id: nextMessageId(type.split('.')[0]),
    version: COMPANION_PROTOCOL_VERSION,
    type,
    timestamp: Date.now(),
    source,
    ...(correlationId ? {correlationId} : {}),
    payload,
  };
}

export function serializeBridgeMessage(message: AnyBridgeMessage): string {
  return JSON.stringify(message);
}

export function parseBridgeMessage(raw: string): AnyBridgeMessage | null {
  try {
    const parsed: unknown = JSON.parse(raw);
    if (
      typeof parsed === 'object' &&
      parsed !== null &&
      !Array.isArray(parsed) &&
      Object.prototype.hasOwnProperty.call(parsed, 'id') &&
      Object.prototype.hasOwnProperty.call(parsed, 'version') &&
      Object.prototype.hasOwnProperty.call(parsed, 'type') &&
      Object.prototype.hasOwnProperty.call(parsed, 'timestamp') &&
      Object.prototype.hasOwnProperty.call(parsed, 'payload')
    ) {
      return parsed as AnyBridgeMessage;
    }
    return null;
  } catch {
    return null;
  }
}

export function buildWebSocketEndpoint(options: {
  host: string;
  port: number;
  transport: TransportKind;
  path?: string;
  endpoint?: string;
}): string {
  if (options.endpoint) {
    try {
      const parsed = new URL(options.endpoint.trim());
      if (parsed.protocol === 'ws:' || parsed.protocol === 'wss:') {
        return parsed.toString();
      }
    } catch {
      // Fall through to host/port assembly
    }
  }

  const scheme = options.transport === 'webrtc' ? 'wss' : 'ws';
  const rawHost = options.host.trim();
  const formattedHost =
    rawHost.includes(':') && !rawHost.startsWith('[') ? `[${rawHost}]` : rawHost;
  const rawPath = (options.path ?? '/loopa-bridge').trim();
  const normalizedPath = rawPath.startsWith('/') ? rawPath : `/${rawPath}`;
  return `${scheme}://${formattedHost}:${options.port}${normalizedPath}`;
}

function randomHex(byteCount: number): string {
  const bytes = new Uint8Array(byteCount);
  if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
    crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < bytes.length; i += 1) {
      bytes[i] = Math.floor(Math.random() * 256);
    }
  }
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

export function buildPairingQRPayload(options: {
  host: string;
  port: number;
  transport: TransportKind;
  deviceName: string;
  sessionToken: string;
  sessionId?: string;
  hostDeviceId?: string;
  path?: string;
  ttlMinutes?: number;
}): PairingQRPayload {
  const ttlMs = (options.ttlMinutes ?? 5) * 60 * 1000;
  const path = options.path ?? '/loopa-bridge';
  return {
    protocol: 'loopa-bridge',
    version: COMPANION_PROTOCOL_VERSION,
    sessionId: options.sessionId ?? `ses-${randomHex(6)}`,
    hostDeviceId: options.hostDeviceId ?? `dev-${randomHex(4)}`,
    deviceName: options.deviceName,
    sessionToken: options.sessionToken,
    transport: options.transport,
    host: options.host,
    port: options.port,
    path,
    expiresAt: Date.now() + ttlMs,
  };
}

export function serializePairingURI(payload: PairingQRPayload): string {
  const params = new URLSearchParams({
    v: payload.version,
    sid: payload.sessionId,
    did: payload.hostDeviceId,
    d: payload.deviceName,
    t: payload.transport,
    h: payload.host,
    p: String(payload.port),
    k: payload.sessionToken,
    exp: String(payload.expiresAt),
  });
  if (payload.path && payload.path !== '/loopa-bridge') {
    params.set('path', payload.path);
  }
  return `loopa-companion://pair?${params.toString()}`;
}

export const CANONICAL_QR_SPEC_JSON = JSON.stringify(
  {
    protocol: 'loopa-bridge',
    version: COMPANION_PROTOCOL_VERSION,
    sessionId: 'ses-a1b2c3d4e5f6',
    hostDeviceId: 'loopa-ipad-01',
    deviceName: 'LOOPA 2.1 Studio',
    sessionToken: '<TOKEN_TEMPORAL_UNICO_MIN_6_CAR>',
    transport: 'websocket',
    host: '<IP_LOCAL_REAL_DEL_HOST>',
    port: 9470,
    path: '/loopa-bridge',
    expiresAt: 1796500000000,
  },
  null,
  2
);

export const CANONICAL_QR_SPEC_URI =
  'loopa-companion://pair?v=1.0.0&sid=ses-a1b2c3d4e5f6&did=loopa-ipad-01&d=LOOPA+2.1+Studio&t=websocket&h=<IP_LOCAL_REAL>&p=9470&k=<TOKEN_TEMPORAL>&exp=1796500000000';
