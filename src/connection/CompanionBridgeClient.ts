import {
  buildPairingQRPayload,
  createEnvelope,
  parseBridgeMessage,
  serializeBridgeMessage,
  type BridgeCommandName,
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
import {createTransport, type IBridgeTransport} from './transports';

export const DEFAULT_RECONNECT_POLICY: ReconnectPolicy = {
  enabled: true,
  maxAttempts: 5,
  initialDelayMs: 1200,
  maxDelayMs: 15000,
  backoffMultiplier: 1.8,
};

type StateListener = (state: RemoteSessionState) => void;
type InboundListener = (message: InboundBridgeMessage) => void;
type LogListener = (records: QueuedProtocolRecord[]) => void;

const MAX_PROTOCOL_HISTORY = 24;

/**
 * Companion Bridge Client (Phase 1 — Architectural Layer).
 *
 * Manages connection lifecycle, QR pairing payload generation,
 * auto-reconnect backoff policy, and typed command/parameter envelopes.
 *
 * IMPORTANT: Never simulates a fake "connected" status. Until LOOPA 2.1
 * exposes the host bridge service, connection attempts resolve honestly
 * back to `disconnected`.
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

  constructor(policy: ReconnectPolicy = DEFAULT_RECONNECT_POLICY) {
    this.reconnectPolicy = {...policy};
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
      endpointUrl: 'ws://192.168.1.24:9470/loopa-bridge',
    };
    this.transport = createTransport(this.state.transport);
  }

  getState(): RemoteSessionState {
    return {...this.state};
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
    this.transport.disconnect('Cambio de transporte');
    this.transport = createTransport(kind);
    const defaultUrl =
      kind === 'webrtc'
        ? 'wss://signal.local:9471/loopa-rtc'
        : 'ws://192.168.1.24:9470/loopa-bridge';
    this.patchState({
      transport: kind,
      endpointUrl: defaultUrl,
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
   * Generates a valid temporary QR pairing payload ready for LOOPA Core scanning.
   */
  generatePairingPayload(deviceName = 'LOOPA Companion Móvil'): PairingQRPayload {
    const tokenBytes = new Uint8Array(12);
    if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
      crypto.getRandomValues(tokenBytes);
    } else {
      for (let i = 0; i < tokenBytes.length; i += 1) {
        tokenBytes[i] = Math.floor(Math.random() * 256);
      }
    }
    const token = Array.from(tokenBytes, (b) => b.toString(16).padStart(2, '0')).join('');
    let host = '192.168.1.24';
    let port = this.state.transport === 'webrtc' ? 9471 : 9470;
    try {
      const parsed = new URL(this.state.endpointUrl);
      host = parsed.hostname || host;
      if (parsed.port) port = Number(parsed.port);
    } catch {
      // Keep default LAN placeholder values
    }
    return buildPairingQRPayload({
      host,
      port,
      transport: this.state.transport,
      deviceName,
      sessionToken: token,
      ttlMinutes: 5,
    });
  }

  /**
   * Honest local discovery check. Searches briefly, finds no live host in Phase 1,
   * and returns cleanly to `disconnected`.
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
            'No se encontraron instancias activas de LOOPA Suite. La sincronización en red requiere el servicio Companion Bridge en LOOPA 2.1 (Fase 2).',
        });
        resolve();
      }, 1400);
    });
  }

  /**
   * Attempts connection through the active transport adapter.
   * In Phase 1, gracefully resolves to `disconnected` without faking connectivity.
   */
  async connect(customEndpoint?: string): Promise<void> {
    const targetUrl = (customEndpoint ?? this.state.endpointUrl).trim();
    if (!/^wss?:\/\/.+/.test(targetUrl)) {
      this.patchState({
        status: 'disconnected',
        lastError: 'Dirección inválida. Usa el formato ws://host:puerto o wss://host:puerto.',
      });
      return;
    }

    this.patchState({
      status: 'connecting',
      endpointUrl: targetUrl,
      lastError: null,
    });

    await this.transport.connect(targetUrl, {
      onOpen: () => {
        // Real host handshake path for Phase 2
        const hello = createEnvelope('session.hello', {
          clientId: 'companion-web-client',
          clientName: 'LOOPA Companion 1.0',
          deviceType: 'phone' as const,
          capabilities: ['toolbar', 'outliner', 'modifiers', 'transform', 'properties', 'sculpt'],
        });
        this.sendRaw(hello);
      },
      onMessage: (raw) => {
        const parsed = parseBridgeMessage(raw);
        if (!parsed || parsed.source !== 'host') return;
        for (const listener of this.inboundListeners) {
          listener(parsed as InboundBridgeMessage);
        }
      },
      onClose: (reason) => {
        this.patchState({
          status: 'disconnected',
          connectedDevice: null,
          detectedAppName: null,
          detectedAppVersion: null,
          lastError: reason || null,
        });
      },
      onError: (message) => {
        this.patchState({
          status: 'disconnected',
          connectedDevice: null,
          detectedAppName: null,
          detectedAppVersion: null,
          lastError: message,
        });
      },
    });
  }

  /**
   * Demonstrates reconnection backoff transition cleanly if requested,
   * cancelling safely back to disconnected (never fakes connected).
   */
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
    this.cancelReconnect();
    this.transport.disconnect('Desconectado por el usuario');
    this.patchState({
      status: 'disconnected',
      connectedDevice: null,
      detectedAppName: null,
      detectedAppVersion: null,
      lastError: null,
      reconnectAttempt: 0,
    });
  }

  /**
   * Dispatches a typed command envelope. When disconnected (DEMO mode),
   * records the exact payload in the protocol inspector without faking delivery.
   */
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

  /**
   * Dispatches a typed parameter-change envelope.
   */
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

  private sendRaw(message: OutboundBridgeMessage): void {
    if (this.state.status === 'connected' && this.transport.isReady) {
      this.transport.send(serializeBridgeMessage(message));
      this.pushHistory({
        id: message.id,
        type: message.type,
        direction: 'outbound',
        timestamp: message.timestamp,
        delivered: true,
        reason: 'Enviado al host',
        payload: message.payload,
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
      payload: message.payload,
    });
  }

  private pushHistory(entry: QueuedProtocolRecord): void {
    this.history = [entry, ...this.history].slice(0, MAX_PROTOCOL_HISTORY);
    this.emitHistory();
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
