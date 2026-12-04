import type {TransportKind} from '../protocol';

export interface BridgeTransportHandlers {
  onOpen: () => void;
  onMessage: (raw: string) => void;
  onClose: (reason: string) => void;
  onError: (message: string) => void;
}

/**
 * Low-level transport contract implemented by future WebSocket and WebRTC layers.
 */
export interface IBridgeTransport {
  readonly kind: TransportKind;
  readonly isReady: boolean;
  connect(endpointUrl: string, handlers: BridgeTransportHandlers): Promise<void>;
  send(serializedMessage: string): void;
  disconnect(reason?: string): void;
}

/**
 * Phase 1 WebSocket transport placeholder.
 * Intentionally does NOT open live sockets or fabricate connected states.
 */
export class WebSocketTransportAdapter implements IBridgeTransport {
  readonly kind: TransportKind = 'websocket';
  private ready = false;

  get isReady(): boolean {
    return this.ready;
  }

  async connect(
    endpointUrl: string,
    handlers: BridgeTransportHandlers
  ): Promise<void> {
    this.ready = false;
    await new Promise((resolve) => setTimeout(resolve, 650));
    handlers.onError(
      `No se pudo contactar ${endpointUrl}: el servidor puente WebSocket de LOOPA 2.1 aún no está habilitado en esta versión (Fase 1).`
    );
  }

  send(_serializedMessage: string): void {
    if (!this.ready) {
      throw new Error('Transporte WebSocket desconectado.');
    }
  }

  disconnect(_reason?: string): void {
    this.ready = false;
  }
}

/**
 * Phase 1 WebRTC DataChannel transport placeholder.
 * Prepared for peer-to-peer low-latency LAN/WAN pairing in Phase 2.
 */
export class WebRTCTransportAdapter implements IBridgeTransport {
  readonly kind: TransportKind = 'webrtc';
  private ready = false;

  get isReady(): boolean {
    return this.ready;
  }

  async connect(
    endpointUrl: string,
    handlers: BridgeTransportHandlers
  ): Promise<void> {
    this.ready = false;
    await new Promise((resolve) => setTimeout(resolve, 650));
    handlers.onError(
      `Señalización WebRTC (${endpointUrl}) inactiva: el canal DataChannel se habilitará al integrar LOOPA Core.`
    );
  }

  send(_serializedMessage: string): void {
    if (!this.ready) {
      throw new Error('Transporte WebRTC desconectado.');
    }
  }

  disconnect(_reason?: string): void {
    this.ready = false;
  }
}

export function createTransport(kind: TransportKind): IBridgeTransport {
  return kind === 'webrtc'
    ? new WebRTCTransportAdapter()
    : new WebSocketTransportAdapter();
}
