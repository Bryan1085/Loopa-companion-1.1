import {
  buildPairingQRPayload,
  buildWebSocketEndpoint,
  COMPANION_PROTOCOL_VERSION,
  createEnvelope,
  maskSecretToken,
  parseBridgeMessage,
  redactSensitivePayload,
  serializeBridgeMessage,
  type BridgeCommandName,
  type BridgeDeviceInfo,
  type BridgeHandshakeDiagnostics,
  type ConnectionStatus,
  type InboundBridgeMessage,
  type OutboundBridgeMessage,
  type PairingQRPayload,
  type ParameterChangeTarget,
  type QueuedProtocolRecord,
  type ReconnectPolicy,
  type RemoteSessionState,
  type TransportKind,
} from '../protocol';
import {
  createTransport,
  probeWebSocketEndpoint,
  type EndpointProbeResult,
  type IBridgeTransport,
} from './transports';

export const DEFAULT_RECONNECT_POLICY: ReconnectPolicy = {
  enabled: true,
  maxAttempts: 5,
  initialDelayMs: 1200,
  maxDelayMs: 15000,
  backoffMultiplier: 1.8,
};

export interface PairingConnectionRequest {
  sessionToken: string;
  sessionId: string | null;
  hostDeviceId: string | null;
  deviceName: string;
  host: string;
  port: number;
  path?: string;
  endpoint?: string;
  transport: TransportKind;
  version: string;
  expiresAt: number | null;
}

type StateListener = (state: RemoteSessionState) => void;
type InboundListener = (message: InboundBridgeMessage) => void;
type LogListener = (records: QueuedProtocolRecord[]) => void;

const MAX_PROTOCOL_HISTORY = 24;
const AUTH_ACK_TIMEOUT_MS = 6000;

function createIdleHandshake(): BridgeHandshakeDiagnostics {
  return {
    sessionId: null,
    hostDeviceId: null,
    targetEndpoint: null,
    hostReached: {
      status: 'idle',
      detail: 'Aún no se ha intentado contactar un dispositivo anfitrión.',
      updatedAt: null,
    },
    channelOpen: {
      status: 'idle',
      detail: 'Canal WebSocket/WebRTC inactivo.',
      updatedAt: null,
    },
    authenticated: {
      status: 'idle',
      detail: 'Pendiente de intercambio real session.pair.request / session.pair.ack.',
      updatedAt: null,
    },
    bidirectionalVerified: {
      status: 'idle',
      detail: 'Sin confirmación bidireccional del anfitrión (Modo DEMO local).',
      updatedAt: null,
    },
    lastRttMs: null,
  };
}

/**
 * Companion Bridge Client.
 *
 * Manages real WebSocket/signaling connection attempts, temporary QR token
 * handshake (kept strictly in memory, masked in all logs), auto-reconnect
 * backoff policy, and typed command/parameter envelopes.
 *
 * Never fabricates a "connected" status from scanning a QR alone.
 */
export class CompanionBridgeClient {
  private state: RemoteSessionState;
  private reconnectPolicy: ReconnectPolicy;
  private transport: IBridgeTransport;
  private stateListeners = new Set<StateListener>();
  private inboundListeners = new Set<InboundListener>();
  private logListeners = new Set<LogListener>();
  private history: QueuedProtocolRecord[] = [];
  private scanTimer: ReturnType<typeof setTimeout> | null = null;
  private reconnectTimer: ReturnType<typeof setTimeout> | null = null;
  private authTimer: ReturnType<typeof setTimeout> | null = null;
  private pendingPairing: PairingConnectionRequest | null = null;
  private heartbeatSentAt: number | null = null;
  private clientId: string;

  constructor(policy: ReconnectPolicy = DEFAULT_RECONNECT_POLICY) {
    this.reconnectPolicy = {...policy};
    this.clientId = `companion-${this.randomHex(4)}`;
    this.state = {
      status: 'disconnected',
      connectedDevice: null,
      detectedAppName: null,
      detectedAppVersion: null,
      discoveredDevices: [],
      lastError: null,
      lastScanAt: null,
      reconnectAttempt: 0,
      transport: 'websocket',
      endpointUrl: '',
      handshake: createIdleHandshake(),
    };
    this.transport = createTransport(this.state.transport);
  }

  getState(): RemoteSessionState {
    return {
      ...this.state,
      handshake: {
        ...this.state.handshake,
        hostReached: {...this.state.handshake.hostReached},
        channelOpen: {...this.state.handshake.channelOpen},
        authenticated: {...this.state.handshake.authenticated},
        bidirectionalVerified: {...this.state.handshake.bidirectionalVerified},
      },
    };
  }

  getHistory(): QueuedProtocolRecord[] {
    return [...this.history];
  }

  getReconnectPolicy(): ReconnectPolicy {
    return {...this.reconnectPolicy};
  }

  subscribeState(listener: StateListener): () => void {
    this.stateListeners.add(listener);
    listener(this.getState());
    return () => this.stateListeners.delete(listener);
  }

  subscribeInbound(listener: InboundListener): () => void {
    this.inboundListeners.add(listener);
    return () => this.inboundListeners.delete(listener);
  }

  subscribeHistory(listener: LogListener): () => void {
    this.logListeners.add(listener);
    listener(this.getHistory());
    return () => this.logListeners.delete(listener);
  }

  setTransport(kind: TransportKind): void {
    if (this.state.transport === kind) return;
    this.clearAuthTimer();
    this.pendingPairing = null;
    this.transport.disconnect('Cambio de transporte');
    this.transport = createTransport(kind);
    this.patchState({
      transport: kind,
      lastError: null,
    });
  }

  setEndpointUrl(url: string): void {
    this.patchState({endpointUrl: url, lastError: null});
  }

  setReconnectEnabled(enabled: boolean): void {
    this.reconnectPolicy = {...this.reconnectPolicy, enabled};
  }

  /**
   * Generates a temporary canonical QR pairing payload using the configured
   * host endpoint when present (or current browser hostname if applicable).
   */
  generatePairingPayload(deviceName = 'LOOPA Companion'): PairingQRPayload {
    const token = this.randomHex(16);
    let host = 'localhost';
    let port = this.state.transport === 'webrtc' ? 9471 : 9470;
    let path = '/loopa-bridge';

    if (typeof window !== 'undefined' && window.location?.hostname) {
      host = window.location.hostname;
    }

    if (this.state.endpointUrl.trim()) {
      try {
        const parsed = new URL(this.state.endpointUrl.trim());
        if (parsed.hostname) host = parsed.hostname;
        if (parsed.port) port = Number(parsed.port);
        if (parsed.pathname && parsed.pathname !== '/') path = parsed.pathname;
      } catch {
        // Keep current hostname fallback
      }
    }

    return buildPairingQRPayload({
      host,
      port,
      path,
      transport: this.state.transport,
      deviceName,
      hostDeviceId: this.clientId,
      sessionToken: token,
      ttlMinutes: 5,
    });
  }

  /**
   * Honest local discovery check. Browsers cannot run raw mDNS/UDP discovery,
   * so pairing between devices on Wi-Fi must use QR scan or explicit ws(s):// endpoint.
   */
  async scanForDevices(): Promise<void> {
    if (this.scanTimer) {
      clearTimeout(this.scanTimer);
      this.scanTimer = null;
    }
    this.patchState({
      status: 'searching',
      discoveredDevices: [],
      lastError: null,
    });

    await new Promise<void>((resolve) => {
      this.scanTimer = setTimeout(() => {
        this.scanTimer = null;
        this.patchState({
          status: 'disconnected',
          discoveredDevices: [],
          lastScanAt: Date.now(),
          lastError:
            'El navegador/PWA no puede descubrir dispositivos LAN por mDNS automáticamente. Escanea el código QR de LOOPA 2.1 o introduce su dirección ws(s):// real.',
        });
        resolve();
      }, 900);
    });
  }

  /**
   * Initiates a real authenticated connection using a validated LOOPA 2.1 QR payload.
   * Never marks status as "connected" until the host responds with session.pair.ack (accepted: true).
   */
  async connectWithPairing(pairing: PairingConnectionRequest): Promise<void> {
    if (!pairing.sessionToken || pairing.sessionToken.trim().length < 6) {
      this.patchState({
        status: 'disconnected',
        lastError: 'Conexión cancelada: falta un token temporal de autenticación válido.',
      });
      return;
    }

    if (pairing.expiresAt !== null && Date.now() > pairing.expiresAt) {
      this.patchState({
        status: 'disconnected',
        lastError: 'El código QR expiró antes de iniciar la conexión. Genera uno nuevo en LOOPA 2.1.',
      });
      return;
    }

    if (this.state.transport !== pairing.transport) {
      this.transport.disconnect('Cambio de transporte por QR');
      this.transport = createTransport(pairing.transport);
    }

    const targetUrl = buildWebSocketEndpoint({
      host: pairing.host,
      port: pairing.port,
      transport: pairing.transport,
      path: pairing.path,
      endpoint: pairing.endpoint,
    });

    this.pendingPairing = {...pairing};
    await this.executeConnection(targetUrl, pairing);
  }

  /**
   * Attempts a real connection to a manually entered ws:// or wss:// endpoint.
   */
  async connect(customEndpoint?: string): Promise<void> {
    const targetUrl = (customEndpoint ?? this.state.endpointUrl).trim();
    this.pendingPairing = null;
    await this.executeConnection(targetUrl, null);
  }

  /**
   * Runs a real socket reachability probe without altering active session state.
   */
  async testEndpointConnectivity(endpointUrl: string): Promise<EndpointProbeResult> {
    return probeWebSocketEndpoint(endpointUrl, 4000);
  }

  cancelReconnect(): void {
    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
    this.patchState({status: 'disconnected', reconnectAttempt: 0});
  }

  disconnect(): void {
    if (this.scanTimer) {
      clearTimeout(this.scanTimer);
      this.scanTimer = null;
    }
    this.clearAuthTimer();
    this.pendingPairing = null;
    this.heartbeatSentAt = null;
    this.cancelReconnect();
    this.transport.disconnect('Desconectado por el usuario');
    this.patchState({
      status: 'disconnected',
      connectedDevice: null,
      detectedAppName: null,
      detectedAppVersion: null,
      lastError: null,
      reconnectAttempt: 0,
      handshake: createIdleHandshake(),
    });
  }

  dispatchCommand(
    command: BridgeCommandName,
    targetId?: string,
    args?: Record<string, unknown>
  ): void {
    const message = createEnvelope('command.dispatch', {
      command,
      ...(targetId ? {targetId} : {}),
      ...(args ? {args} : {}),
    });
    this.sendRaw(message);
  }

  dispatchParameterChange(target: ParameterChangeTarget): void {
    const message = createEnvelope('param.change', target);
    this.sendRaw(message);
  }

  clearHistory(): void {
    this.history = [];
    this.emitHistory();
  }

  computeNextReconnectDelay(attempt: number): number {
    const raw =
      this.reconnectPolicy.initialDelayMs *
      Math.pow(this.reconnectPolicy.backoffMultiplier, Math.max(0, attempt - 1));
    return Math.min(Math.round(raw), this.reconnectPolicy.maxDelayMs);
  }

  private async executeConnection(
    targetUrl: string,
    pairing: PairingConnectionRequest | null
  ): Promise<void> {
    this.clearAuthTimer();
    this.heartbeatSentAt = null;

    if (!/^wss?:\/\/.+/.test(targetUrl)) {
      const msg =
        'Dirección inválida. Usa el formato ws://host:puerto/ruta o wss://host:puerto/ruta.';
      this.patchState({
        status: 'disconnected',
        lastError: msg,
        handshake: {
          ...createIdleHandshake(),
          sessionId: pairing?.sessionId ?? null,
          hostDeviceId: pairing?.hostDeviceId ?? null,
          targetEndpoint: targetUrl || null,
          hostReached: {status: 'error', detail: msg, updatedAt: Date.now()},
        },
      });
      return;
    }

    const now = Date.now();
    this.patchState({
      status: 'connecting',
      transport: pairing?.transport ?? this.state.transport,
      endpointUrl: targetUrl,
      connectedDevice: null,
      detectedAppName: null,
      detectedAppVersion: null,
      lastError: null,
      handshake: {
        sessionId: pairing?.sessionId ?? null,
        hostDeviceId: pairing?.hostDeviceId ?? null,
        targetEndpoint: targetUrl,
        hostReached: {
          status: 'pending',
          detail: `Contactando ${targetUrl}...`,
          updatedAt: now,
        },
        channelOpen: {
          status: 'pending',
          detail: 'Abriendo socket de comunicación...',
          updatedAt: now,
        },
        authenticated: {
          status: 'idle',
          detail: pairing
            ? `Esperando canal para autenticar token ${maskSecretToken(pairing.sessionToken)}.`
            : 'Conexión manual sin token QR; el anfitrión deberá confirmar autorización.',
          updatedAt: now,
        },
        bidirectionalVerified: {
          status: 'idle',
          detail: 'Esperando respuesta del anfitrión.',
          updatedAt: now,
        },
        lastRttMs: null,
      },
    });

    await this.transport.connect(targetUrl, {
      onOpen: () => {
        const openedAt = Date.now();
        this.patchHandshake({
          hostReached: {
            status: 'ok',
            detail: `Anfitrión localizado en ${targetUrl}.`,
            updatedAt: openedAt,
          },
          channelOpen: {
            status: 'ok',
            detail: `Canal ${this.transport.kind.toUpperCase()} abierto.`,
            updatedAt: openedAt,
          },
          authenticated: {
            status: 'pending',
            detail: pairing
              ? `Enviando session.hello y session.pair.request con token ${maskSecretToken(pairing.sessionToken)}...`
              : 'Enviando session.hello; esperando confirmación session.pair.ack del anfitrión...',
            updatedAt: openedAt,
          },
        });

        const hello = createEnvelope('session.hello', {
          clientId: this.clientId,
          clientName: 'LOOPA Companion 1.0',
          deviceType: this.detectDeviceType(),
          capabilities: [
            'toolbar',
            'outliner',
            'modifiers',
            'transform',
            'properties',
            'sculpt',
          ],
        });
        this.sendHandshakeEnvelope(hello);

        if (pairing) {
          const pairReq = createEnvelope('session.pair.request', {
            sessionToken: pairing.sessionToken,
            ...(pairing.sessionId ? {sessionId: pairing.sessionId} : {}),
            ...(pairing.hostDeviceId ? {hostDeviceId: pairing.hostDeviceId} : {}),
            clientId: this.clientId,
            clientName: 'LOOPA Companion 1.0',
          });
          this.sendHandshakeEnvelope(pairReq);
        }

        // Fail honestly if host never confirms pairing via session.pair.ack
        this.authTimer = setTimeout(() => {
          if (this.state.status !== 'connected') {
            const timeoutMsg =
              'El socket abrió, pero LOOPA 2.1 no respondió con session.pair.ack dentro de 6s. Verifica que el token y el protocolo coincidan.';
            this.transport.disconnect('auth_timeout');
            this.patchState({
              status: 'disconnected',
              connectedDevice: null,
              detectedAppName: null,
              detectedAppVersion: null,
              lastError: timeoutMsg,
              handshake: {
                ...this.state.handshake,
                authenticated: {
                  status: 'error',
                  detail: timeoutMsg,
                  updatedAt: Date.now(),
                },
                channelOpen: {
                  status: 'error',
                  detail: 'Canal cerrado por falta de respuesta de autenticación.',
                  updatedAt: Date.now(),
                },
              },
            });
          }
        }, AUTH_ACK_TIMEOUT_MS);
      },
      onMessage: (raw) => {
        this.handleInboundRaw(raw);
      },
      onClose: (reason) => {
        this.clearAuthTimer();
        const closedAt = Date.now();
        this.pendingPairing = null;
        this.patchState({
          status: 'disconnected',
          connectedDevice: null,
          detectedAppName: null,
          detectedAppVersion: null,
          lastError: reason || null,
          handshake: {
            ...this.state.handshake,
            channelOpen: {
              status: 'error',
              detail: reason || 'Canal cerrado.',
              updatedAt: closedAt,
            },
            bidirectionalVerified: {
              status: 'idle',
              detail: 'Sincronización detenida tras cierre del canal.',
              updatedAt: closedAt,
            },
          },
        });
      },
      onError: (message) => {
        this.clearAuthTimer();
        const errAt = Date.now();
        this.pendingPairing = null;
        this.patchState({
          status: 'disconnected',
          connectedDevice: null,
          detectedAppName: null,
          detectedAppVersion: null,
          lastError: message,
          handshake: {
            ...this.state.handshake,
            hostReached: {
              status: 'error',
              detail: message,
              updatedAt: errAt,
            },
            channelOpen: {
              status: 'error',
              detail: 'No se pudo abrir el canal de comunicación.',
              updatedAt: errAt,
            },
            authenticated: {
              status: 'idle',
              detail: 'No se inició la autenticación porque el host no respondió.',
              updatedAt: errAt,
            },
            bidirectionalVerified: {
              status: 'idle',
              detail: 'Sin comunicación bidireccional.',
              updatedAt: errAt,
            },
          },
        });
      },
    });
  }

  private handleInboundRaw(raw: string): void {
    const parsed = parseBridgeMessage(raw);
    if (!parsed || parsed.source !== 'host') return;
    const inbound = parsed as InboundBridgeMessage;

    this.pushHistory({
      id: inbound.id,
      type: inbound.type,
      direction: 'inbound',
      timestamp: inbound.timestamp,
      delivered: true,
      reason: 'Recibido del host',
      payload: redactSensitivePayload(inbound.payload),
    });

    if (inbound.type === 'session.pair.ack') {
      this.clearAuthTimer();
      const now = Date.now();
      if (!inbound.payload.accepted) {
        const denyReason =
          inbound.payload.reason ||
          'El anfitrión LOOPA 2.1 rechazó el token o la solicitud de vinculación.';
        this.pendingPairing = null;
        this.transport.disconnect('pair_rejected');
        this.patchState({
          status: 'disconnected',
          connectedDevice: null,
          detectedAppName: null,
          detectedAppVersion: null,
          lastError: denyReason,
          handshake: {
            ...this.state.handshake,
            authenticated: {
              status: 'error',
              detail: denyReason,
              updatedAt: now,
            },
          },
        });
        return;
      }

      const fallbackHost = this.pendingPairing;
      const connectedDevice: BridgeDeviceInfo = inbound.payload.device ?? {
        deviceId: fallbackHost?.hostDeviceId ?? 'loopa-host',
        name: fallbackHost?.deviceName ?? 'LOOPA 2.1 Host',
        platform: 'unknown',
        host: fallbackHost?.host ?? '',
        port: fallbackHost?.port ?? 9470,
        transport: this.state.transport,
        detectedApp: 'LOOPA Suite',
        appVersion: '2.1',
        protocolVersion: fallbackHost?.version ?? COMPANION_PROTOCOL_VERSION,
        lastSeenAt: now,
        paired: true,
      };

      // Clear raw token from pendingPairing once accepted
      this.pendingPairing = null;

      this.patchState({
        status: 'connected',
        connectedDevice,
        detectedAppName: connectedDevice.detectedApp,
        detectedAppVersion: connectedDevice.appVersion,
        lastError: null,
        reconnectAttempt: 0,
        handshake: {
          ...this.state.handshake,
          sessionId: inbound.payload.sessionId ?? this.state.handshake.sessionId,
          hostDeviceId: connectedDevice.deviceId,
          authenticated: {
            status: 'ok',
            detail: `Autenticación confirmada por "${connectedDevice.name}".`,
            updatedAt: now,
          },
          bidirectionalVerified: {
            status: 'pending',
            detail: 'Enviando heartbeat inicial para verificar ida y vuelta...',
            updatedAt: now,
          },
        },
      });

      this.heartbeatSentAt = performance.now();
      this.sendRaw(createEnvelope('session.heartbeat', {seq: 1}));
    } else if (
      this.state.status === 'connected' &&
      (inbound.type === 'session.heartbeat' ||
        inbound.type === 'state.snapshot' ||
        inbound.type === 'scene.hierarchy' ||
        inbound.type === 'command.ack')
    ) {
      const rtt =
        this.heartbeatSentAt !== null
          ? Math.max(1, Math.round(performance.now() - this.heartbeatSentAt))
          : this.state.handshake.lastRttMs;
      this.heartbeatSentAt = null;
      this.patchHandshake({
        lastRttMs: rtt,
        bidirectionalVerified: {
          status: 'ok',
          detail:
            rtt !== null
              ? `Comunicación bidireccional verificada (${inbound.type}, RTT ${rtt} ms).`
              : `Comunicación bidireccional verificada (${inbound.type}).`,
          updatedAt: Date.now(),
        },
      });
    } else if (inbound.type === 'protocol.error') {
      const now = Date.now();
      const isAuthErr = inbound.payload.code === 'UNAUTHORIZED';
      this.patchState({
        lastError: `Error del anfitrión (${inbound.payload.code}): ${inbound.payload.message}`,
        handshake: isAuthErr
          ? {
              ...this.state.handshake,
              authenticated: {
                status: 'error',
                detail: inbound.payload.message,
                updatedAt: now,
              },
            }
          : this.state.handshake,
      });
    }

    for (const listener of this.inboundListeners) {
      listener(inbound);
    }
  }

  private sendHandshakeEnvelope(message: OutboundBridgeMessage): void {
    if (!this.transport.isReady) return;
    this.transport.send(serializeBridgeMessage(message));
    this.pushHistory({
      id: message.id,
      type: message.type,
      direction: 'outbound',
      timestamp: message.timestamp,
      delivered: true,
      reason: 'Handshake enviado al host',
      payload: redactSensitivePayload(message.payload),
    });
  }

  private sendRaw(message: OutboundBridgeMessage): void {
    const safePayload = redactSensitivePayload(message.payload);
    if (this.state.status === 'connected' && this.transport.isReady) {
      this.transport.send(serializeBridgeMessage(message));
      this.pushHistory({
        id: message.id,
        type: message.type,
        direction: 'outbound',
        timestamp: message.timestamp,
        delivered: true,
        reason: 'Enviado al host',
        payload: safePayload,
      });
      return;
    }

    this.pushHistory({
      id: message.id,
      type: message.type,
      direction: 'outbound',
      timestamp: message.timestamp,
      delivered: false,
      reason: 'Local DEMO (sin conexión activa)',
      payload: safePayload,
    });
  }

  private clearAuthTimer(): void {
    if (this.authTimer) {
      clearTimeout(this.authTimer);
      this.authTimer = null;
    }
  }

  private detectDeviceType(): 'phone' | 'tablet' | 'desktop' {
    if (typeof window === 'undefined') return 'tablet';
    const w = window.innerWidth;
    if (w < 640) return 'phone';
    if (w < 1100) return 'tablet';
    return 'desktop';
  }

  private randomHex(byteCount: number): string {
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

  private pushHistory(entry: QueuedProtocolRecord): void {
    this.history = [entry, ...this.history].slice(0, MAX_PROTOCOL_HISTORY);
    this.emitHistory();
  }

  private patchHandshake(patch: Partial<BridgeHandshakeDiagnostics>): void {
    this.patchState({
      handshake: {
        ...this.state.handshake,
        ...patch,
      },
    });
  }

  private patchState(patch: Partial<RemoteSessionState>): void {
    this.state = {...this.state, ...patch};
    const snapshot = this.getState();
    for (const listener of this.stateListeners) {
      listener(snapshot);
    }
  }

  private emitHistory(): void {
    const copy = this.getHistory();
    for (const listener of this.logListeners) {
      listener(copy);
    }
  }
}

export const CONNECTION_STATUS_LABELS: Record<ConnectionStatus, string> = {
  disconnected: 'Desconectado',
  searching: 'Buscando dispositivos',
  connecting: 'Conectando',
  connected: 'Conectado',
  reconnecting: 'Reconectando',
};

export const sharedBridgeClient = new CompanionBridgeClient();
