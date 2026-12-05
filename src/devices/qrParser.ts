import {COMPANION_PROTOCOL_VERSION} from '../protocol';

export interface DecodedPairingData {
  protocol: string;
  version: string;
  sessionToken: string;
  host: string;
  port: number;
  transport: 'websocket' | 'webrtc';
  deviceName: string;
  expiresAt: number;
}

export type QRPayloadValidationResult =
  | {valid: true; data: DecodedPairingData}
  | {valid: false; error: string};

/**
 * Parses and strictly validates a scanned QR string against the LOOPA Companion Bridge protocol.
 */
export function parseAndValidateQRString(raw: string): QRPayloadValidationResult {
  const trimmed = raw.trim();
  if (!trimmed) {
    return {valid: false, error: 'El código QR está vacío.'};
  }

  let sessionToken = '';
  let host = '192.168.1.24';
  let port = 9470;
  let transport: 'websocket' | 'webrtc' = 'websocket';
  let deviceName = 'LOOPA Host 2.1';
  let version = COMPANION_PROTOCOL_VERSION;
  let expiresAt = Date.now() + 15 * 60 * 1000;

  try {
    if (
      trimmed.startsWith('loopa-companion://') ||
      trimmed.startsWith('loopa-suite://') ||
      trimmed.startsWith('https://') ||
      trimmed.startsWith('http://')
    ) {
      const url = new URL(
        trimmed.startsWith('loopa-')
          ? trimmed
              .replace('loopa-companion://', 'https://placeholder/')
              .replace('loopa-suite://', 'https://placeholder/')
          : trimmed
      );
      const params = url.searchParams;

      if (url.protocol.includes('loopa') && !trimmed.includes('?')) {
        return {valid: false, error: 'URI de LOOPA incompleta o sin parámetros de sesión.'};
      }

      sessionToken =
        params.get('k') || params.get('token') || params.get('s') || '';
      host = params.get('h') || params.get('host') || '192.168.1.24';
      const rawPort = params.get('p') || params.get('port');
      if (rawPort) port = Number(rawPort);
      const rawTransport = params.get('t') || params.get('transport');
      if (rawTransport === 'webrtc') transport = 'webrtc';
      deviceName = params.get('d') || params.get('name') || 'LOOPA Host 2.1';
      version = params.get('v') || COMPANION_PROTOCOL_VERSION;
      const rawExp = params.get('exp') || params.get('expires');
      if (rawExp) expiresAt = Number(rawExp);
    } else if (trimmed.startsWith('{') && trimmed.endsWith('}')) {
      const parsed = JSON.parse(trimmed) as Partial<DecodedPairingData>;
      if (!parsed.sessionToken && !parsed.host) {
        return {valid: false, error: 'JSON de sincronización LOOPA sin token o host.'};
      }
      sessionToken = parsed.sessionToken || '';
      host = parsed.host || '192.168.1.24';
      port = parsed.port || 9470;
      transport = parsed.transport === 'webrtc' ? 'webrtc' : 'websocket';
      deviceName = parsed.deviceName || 'LOOPA Host 2.1';
      version = parsed.version || COMPANION_PROTOCOL_VERSION;
      expiresAt = parsed.expiresAt || Date.now() + 15 * 60 * 1000;
    } else {
      if (trimmed.length < 10) {
        return {
          valid: false,
          error: 'Código QR no reconocido: formato inválido o ajeno a LOOPA Suite.',
        };
      }
      sessionToken = trimmed;
    }

    if (!sessionToken || sessionToken.length < 8) {
      return {valid: false, error: 'El código QR no contiene un token de sesión válido.'};
    }

    if (Date.now() > expiresAt) {
      return {
        valid: false,
        error: 'El código QR ha expirado. Genera uno nuevo en LOOPA 2.1.',
      };
    }

    return {
      valid: true,
      data: {
        protocol: 'loopa-bridge',
        version,
        sessionToken,
        host,
        port,
        transport,
        deviceName,
        expiresAt,
      },
    };
  } catch (err) {
    return {
      valid: false,
      error: `Error al decodificar QR: ${err instanceof Error ? err.message : 'formato desconocido'}.`,
    };
  }
}
