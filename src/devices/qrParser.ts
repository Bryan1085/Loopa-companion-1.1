import {
  buildWebSocketEndpoint,
  COMPANION_PROTOCOL_VERSION,
  maskSecretToken,
  redactSensitivePayload,
  SUPPORTED_PROTOCOL_MAJORS,
  type TransportKind,
} from '../protocol';

export type QRSourceFormat =
  | 'loopa-uri'
  | 'ws-url'
  | 'http-url'
  | 'json'
  | 'base64-json'
  | 'key-value'
  | 'unknown';

export type QRFieldStatus = 'ok' | 'alias' | 'missing' | 'invalid' | 'defaulted';

export type QRFailureCode =
  | 'EMPTY'
  | 'UNSAFE_SCHEME'
  | 'UNRECOGNIZED_FORMAT'
  | 'UNSUPPORTED_PROTOCOL_VERSION'
  | 'MISSING_TOKEN'
  | 'INVALID_TOKEN_FORMAT'
  | 'MISSING_CONNECTION_INFO'
  | 'INVALID_PORT'
  | 'EXPIRED'
  | 'INVALID_EXPIRATION'
  | 'PARSE_ERROR';

export interface QRFieldCheck {
  canonical: string;
  label: string;
  required: boolean;
  status: QRFieldStatus;
  matchedKey?: string;
  valuePreview?: string;
  note: string;
}

export interface QRDiagnosticReport {
  timestamp: number;
  valid: boolean;
  rawLength: number;
  detectedFormat: QRSourceFormat;
  detectedScheme: string | null;
  sanitizedPreview: string;
  foundKeys: string[];
  fieldChecks: QRFieldCheck[];
  failureCode?: QRFailureCode;
  errorMessage?: string;
  compatibilityHint: string;
  hasExplicitExpiration: boolean;
}

export interface DecodedPairingData {
  protocol: 'loopa-bridge';
  version: string;
  sessionId: string | null;
  hostDeviceId: string | null;
  deviceName: string;
  sessionToken: string;
  transport: TransportKind;
  host: string;
  port: number;
  path: string;
  endpoint: string;
  expiresAt: number | null;
  sourceFormat: QRSourceFormat;
  matchedKeys: Record<string, string>;
}

export type QRPayloadValidationResult =
  | {valid: true; data: DecodedPairingData; report: QRDiagnosticReport}
  | {valid: false; error: string; report: QRDiagnosticReport};

const BLOCKED_SCHEMES = /^(javascript|data|vbscript|file|blob):/i;
const LOOPA_SCHEMES = [
  'loopa-companion://',
  'loopa-suite://',
  'loopa-bridge://',
  'loopa2://',
  'loopa://',
];

const FORBIDDEN_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

const PLACEHOLDER_TOKENS = new Set([
  'null',
  'undefined',
  'none',
  'false',
  'true',
  'demo',
  'test',
  'example',
  'changeme',
  'placeholder',
  'token',
  'secret',
  '000000',
  '123456',
  'abcdef',
]);

const TOKEN_CHARSET = /^[A-Za-z0-9._~:/+=-]+$/;
const HOSTNAME_CHARSET = /^[A-Za-z0-9.:\-[\]]+$/;
const NESTED_CONTAINERS = ['payload', 'data', 'session', 'auth', 'connection', 'host', 'device', 'bridge', 'invite', 'sync', 'meta'];

const TOKEN_ALIASES = [
  'sessionToken',
  'session_token',
  'authToken',
  'auth_token',
  'pairingToken',
  'pairing_token',
  'inviteToken',
  'invite_token',
  'accessToken',
  'access_token',
  'token',
  'tkn',
  'k',
  'secret',
  'authKey',
  'auth_key',
  'sessionKey',
  'session_key',
  'pairingCode',
  'pairing_code',
  'pairCode',
  'pair_code',
  'passcode',
  'auth',
  'key',
  'code',
  'pin',
];

const SESSION_ID_ALIASES = [
  'sessionId',
  'session_id',
  'sid',
  'session',
  'roomId',
  'room_id',
  'room',
  'inviteId',
  'invite_id',
  'channelId',
  'channel_id',
  's',
];

const HOST_DEVICE_ID_ALIASES = [
  'hostDeviceId',
  'host_device_id',
  'deviceId',
  'device_id',
  'hostId',
  'host_id',
  'did',
  'peerId',
  'peer_id',
  'clientId',
  'client_id',
  'machineId',
  'machine_id',
];

const DEVICE_NAME_ALIASES = [
  'deviceName',
  'device_name',
  'hostName',
  'host_name',
  'name',
  'd',
  'label',
  'app',
  'appName',
  'app_name',
  'title',
];

const PROTOCOL_MARKER_ALIASES = [
  'protocol',
  'proto',
  'type',
  'app',
  'appId',
  'app_id',
  'suite',
  'service',
  'kind',
];

const VERSION_ALIASES = [
  'version',
  'protocolVersion',
  'protocol_version',
  'v',
  'ver',
  'schemaVersion',
  'schema_version',
];

const ENDPOINT_ALIASES = [
  'endpoint',
  'wsUrl',
  'ws_url',
  'wssUrl',
  'wss_url',
  'socketUrl',
  'socket_url',
  'bridgeUrl',
  'bridge_url',
  'signalingUrl',
  'signaling_url',
  'serverUrl',
  'server_url',
  'url',
  'ws',
  'wss',
  'server',
  'uri',
];

const HOST_ALIASES = [
  'host',
  'h',
  'ip',
  'localIp',
  'local_ip',
  'lanIp',
  'lan_ip',
  'hostname',
  'address',
  'addr',
  'ipv4',
];

const PORT_ALIASES = ['port', 'p', 'wsPort', 'ws_port', 'bridgePort', 'bridge_port'];

const PATH_ALIASES = ['path', 'wsPath', 'ws_path', 'route'];

const TRANSPORT_ALIASES = ['transport', 't', 'mode', 'channel', 'link', 'mechanism'];

const EXPIRATION_ALIASES = [
  'expiresAt',
  'expires_at',
  'exp',
  'expires',
  'expireAt',
  'expire_at',
  'validUntil',
  'valid_until',
  'expiration',
];

const TTL_ALIASES = ['ttl', 'ttlSeconds', 'ttl_seconds', 'expiresIn', 'expires_in'];

const SENSITIVE_PREVIEW_KEYS = new Set(TOKEN_ALIASES.map((k) => k.toLowerCase()));

interface FlatEntry {
  keyPath: string;
  leafKey: string;
  value: unknown;
}

function isPlainRecord(val: unknown): val is Record<string, unknown> {
  return typeof val === 'object' && val !== null && !Array.isArray(val);
}

function safeJsonParse(input: string): Record<string, unknown> | null {
  try {
    const parsed: unknown = JSON.parse(input);
    if (!isPlainRecord(parsed)) return null;
    return parsed;
  } catch {
    return null;
  }
}

function tryDecodeBase64Json(input: string): Record<string, unknown> | null {
  const cleaned = input.trim().replace(/-/g, '+').replace(/_/g, '/');
  if (cleaned.length < 16 || cleaned.length > 8192) return null;
  if (!/^[A-Za-z0-9+/=]+$/.test(cleaned)) return null;
  try {
    const padded = cleaned.padEnd(cleaned.length + ((4 - (cleaned.length % 4)) % 4), '=');
    const decoded = atob(padded);
    if (!decoded.trim().startsWith('{')) return null;
    return safeJsonParse(decoded);
  } catch {
    return null;
  }
}

function collectFlatEntries(
  obj: Record<string, unknown>,
  prefix = '',
  depth = 0
): FlatEntry[] {
  if (depth > 3) return [];
  const entries: FlatEntry[] = [];
  for (const key of Object.keys(obj)) {
    if (FORBIDDEN_KEYS.has(key)) continue;
    const value = obj[key];
    const keyPath = prefix ? `${prefix}.${key}` : key;
    if (isPlainRecord(value)) {
      if (NESTED_CONTAINERS.includes(key.toLowerCase()) || depth < 2) {
        entries.push(...collectFlatEntries(value, keyPath, depth + 1));
      }
    } else if (value !== undefined && value !== null) {
      entries.push({keyPath, leafKey: key, value});
    }
  }
  return entries;
}

function findEntryByAliases(
  entries: FlatEntry[],
  aliases: string[]
): {keyPath: string; leafKey: string; value: unknown; isCanonical: boolean} | null {
  // Prefer exact case-sensitive match in alias priority order, then case-insensitive
  for (let i = 0; i < aliases.length; i += 1) {
    const alias = aliases[i];
    const exact = entries.find((e) => e.leafKey === alias && String(e.value).trim() !== '');
    if (exact) {
      return {
        keyPath: exact.keyPath,
        leafKey: exact.leafKey,
        value: exact.value,
        isCanonical: i === 0 && !exact.keyPath.includes('.'),
      };
    }
  }
  const lowerAliases = aliases.map((a) => a.toLowerCase());
  for (let i = 0; i < lowerAliases.length; i += 1) {
    const alias = lowerAliases[i];
    const insensitive = entries.find(
      (e) => e.leafKey.toLowerCase() === alias && String(e.value).trim() !== ''
    );
    if (insensitive) {
      return {
        keyPath: insensitive.keyPath,
        leafKey: insensitive.leafKey,
        value: insensitive.value,
        isCanonical: false,
      };
    }
  }
  return null;
}

function sanitizeUrlPreview(rawUrl: string): string {
  const maskedQuery = rawUrl.replace(
    /([?&#])([^=&#\s]+)=([^&#\s]*)/g,
    (full, sep: string, key: string, val: string) => {
      if (SENSITIVE_PREVIEW_KEYS.has(key.toLowerCase())) {
        let decodedVal = val;
        try {
          decodedVal = decodeURIComponent(val);
        } catch {
          // keep raw length
        }
        return `${sep}${key}=${maskSecretToken(decodedVal)}`;
      }
      if (['payload', 'data', 'qr'].includes(key.toLowerCase()) && val.length > 24) {
        return `${sep}${key}=<payload:${val.length}car>`;
      }
      return full;
    }
  );
  return maskedQuery.length > 320 ? `${maskedQuery.slice(0, 320)}…` : maskedQuery;
}

function sanitizeUnknownPreview(raw: string): string {
  const compact = raw.replace(/[\r\n\t]+/g, ' ').trim();
  const maskedKv = compact.replace(
    /\b([A-Za-z_][A-Za-z0-9_]*)\s*([=:])\s*([^\s;,}&"']+)/g,
    (full, key: string, sep: string, val: string) => {
      if (SENSITIVE_PREVIEW_KEYS.has(key.toLowerCase())) {
        return `${key}${sep}${maskSecretToken(val)}`;
      }
      return full;
    }
  );
  if (maskedKv.length > 180) {
    return `${maskedKv.slice(0, 120)}… (${compact.length} car.)`;
  }
  return maskedKv;
}

function parseExpirationValue(raw: unknown): {
  valid: boolean;
  ms: number | null;
  note: string;
} {
  if (typeof raw === 'number') {
    if (!Number.isFinite(raw) || raw <= 0) {
      return {valid: false, ms: null, note: 'Valor numérico de expiración inválido.'};
    }
    if (raw < 1e12) {
      return {
        valid: true,
        ms: Math.round(raw * 1000),
        note: 'Normalizado desde Unix segundos a milisegundos.',
      };
    }
    return {valid: true, ms: Math.round(raw), note: 'Timestamp Unix en milisegundos.'};
  }

  if (typeof raw === 'string') {
    const trimmed = raw.trim();
    if (!trimmed) return {valid: false, ms: null, note: 'Campo de expiración vacío.'};
    if (/^\d+(\.\d+)?$/.test(trimmed)) {
      const num = Number(trimmed);
      if (!Number.isFinite(num) || num <= 0) {
        return {valid: false, ms: null, note: 'Timestamp numérico inválido.'};
      }
      if (num < 1e12) {
        return {
          valid: true,
          ms: Math.round(num * 1000),
          note: 'Normalizado desde Unix segundos a milisegundos.',
        };
      }
      return {valid: true, ms: Math.round(num), note: 'Timestamp Unix en milisegundos.'};
    }
    const isoParsed = Date.parse(trimmed);
    if (!Number.isNaN(isoParsed) && isoParsed > 0) {
      return {valid: true, ms: isoParsed, note: 'Normalizado desde fecha ISO-8601.'};
    }
    return {valid: false, ms: null, note: `Formato de fecha no reconocido: "${trimmed.slice(0, 32)}".`};
  }

  return {valid: false, ms: null, note: 'Tipo de dato de expiración no soportado.'};
}

function parseProtocolVersion(raw: string): {
  compatible: boolean;
  normalized: string;
  warning?: string;
} {
  const cleaned = raw.trim().replace(/^v/i, '');
  const match = cleaned.match(/^(\d+)(?:\.(\d+))?(?:\.(\d+))?$/);
  if (!match) {
    return {compatible: false, normalized: cleaned};
  }
  const major = Number(match[1]);
  const minor = match[2] ?? '0';
  const patch = match[3] ?? '0';
  const normalized = `${major}.${minor}.${patch}`;
  if (!SUPPORTED_PROTOCOL_MAJORS.includes(major as 1 | 2)) {
    return {compatible: false, normalized};
  }
  if (major === 2) {
    return {
      compatible: true,
      normalized,
      warning: `Versión v${normalized} detectada (compatible con modo puente v${COMPANION_PROTOCOL_VERSION}).`,
    };
  }
  return {compatible: true, normalized};
}

function parseUrlParamsIncludingHash(url: URL): FlatEntry[] {
  const entries: FlatEntry[] = [];
  url.searchParams.forEach((value, key) => {
    if (!FORBIDDEN_KEYS.has(key)) {
      entries.push({keyPath: key, leafKey: key, value});
    }
  });

  if (url.hash && url.hash.length > 1) {
    const hashBody = url.hash.slice(1);
    const queryIdx = hashBody.indexOf('?');
    const fragmentQuery = queryIdx >= 0 ? hashBody.slice(queryIdx + 1) : hashBody;
    if (fragmentQuery.includes('=')) {
      const hashParams = new URLSearchParams(fragmentQuery);
      hashParams.forEach((value, key) => {
        if (!FORBIDDEN_KEYS.has(key) && !entries.some((e) => e.leafKey === key)) {
          entries.push({keyPath: `#${key}`, leafKey: key, value});
        }
      });
    }
  }

  return entries;
}

function formatHostAndPortFromUrl(rawUrl: string): {
  valid: boolean;
  endpoint?: string;
  host?: string;
  port?: number;
  path?: string;
  inferredTransport?: TransportKind;
  error?: string;
} {
  try {
    const parsed = new URL(rawUrl.trim());
    if (
      parsed.protocol !== 'ws:' &&
      parsed.protocol !== 'wss:' &&
      parsed.protocol !== 'http:' &&
      parsed.protocol !== 'https:'
    ) {
      return {valid: false, error: `Esquema no permitido para conexión: ${parsed.protocol}`};
    }
    const hostname = parsed.hostname.replace(/^\[|\]$/g, '');
    if (!hostname || !HOSTNAME_CHARSET.test(hostname)) {
      return {valid: false, error: 'Nombre de host o IP inválido en el endpoint.'};
    }
    const defaultPort =
      parsed.protocol === 'wss:' || parsed.protocol === 'https:' ? 443 : 9470;
    const port = parsed.port ? Number(parsed.port) : defaultPort;
    if (!Number.isInteger(port) || port < 1 || port > 65535) {
      return {valid: false, error: `Puerto fuera de rango (1-65535): ${parsed.port}`};
    }
    const wsProtocol =
      parsed.protocol === 'wss:' || parsed.protocol === 'https:' ? 'wss:' : 'ws:';
    const path = parsed.pathname && parsed.pathname !== '/' ? parsed.pathname : '/loopa-bridge';
    const endpoint =
      parsed.protocol === 'ws:' || parsed.protocol === 'wss:'
        ? `${wsProtocol}//${parsed.hostname}:${port}${path}`
        : undefined;
    return {
      valid: true,
      endpoint,
      host: hostname,
      port,
      path,
      inferredTransport: wsProtocol === 'wss:' ? 'websocket' : 'websocket',
    };
  } catch {
    return {valid: false, error: 'URL de endpoint malformada.'};
  }
}

function buildFailResult(
  failureCode: QRFailureCode,
  error: string,
  compatibilityHint: string,
  partial: {
    rawLength: number;
    detectedFormat: QRSourceFormat;
    detectedScheme: string | null;
    sanitizedPreview: string;
    foundKeys: string[];
    fieldChecks: QRFieldCheck[];
    hasExplicitExpiration: boolean;
  }
): QRPayloadValidationResult {
  return {
    valid: false,
    error,
    report: {
      timestamp: Date.now(),
      valid: false,
      failureCode,
      errorMessage: error,
      compatibilityHint,
      ...partial,
    },
  };
}

/**
 * Parses and strictly validates a scanned QR string against the shared LOOPA Bridge protocol.
 * Returns a complete sanitized diagnostic report on BOTH success and failure so mismatches
 * with LOOPA 2.1 can be inspected without exposing raw secret tokens.
 */
export function parseAndValidateQRString(raw: string): QRPayloadValidationResult {
  const trimmed = raw.trim();
  const baseChecks: QRFieldCheck[] = [];

  if (!trimmed) {
    return buildFailResult(
      'EMPTY',
      'El código QR está vacío.',
      'Asegúrate de apuntar al código QR generado en la ventana de sincronización de LOOPA 2.1.',
      {
        rawLength: 0,
        detectedFormat: 'unknown',
        detectedScheme: null,
        sanitizedPreview: '(vacío)',
        foundKeys: [],
        fieldChecks: baseChecks,
        hasExplicitExpiration: false,
      }
    );
  }

  if (trimmed.length > 8192) {
    return buildFailResult(
      'UNRECOGNIZED_FORMAT',
      'El código QR excede el tamaño máximo permitido para una invitación LOOPA.',
      'Un QR de sincronización LOOPA debe ser una URI corta o un objeto JSON compacto (< 8 KB).',
      {
        rawLength: trimmed.length,
        detectedFormat: 'unknown',
        detectedScheme: null,
        sanitizedPreview: `<contenido demasiado largo: ${trimmed.length} car.>`,
        foundKeys: [],
        fieldChecks: baseChecks,
        hasExplicitExpiration: false,
      }
    );
  }

  if (BLOCKED_SCHEMES.test(trimmed)) {
    const scheme = trimmed.split(':')[0] ?? 'desconocido';
    return buildFailResult(
      'UNSAFE_SCHEME',
      'Código QR rechazado: esquema de URI no permitido por seguridad.',
      `Se bloqueó el esquema "${scheme}:". LOOPA Companion solo acepta loopa-companion://, loopa://, ws://, wss://, http(s):// o JSON de LOOPA Bridge.`,
      {
        rawLength: trimmed.length,
        detectedFormat: 'unknown',
        detectedScheme: `${scheme.toLowerCase()}:`,
        sanitizedPreview: `<esquema bloqueado: ${scheme.toLowerCase()}:>`,
        foundKeys: [],
        fieldChecks: baseChecks,
        hasExplicitExpiration: false,
      }
    );
  }

  let detectedFormat: QRSourceFormat = 'unknown';
  let detectedScheme: string | null = null;
  let sanitizedPreview = '';
  let entries: FlatEntry[] = [];
  let isLoopaIdentified = false;
  let urlImplicitHost: string | null = null;
  let urlImplicitPort: number | null = null;
  let urlImplicitPath: string | null = null;
  let urlImplicitEndpoint: string | null = null;

  try {
    const matchedLoopaScheme = LOOPA_SCHEMES.find((s) =>
      trimmed.toLowerCase().startsWith(s)
    );

    if (matchedLoopaScheme) {
      detectedFormat = 'loopa-uri';
      detectedScheme = matchedLoopaScheme.replace('//', '');
      isLoopaIdentified = true;
      sanitizedPreview = sanitizeUrlPreview(trimmed);
      const syntheticUrl = `https://loopa.local/${trimmed.slice(matchedLoopaScheme.length)}`;
      const url = new URL(syntheticUrl);
      entries = parseUrlParamsIncludingHash(url);

      // Handle embedded JSON or base64 payload in ?payload= / ?data= / ?qr=
      const wrapped = findEntryByAliases(entries, ['payload', 'data', 'qr']);
      if (wrapped && typeof wrapped.value === 'string') {
        const inner =
          safeJsonParse(wrapped.value) ?? tryDecodeBase64Json(wrapped.value);
        if (inner) {
          entries = [...collectFlatEntries(inner), ...entries];
          sanitizedPreview = JSON.stringify(redactSensitivePayload(inner));
        }
      }
    } else if (/^wss?:\/\//i.test(trimmed)) {
      detectedFormat = 'ws-url';
      const url = new URL(trimmed);
      detectedScheme = url.protocol;
      sanitizedPreview = sanitizeUrlPreview(trimmed);
      entries = parseUrlParamsIncludingHash(url);
      urlImplicitHost = url.hostname.replace(/^\[|\]$/g, '');
      urlImplicitPort = url.port ? Number(url.port) : url.protocol === 'wss:' ? 443 : 9470;
      urlImplicitPath = url.pathname && url.pathname !== '/' ? url.pathname : '/loopa-bridge';
      urlImplicitEndpoint = `${url.protocol}//${url.hostname}:${urlImplicitPort}${urlImplicitPath}`;
      isLoopaIdentified =
        url.pathname.toLowerCase().includes('loopa') ||
        url.pathname.toLowerCase().includes('companion') ||
        url.pathname.toLowerCase().includes('bridge') ||
        entries.some((e) =>
          [...TOKEN_ALIASES, ...SESSION_ID_ALIASES, 'v', 'sid', 'did'].includes(e.leafKey)
        );
    } else if (/^https?:\/\//i.test(trimmed)) {
      detectedFormat = 'http-url';
      const url = new URL(trimmed);
      detectedScheme = url.protocol;
      sanitizedPreview = sanitizeUrlPreview(trimmed);
      entries = parseUrlParamsIncludingHash(url);

      const wrapped = findEntryByAliases(entries, ['payload', 'data', 'qr']);
      if (wrapped && typeof wrapped.value === 'string') {
        const inner =
          safeJsonParse(wrapped.value) ?? tryDecodeBase64Json(wrapped.value);
        if (inner) {
          entries = [...collectFlatEntries(inner), ...entries];
          sanitizedPreview = `${url.origin}${url.pathname} → ${JSON.stringify(
            redactSensitivePayload(inner)
          )}`;
          isLoopaIdentified = true;
        }
      }

      const lowerUrl = trimmed.toLowerCase();
      if (
        lowerUrl.includes('loopa') ||
        lowerUrl.includes('companion') ||
        lowerUrl.includes('/pair') ||
        lowerUrl.includes('/sync') ||
        entries.some((e) =>
          ['sessiontoken', 'session_token', 'authtoken', 'auth_token', 'pairingtoken', 'sid', 'did', 'k'].includes(
            e.leafKey.toLowerCase()
          )
        )
      ) {
        isLoopaIdentified = true;
      }

      // Only treat hostname as implicit bridge host if private LAN / localhost / explicit port
      const h = url.hostname.replace(/^\[|\]$/g, '');
      const isPrivateOrLocal =
        h === 'localhost' ||
        h.endsWith('.local') ||
        /^127\./.test(h) ||
        /^10\./.test(h) ||
        /^192\.168\./.test(h) ||
        /^172\.(1[6-9]|2\d|3[0-1])\./.test(h);
      if (isPrivateOrLocal && url.port) {
        urlImplicitHost = h;
        urlImplicitPort = Number(url.port);
      }
    } else if (trimmed.startsWith('{') && trimmed.endsWith('}')) {
      detectedFormat = 'json';
      const parsed = safeJsonParse(trimmed);
      if (!parsed) {
        return buildFailResult(
          'PARSE_ERROR',
          'El código QR contiene JSON malformado y no se pudo interpretar.',
          'Verifica en LOOPA 2.1 que la serialización JSON del código QR sea válida y esté completa.',
          {
            rawLength: trimmed.length,
            detectedFormat: 'json',
            detectedScheme: null,
            sanitizedPreview: sanitizeUnknownPreview(trimmed),
            foundKeys: [],
            fieldChecks: baseChecks,
            hasExplicitExpiration: false,
          }
        );
      }
      entries = collectFlatEntries(parsed);
      sanitizedPreview = JSON.stringify(redactSensitivePayload(parsed), null, 2);
      const marker = findEntryByAliases(entries, PROTOCOL_MARKER_ALIASES);
      const hasLoopaMarker =
        marker !== null && /loopa|companion|bridge|sync|pair/i.test(String(marker.value));
      const hasKnownBridgeKeys = entries.some((e) =>
        [
          ...TOKEN_ALIASES,
          ...SESSION_ID_ALIASES,
          ...HOST_ALIASES,
          ...ENDPOINT_ALIASES,
          ...HOST_DEVICE_ID_ALIASES,
        ]
          .map((k) => k.toLowerCase())
          .includes(e.leafKey.toLowerCase())
      );
      isLoopaIdentified = hasLoopaMarker || hasKnownBridgeKeys;
    } else if (/^loopa(?:-[a-z0-9]+)?:/i.test(trimmed)) {
      const colonIdx = trimmed.indexOf(':');
      detectedScheme = trimmed.slice(0, colonIdx + 1).toLowerCase();
      const rest = trimmed.slice(colonIdx + 1).trim();
      const jsonObj = safeJsonParse(rest) ?? tryDecodeBase64Json(rest);
      if (jsonObj) {
        detectedFormat = safeJsonParse(rest) ? 'json' : 'base64-json';
        entries = collectFlatEntries(jsonObj);
        sanitizedPreview = JSON.stringify(redactSensitivePayload(jsonObj), null, 2);
        isLoopaIdentified = true;
      } else if (rest.includes('=')) {
        detectedFormat = 'key-value';
        const parts = rest.split(/[;&\n]+/);
        for (const part of parts) {
          const eq = part.indexOf('=');
          if (eq <= 0) continue;
          const k = part.slice(0, eq).trim();
          const v = part.slice(eq + 1).trim();
          if (k && !FORBIDDEN_KEYS.has(k)) {
            entries.push({keyPath: k, leafKey: k, value: v});
          }
        }
        sanitizedPreview = sanitizeUnknownPreview(trimmed);
        isLoopaIdentified = entries.length > 0;
      }
    } else {
      const b64Obj = tryDecodeBase64Json(trimmed);
      if (b64Obj) {
        detectedFormat = 'base64-json';
        entries = collectFlatEntries(b64Obj);
        sanitizedPreview = JSON.stringify(redactSensitivePayload(b64Obj), null, 2);
        const marker = findEntryByAliases(entries, PROTOCOL_MARKER_ALIASES);
        isLoopaIdentified =
          (marker !== null && /loopa|companion|bridge|pair/i.test(String(marker.value))) ||
          entries.some((e) =>
            ['sessiontoken', 'session_token', 'authtoken', 'pairingtoken', 'host', 'endpoint'].includes(
              e.leafKey.toLowerCase()
            )
          );
      }
    }
  } catch (err) {
    return buildFailResult(
      'PARSE_ERROR',
      `Error al decodificar el código QR: ${err instanceof Error ? err.message : 'formato desconocido'}.`,
      'Abre el diagnóstico para revisar el contenido enmascarado y compararlo con la especificación compartida de LOOPA 2.1.',
      {
        rawLength: trimmed.length,
        detectedFormat,
        detectedScheme,
        sanitizedPreview: sanitizeUnknownPreview(trimmed),
        foundKeys: [],
        fieldChecks: baseChecks,
        hasExplicitExpiration: false,
      }
    );
  }

  const foundKeys = Array.from(new Set(entries.map((e) => e.keyPath)));

  if (!isLoopaIdentified || detectedFormat === 'unknown') {
    const looksLikeWifi = /^WIFI:/i.test(trimmed);
    const looksLikeVCard = /^BEGIN:VCARD/i.test(trimmed);
    const hint = looksLikeWifi
      ? 'El QR detectado corresponde a una red Wi-Fi, no a una invitación de sincronización de LOOPA 2.1.'
      : looksLikeVCard
        ? 'El QR detectado corresponde a una tarjeta de contacto (vCard), no a LOOPA 2.1.'
        : 'Este QR no coincide con ningún formato del protocolo LOOPA Bridge (URI loopa-companion://, JSON, Base64-JSON o URL ws(s):// con parámetros de sesión).';

    return buildFailResult(
      'UNRECOGNIZED_FORMAT',
      'Código QR ajeno a LOOPA Suite o con formato no reconocido.',
      hint,
      {
        rawLength: trimmed.length,
        detectedFormat,
        detectedScheme,
        sanitizedPreview: sanitizedPreview || sanitizeUnknownPreview(trimmed),
        foundKeys,
        fieldChecks: [
          {
            canonical: 'protocol',
            label: 'Formato / protocolo LOOPA',
            required: true,
            status: 'invalid',
            note: 'No se encontró esquema loopa-companion:// ni objeto JSON compatible.',
          },
        ],
        hasExplicitExpiration: false,
      }
    );
  }

  // Extract canonical & alias fields with full traceability
  const matchedKeys: Record<string, string> = {};
  const fieldChecks: QRFieldCheck[] = [];

  // 1. Version
  const versionEntry = findEntryByAliases(entries, VERSION_ALIASES);
  let version = COMPANION_PROTOCOL_VERSION;
  let versionIncompatible = false;
  if (versionEntry) {
    const parsedVer = parseProtocolVersion(String(versionEntry.value));
    matchedKeys.version = versionEntry.keyPath;
    if (!parsedVer.compatible) {
      versionIncompatible = true;
      fieldChecks.push({
        canonical: 'version',
        label: 'Versión de protocolo',
        required: false,
        status: 'invalid',
        matchedKey: versionEntry.keyPath,
        valuePreview: String(versionEntry.value).slice(0, 24),
        note: `Versión "${String(versionEntry.value)}" incompatible. Versiones mayores soportadas: v1.x y v2.x.`,
      });
    } else {
      version = parsedVer.normalized;
      fieldChecks.push({
        canonical: 'version',
        label: 'Versión de protocolo',
        required: false,
        status: versionEntry.isCanonical || versionEntry.leafKey === 'v' ? 'ok' : 'alias',
        matchedKey: versionEntry.keyPath,
        valuePreview: `v${version}`,
        note: parsedVer.warning ?? 'Versión compatible.',
      });
    }
  } else {
    fieldChecks.push({
      canonical: 'version',
      label: 'Versión de protocolo',
      required: false,
      status: 'defaulted',
      valuePreview: `v${COMPANION_PROTOCOL_VERSION}`,
      note: 'No incluida en el QR; se recomienda emitir "version" (o "v").',
    });
  }

  // 2. Session ID
  const sessionIdEntry = findEntryByAliases(entries, SESSION_ID_ALIASES);
  const sessionId = sessionIdEntry ? String(sessionIdEntry.value).trim() : null;
  if (sessionIdEntry && sessionId) {
    matchedKeys.sessionId = sessionIdEntry.keyPath;
    fieldChecks.push({
      canonical: 'sessionId',
      label: 'ID de sesión',
      required: false,
      status:
        sessionIdEntry.isCanonical || sessionIdEntry.leafKey === 'sid' ? 'ok' : 'alias',
      matchedKey: sessionIdEntry.keyPath,
      valuePreview: sessionId.length > 24 ? `${sessionId.slice(0, 12)}…` : sessionId,
      note:
        sessionIdEntry.leafKey === 'sessionId' || sessionIdEntry.leafKey === 'sid'
          ? 'Identificador de sesión reconocido.'
          : `Mapeado desde propiedad alias "${sessionIdEntry.keyPath}".`,
    });
  } else {
    fieldChecks.push({
      canonical: 'sessionId',
      label: 'ID de sesión',
      required: false,
      status: 'missing',
      note: 'Recomendado en especificación compartida ("sessionId" / "sid").',
    });
  }

  // 3. Host Device ID
  const hostDeviceIdEntry = findEntryByAliases(entries, HOST_DEVICE_ID_ALIASES);
  const hostDeviceId = hostDeviceIdEntry ? String(hostDeviceIdEntry.value).trim() : null;
  if (hostDeviceIdEntry && hostDeviceId) {
    matchedKeys.hostDeviceId = hostDeviceIdEntry.keyPath;
    fieldChecks.push({
      canonical: 'hostDeviceId',
      label: 'ID dispositivo anfitrión',
      required: false,
      status:
        hostDeviceIdEntry.isCanonical || hostDeviceIdEntry.leafKey === 'did'
          ? 'ok'
          : 'alias',
      matchedKey: hostDeviceIdEntry.keyPath,
      valuePreview:
        hostDeviceId.length > 24 ? `${hostDeviceId.slice(0, 14)}…` : hostDeviceId,
      note:
        hostDeviceIdEntry.leafKey === 'hostDeviceId' || hostDeviceIdEntry.leafKey === 'did'
          ? 'Identificador del host reconocido.'
          : `Mapeado desde propiedad alias "${hostDeviceIdEntry.keyPath}".`,
    });
  } else {
    fieldChecks.push({
      canonical: 'hostDeviceId',
      label: 'ID dispositivo anfitrión',
      required: false,
      status: 'missing',
      note: 'Recomendado incluir "hostDeviceId" (o "did") en LOOPA 2.1.',
    });
  }

  // 4. Device Name
  const deviceNameEntry = findEntryByAliases(entries, DEVICE_NAME_ALIASES);
  const deviceName = deviceNameEntry
    ? String(deviceNameEntry.value).trim().slice(0, 64)
    : 'LOOPA 2.1 Host';
  if (deviceNameEntry) {
    matchedKeys.deviceName = deviceNameEntry.keyPath;
    fieldChecks.push({
      canonical: 'deviceName',
      label: 'Nombre del anfitrión',
      required: false,
      status:
        deviceNameEntry.isCanonical || deviceNameEntry.leafKey === 'd' ? 'ok' : 'alias',
      matchedKey: deviceNameEntry.keyPath,
      valuePreview: deviceName,
      note: 'Nombre visible del dispositivo anfitrión.',
    });
  } else {
    fieldChecks.push({
      canonical: 'deviceName',
      label: 'Nombre del anfitrión',
      required: false,
      status: 'defaulted',
      valuePreview: deviceName,
      note: 'Sin nombre explícito ("deviceName" / "d"); usando etiqueta genérica.',
    });
  }

  // 5. Temporary Authentication Token (REQUIRED — never invented or bypassed)
  const tokenEntry = findEntryByAliases(entries, TOKEN_ALIASES);
  const rawToken = tokenEntry ? String(tokenEntry.value).trim() : '';
  let tokenErrorCode: 'MISSING_TOKEN' | 'INVALID_TOKEN_FORMAT' | null = null;
  let tokenErrorDetail = '';

  if (!tokenEntry || !rawToken) {
    tokenErrorCode = 'MISSING_TOKEN';
    tokenErrorDetail = sessionId
      ? `Se encontró el ID de sesión ("${sessionIdEntry?.keyPath}"), pero falta el token temporal de autenticación.`
      : 'Ninguna de las propiedades de token esperadas (sessionToken, token, authToken, pairingToken, k, code) está presente.';
    fieldChecks.push({
      canonical: 'sessionToken',
      label: 'Token temporal de autenticación',
      required: true,
      status: 'missing',
      note: tokenErrorDetail,
    });
  } else {
    matchedKeys.sessionToken = tokenEntry.keyPath;
    const lowerToken = rawToken.toLowerCase();
    if (rawToken.length < 6 || rawToken.length > 512) {
      tokenErrorCode = 'INVALID_TOKEN_FORMAT';
      tokenErrorDetail = `Longitud de token inválida (${rawToken.length} car.). Se requieren entre 6 y 512 caracteres.`;
    } else if (!TOKEN_CHARSET.test(rawToken)) {
      tokenErrorCode = 'INVALID_TOKEN_FORMAT';
      tokenErrorDetail =
        'El token contiene espacios o caracteres no permitidos (usa hex, base64url, UUID o alfanumérico).';
    } else if (PLACEHOLDER_TOKENS.has(lowerToken)) {
      tokenErrorCode = 'INVALID_TOKEN_FORMAT';
      tokenErrorDetail =
        'El valor del token parece un texto de ejemplo o marcador no seguro y fue rechazado.';
    }

    if (tokenErrorCode) {
      fieldChecks.push({
        canonical: 'sessionToken',
        label: 'Token temporal de autenticación',
        required: true,
        status: 'invalid',
        matchedKey: tokenEntry.keyPath,
        valuePreview: maskSecretToken(rawToken),
        note: tokenErrorDetail,
      });
    } else {
      const isCanonicalKey =
        tokenEntry.leafKey === 'sessionToken' || tokenEntry.leafKey === 'k';
      fieldChecks.push({
        canonical: 'sessionToken',
        label: 'Token temporal de autenticación',
        required: true,
        status: isCanonicalKey ? 'ok' : 'alias',
        matchedKey: tokenEntry.keyPath,
        valuePreview: maskSecretToken(rawToken),
        note: isCanonicalKey
          ? 'Token temporal válido (enmascarado por seguridad).'
          : `Token reconocido vía alias "${tokenEntry.keyPath}". Recomendado estandarizar como "sessionToken" (JSON) o "k" (URI).`,
      });
    }
  }

  // 6. Transport
  const transportEntry = findEntryByAliases(entries, TRANSPORT_ALIASES);
  let transport: TransportKind = 'websocket';
  if (transportEntry) {
    matchedKeys.transport = transportEntry.keyPath;
    const rawT = String(transportEntry.value).trim().toLowerCase();
    if (rawT === 'webrtc' || rawT === 'rtc' || rawT === 'p2p' || rawT === 'datachannel') {
      transport = 'webrtc';
    } else {
      transport = 'websocket';
    }
    fieldChecks.push({
      canonical: 'transport',
      label: 'Transporte',
      required: false,
      status:
        transportEntry.isCanonical || transportEntry.leafKey === 't' ? 'ok' : 'alias',
      matchedKey: transportEntry.keyPath,
      valuePreview: transport.toUpperCase(),
      note: 'Mecanismo de comunicación detectado.',
    });
  } else {
    fieldChecks.push({
      canonical: 'transport',
      label: 'Transporte',
      required: false,
      status: 'defaulted',
      valuePreview: 'WEBSOCKET',
      note: 'No especificado ("transport" / "t"); asumiendo WebSocket.',
    });
  }

  // 7. Connection info (endpoint or host + port) — NEVER fabricate hardcoded LAN IPs
  const endpointEntry = findEntryByAliases(entries, ENDPOINT_ALIASES);
  const hostEntry = findEntryByAliases(entries, HOST_ALIASES);
  const portEntry = findEntryByAliases(entries, PORT_ALIASES);
  const pathEntry = findEntryByAliases(entries, PATH_ALIASES);

  let host = '';
  let port = transport === 'webrtc' ? 9471 : 9470;
  let path = pathEntry ? String(pathEntry.value).trim() : '/loopa-bridge';
  let resolvedEndpoint = '';
  let connectionErrorCode: 'MISSING_CONNECTION_INFO' | 'INVALID_PORT' | null = null;
  let connectionErrorDetail = '';

  if (endpointEntry) {
    matchedKeys.endpoint = endpointEntry.keyPath;
    const parsedEp = formatHostAndPortFromUrl(String(endpointEntry.value));
    if (parsedEp.valid && parsedEp.host && parsedEp.port) {
      host = parsedEp.host;
      port = parsedEp.port;
      path = pathEntry ? path : parsedEp.path ?? '/loopa-bridge';
      resolvedEndpoint =
        parsedEp.endpoint ??
        buildWebSocketEndpoint({host, port, transport, path});
    } else {
      connectionErrorCode = 'MISSING_CONNECTION_INFO';
      connectionErrorDetail = parsedEp.error ?? 'URL de conexión inválida.';
    }
  } else if (hostEntry) {
    matchedKeys.host = hostEntry.keyPath;
    const rawHostVal = String(hostEntry.value).trim();
    // Handle host:port combined in a single property (e.g. "192.168.1.40:9470")
    if (/^wss?:\/\//i.test(rawHostVal) || /^https?:\/\//i.test(rawHostVal)) {
      const parsedEp = formatHostAndPortFromUrl(rawHostVal);
      if (parsedEp.valid && parsedEp.host && parsedEp.port) {
        host = parsedEp.host;
        port = parsedEp.port;
        path = pathEntry ? path : parsedEp.path ?? '/loopa-bridge';
        resolvedEndpoint =
          parsedEp.endpoint ??
          buildWebSocketEndpoint({host, port, transport, path});
      } else {
        connectionErrorCode = 'MISSING_CONNECTION_INFO';
        connectionErrorDetail = parsedEp.error ?? 'Dirección host inválida.';
      }
    } else {
      const colonCount = (rawHostVal.match(/:/g) ?? []).length;
      if (colonCount === 1 && !rawHostVal.startsWith('[')) {
        const [hPart, pPart] = rawHostVal.split(':');
        host = hPart.trim();
        if (!portEntry && pPart) {
          port = Number(pPart);
        }
      } else {
        host = rawHostVal.replace(/^\[|\]$/g, '');
      }
    }
  } else if (urlImplicitHost) {
    matchedKeys.host = '(url.hostname)';
    host = urlImplicitHost;
    if (urlImplicitPort) port = urlImplicitPort;
    if (urlImplicitPath && !pathEntry) path = urlImplicitPath;
    if (urlImplicitEndpoint) resolvedEndpoint = urlImplicitEndpoint;
  }

  if (portEntry && !connectionErrorCode) {
    matchedKeys.port = portEntry.keyPath;
    const pNum = Number(String(portEntry.value).trim());
    if (!Number.isInteger(pNum) || pNum < 1 || pNum > 65535) {
      connectionErrorCode = 'INVALID_PORT';
      connectionErrorDetail = `El puerto "${String(portEntry.value)}" no es válido (debe estar entre 1 y 65535).`;
    } else {
      port = pNum;
    }
  }

  if (!connectionErrorCode) {
    if (!host || !HOSTNAME_CHARSET.test(host)) {
      connectionErrorCode = 'MISSING_CONNECTION_INFO';
      connectionErrorDetail =
        'El QR no incluye dirección real del anfitrión ("host"/"h", "ip" o "endpoint"/"wsUrl"). Companion no inventa IPs.';
    } else if (!Number.isInteger(port) || port < 1 || port > 65535) {
      connectionErrorCode = 'INVALID_PORT';
      connectionErrorDetail = `Puerto fuera de rango (1-65535): ${port}.`;
    } else {
      resolvedEndpoint =
        resolvedEndpoint ||
        buildWebSocketEndpoint({host, port, transport, path});
    }
  }

  if (connectionErrorCode) {
    fieldChecks.push({
      canonical: 'host / endpoint',
      label: 'Dirección de conexión (Host:Puerto)',
      required: true,
      status: hostEntry || endpointEntry || portEntry ? 'invalid' : 'missing',
      matchedKey: endpointEntry?.keyPath ?? hostEntry?.keyPath ?? portEntry?.keyPath,
      note: connectionErrorDetail,
    });
  } else {
    const connKey = endpointEntry?.keyPath ?? hostEntry?.keyPath ?? '(url)';
    fieldChecks.push({
      canonical: 'host / endpoint',
      label: 'Dirección de conexión (Host:Puerto)',
      required: true,
      status:
        connKey === 'host' || connKey === 'h' || connKey === 'endpoint'
          ? 'ok'
          : 'alias',
      matchedKey: connKey,
      valuePreview: `${host}:${port}${path.startsWith('/') ? path : `/${path}`}`,
      note: `Endpoint real: ${resolvedEndpoint}`,
    });
  }

  // 8. Expiration
  const expEntry = findEntryByAliases(entries, EXPIRATION_ALIASES);
  const ttlEntry = findEntryByAliases(entries, TTL_ALIASES);
  let expiresAt: number | null = null;
  let hasExplicitExpiration = false;
  let expirationErrorCode: 'INVALID_EXPIRATION' | 'EXPIRED' | null = null;
  let expirationErrorDetail = '';

  if (expEntry) {
    matchedKeys.expiresAt = expEntry.keyPath;
    hasExplicitExpiration = true;
    const parsedExp = parseExpirationValue(expEntry.value);
    if (!parsedExp.valid || parsedExp.ms === null) {
      expirationErrorCode = 'INVALID_EXPIRATION';
      expirationErrorDetail = parsedExp.note;
      fieldChecks.push({
        canonical: 'expiresAt',
        label: 'Expiración de invitación',
        required: false,
        status: 'invalid',
        matchedKey: expEntry.keyPath,
        valuePreview: String(expEntry.value).slice(0, 28),
        note: parsedExp.note,
      });
    } else {
      expiresAt = parsedExp.ms;
      const remainingSec = Math.round((expiresAt - Date.now()) / 1000);
      if (remainingSec <= 0) {
        expirationErrorCode = 'EXPIRED';
        const expiredMin = Math.max(1, Math.round(Math.abs(remainingSec) / 60));
        expirationErrorDetail = `Expiró hace ~${expiredMin} min (${new Date(expiresAt).toLocaleTimeString('es-ES')}). ${parsedExp.note}`;
        fieldChecks.push({
          canonical: 'expiresAt',
          label: 'Expiración de invitación',
          required: false,
          status: 'invalid',
          matchedKey: expEntry.keyPath,
          valuePreview: new Date(expiresAt).toLocaleString('es-ES'),
          note: expirationErrorDetail,
        });
      } else {
        fieldChecks.push({
          canonical: 'expiresAt',
          label: 'Expiración de invitación',
          required: false,
          status:
            expEntry.isCanonical || expEntry.leafKey === 'exp' ? 'ok' : 'alias',
          matchedKey: expEntry.keyPath,
          valuePreview: `Vigente (${Math.ceil(remainingSec / 60)} min restantes)`,
          note: parsedExp.note,
        });
      }
    }
  } else if (ttlEntry) {
    const ttlNum = Number(ttlEntry.value);
    if (Number.isFinite(ttlNum) && ttlNum > 0 && ttlNum <= 86400) {
      matchedKeys.expiresAt = ttlEntry.keyPath;
      hasExplicitExpiration = true;
      expiresAt = Date.now() + Math.round(ttlNum * 1000);
      fieldChecks.push({
        canonical: 'expiresAt',
        label: 'Expiración de invitación',
        required: false,
        status: 'alias',
        matchedKey: ttlEntry.keyPath,
        valuePreview: `TTL ${Math.round(ttlNum)}s`,
        note: 'Calculada desde TTL relativo en segundos. Se recomienda usar timestamp absoluto "expiresAt".',
      });
    }
  } else {
    fieldChecks.push({
      canonical: 'expiresAt',
      label: 'Expiración de invitación',
      required: false,
      status: 'missing',
      note: 'El QR no incluye fecha de caducidad ("expiresAt" / "exp"). Se recomienda añadir expiración corta (5 min) en LOOPA 2.1.',
    });
  }

  const reportBase = {
    rawLength: trimmed.length,
    detectedFormat,
    detectedScheme,
    sanitizedPreview,
    foundKeys,
    fieldChecks,
    hasExplicitExpiration,
  };

  if (versionIncompatible) {
    return buildFailResult(
      'UNSUPPORTED_PROTOCOL_VERSION',
      'La versión del protocolo del QR no es compatible con LOOPA Companion.',
      `Claves detectadas: ${foundKeys.join(', ') || '(ninguna)'}. Usa version "1.0.0" en LOOPA 2.1.`,
      reportBase
    );
  }

  if (tokenErrorCode === 'MISSING_TOKEN') {
    const keysSummary = foundKeys.length > 0 ? foundKeys.join(', ') : '(sin claves)';
    return buildFailResult(
      'MISSING_TOKEN',
      'El código QR no contiene un token temporal de autenticación.',
      sessionId
        ? `LOOPA 2.1 envió "${sessionIdEntry?.keyPath}" (ID de sesión), pero omitió el token de autenticación. Claves recibidas: [${keysSummary}]. Agrega "sessionToken" (JSON) o "k" (URI) en el generador QR de LOOPA 2.1.`
        : `Formato detectado: ${detectedFormat}. Claves recibidas: [${keysSummary}]. LOOPA Companion requiere un token real ("sessionToken", "authToken", "token" o "k") y no acepta sesiones sin autenticación.`,
      reportBase
    );
  }

  if (tokenErrorCode === 'INVALID_TOKEN_FORMAT') {
    return buildFailResult(
      'INVALID_TOKEN_FORMAT',
      `El token de sesión del código QR no es válido. ${tokenErrorDetail}`,
      `Se leyó la propiedad "${tokenEntry?.keyPath}" (${maskSecretToken(rawToken)}), pero falló la validación de formato/seguridad.`,
      reportBase
    );
  }

  if (expirationErrorCode === 'INVALID_EXPIRATION') {
    return buildFailResult(
      'INVALID_EXPIRATION',
      'El campo de expiración del código QR tiene un formato inválido.',
      `${expirationErrorDetail} Usa timestamp Unix en milisegundos (ej. Date.now() + 300000) o fecha ISO-8601.`,
      reportBase
    );
  }

  if (expirationErrorCode === 'EXPIRED') {
    return buildFailResult(
      'EXPIRED',
      'El código QR ha expirado. Genera una invitación nueva en LOOPA 2.1.',
      expirationErrorDetail,
      reportBase
    );
  }

  if (connectionErrorCode === 'INVALID_PORT') {
    return buildFailResult(
      'INVALID_PORT',
      connectionErrorDetail,
      'Verifica que LOOPA 2.1 emita un puerto TCP válido (por ejemplo 9470 para WebSocket).',
      reportBase
    );
  }

  if (connectionErrorCode === 'MISSING_CONNECTION_INFO') {
    return buildFailResult(
      'MISSING_CONNECTION_INFO',
      'Token reconocido, pero el código QR no contiene la dirección de conexión del dispositivo anfitrión.',
      `Claves recibidas: [${foundKeys.join(', ')}]. Incluye "host" y "port" (o "endpoint": "ws://<ip-real>:9470/loopa-bridge") en LOOPA 2.1.`,
      reportBase
    );
  }

  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  const aliasUsed = fieldChecks.filter((c) => c.status === 'alias');
  const compatibilityHint =
    aliasUsed.length > 0
      ? `QR válido con compatibilidad de alias (${aliasUsed
          .map((a) => `${a.matchedKey} → ${a.canonical}`)
          .join(', ')}). Para máxima compatibilidad, actualiza LOOPA 2.1 a los nombres canónicos.`
      : 'QR 100% compatible con la especificación compartida LOOPA Bridge.';

  return {
    valid: true,
    data: {
      protocol: 'loopa-bridge',
      version,
      sessionId,
      hostDeviceId,
      deviceName,
      sessionToken: rawToken,
      transport,
      host,
      port,
      path: normalizedPath,
      endpoint: resolvedEndpoint,
      expiresAt,
      sourceFormat: detectedFormat,
      matchedKeys,
    },
    report: {
      timestamp: Date.now(),
      valid: true,
      compatibilityHint,
      ...reportBase,
    },
  };
}
