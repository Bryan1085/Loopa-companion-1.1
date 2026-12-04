import type {AnyBridgeMessage, MessageEnvelope} from './messages';
import {COMPANION_PROTOCOL_VERSION, type PairingQRPayload, type TransportKind} from './types';

let seqCounter = 0;

export function nextMessageId(prefix = 'msg'): string {
  seqCounter += 1;
  return `${prefix}-${Date.now().toString(36)}-${seqCounter.toString(36)}`;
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
      'id' in parsed &&
      'version' in parsed &&
      'type' in parsed &&
      'timestamp' in parsed &&
      'payload' in parsed
    ) {
      return parsed as AnyBridgeMessage;
    }
    return null;
  } catch {
    return null;
  }
}

export function buildPairingQRPayload(options: {
  host: string;
  port: number;
  transport: TransportKind;
  deviceName: string;
  sessionToken: string;
  ttlMinutes?: number;
}): PairingQRPayload {
  const ttlMs = (options.ttlMinutes ?? 5) * 60 * 1000;
  return {
    protocol: 'loopa-bridge',
    version: COMPANION_PROTOCOL_VERSION,
    sessionToken: options.sessionToken,
    host: options.host,
    port: options.port,
    transport: options.transport,
    deviceName: options.deviceName,
    expiresAt: Date.now() + ttlMs,
  };
}

export function serializePairingURI(payload: PairingQRPayload): string {
  const params = new URLSearchParams({
    v: payload.version,
    t: payload.transport,
    h: payload.host,
    p: String(payload.port),
    k: payload.sessionToken,
  });
  return `loopa-companion://pair?${params.toString()}`;
}
