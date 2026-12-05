import type {TransportKind} from '../protocol';

export interface BridgeTransportHandlers {
  onOpen: () => void;
  onMessage: (raw: string) => void;
  onClose: (reason: string) => void;
  onError: (message: string) => void;
}

export interface EndpointProbeResult {
  reachable: boolean;
  endpointUrl: string;
  latencyMs: number | null;
  detail: string;
  isMixedContent?: boolean;
}

/**
 * Low-level transport contract implemented by WebSocket and WebRTC layers.
 */
export interface IBridgeTransport {
  readonly kind: TransportKind;
  readonly isReady: boolean;
  connect(endpointUrl: string, handlers: BridgeTransportHandlers): Promise<void>;
  send(serializedMessage: string): void;
  disconnect(reason?: string): void;
}

const DEFAULT_CONNECT_TIMEOUT_MS = 5000;

function isPageHttps(): boolean {
  return typeof window !== 'undefined' && window.location?.protocol === 'https:';
}

function validateSocketUrl(endpointUrl: string): {
  valid: boolean;
  url?: URL;
  error?: string;
  isMixedContent?: boolean;
} {
  let parsed: URL;
  try {
    parsed = new URL(endpointUrl.trim());
  } catch {
    return {
      valid: false,
      error: 'URL de conexión inválida. Usa ws://host:puerto/ruta o wss://host:puerto/ruta.',
    };
  }

  if (parsed.protocol !== 'ws:' && parsed.protocol !== 'wss:') {
    return {
      valid: false,
      error: `Protocolo "${parsed.protocol}" no soportado para transporte de red. Usa ws:// o wss://.`,
    };
  }

  const host = parsed.hostname.toLowerCase();
  const isLoopback = host === 'localhost' || host === '127.0.0.1' || host === '[::1]';
  if (isPageHttps() && parsed.protocol === 'ws:' && !isLoopback) {
    return {
      valid: false,
      isMixedContent: true,
      error: `Bloqueo HTTPS (contenido mixto): esta app se ejecuta en HTTPS y Safari/iPadOS/Chrome bloquean conexiones inseguras "ws://" hacia ${parsed.host}. Usa "wss://" en LOOPA 2.1 o sirve ambos dispositivos en un contexto compatible.`,
    };
  }

  return {valid: true, url: parsed};
}

/**
 * Real browser WebSocket transport adapter.
 * Opens an actual socket to the provided ws:// or wss:// endpoint and reports
 * real network errors, timeouts, or mixed-content restrictions honestly.
 */
export class WebSocketTransportAdapter implements IBridgeTransport {
  readonly kind: TransportKind = 'websocket';
  private socket: WebSocket | null = null;
  private connectTimer: ReturnType<typeof setTimeout> | null = null;
  private ready = false;
  private manuallyClosed = false;

  get isReady(): boolean {
    return this.ready && this.socket?.readyState === WebSocket.OPEN;
  }

  async connect(
    endpointUrl: string,
    handlers: BridgeTransportHandlers
  ): Promise<void> {
    this.cleanupSocket(true);
    this.manuallyClosed = false;

    const check = validateSocketUrl(endpointUrl);
    if (!check.valid || !check.url) {
      handlers.onError(check.error ?? 'Dirección WebSocket inválida.');
      return;
    }

    if (typeof WebSocket === 'undefined') {
      handlers.onError('Este entorno no soporta la API WebSocket.');
      return;
    }

    const target = check.url.toString();

    await new Promise<void>((resolve) => {
      let settled = false;
      const finish = () => {
        if (!settled) {
          settled = true;
          resolve();
        }
      };

      let ws: WebSocket;
      try {
        ws = new WebSocket(target);
      } catch (err) {
        const msg =
          err instanceof DOMException && err.name === 'SecurityError'
            ? `Bloqueo de seguridad del navegador al abrir ${target} (requiere wss:// desde HTTPS).`
            : `No se pudo iniciar WebSocket hacia ${target}: ${
                err instanceof Error ? err.message : 'error desconocido'
              }.`;
        handlers.onError(msg);
        finish();
        return;
      }

      this.socket = ws;

      this.connectTimer = setTimeout(() => {
        if (ws.readyState !== WebSocket.OPEN) {
          this.cleanupSocket(true);
          handlers.onError(
            `Tiempo de espera agotado (${DEFAULT_CONNECT_TIMEOUT_MS / 1000}s) al contactar ${target}. Verifica que ambos dispositivos estén en la misma red Wi-Fi, que el permiso de red local en iPadOS esté activo y que el servidor puente de LOOPA 2.1 esté escuchando.`
          );
          finish();
        }
      }, DEFAULT_CONNECT_TIMEOUT_MS);

      ws.onopen = () => {
        if (this.connectTimer) {
          clearTimeout(this.connectTimer);
          this.connectTimer = null;
        }
        this.ready = true;
        handlers.onOpen();
        finish();
      };

      ws.onmessage = (event) => {
        if (typeof event.data === 'string') {
          handlers.onMessage(event.data);
        }
      };

      ws.onerror = () => {
        if (!this.ready && !this.manuallyClosed) {
          if (this.connectTimer) {
            clearTimeout(this.connectTimer);
            this.connectTimer = null;
          }
          this.cleanupSocket(true);
          handlers.onError(
            `No se pudo establecer conexión WebSocket con ${target}. Comprueba la IP/puerto real de LOOPA 2.1, el firewall o restricciones TLS/certificado.`
          );
          finish();
        }
      };

      ws.onclose = (event) => {
        if (this.connectTimer) {
          clearTimeout(this.connectTimer);
          this.connectTimer = null;
        }
        const wasReady = this.ready;
        this.ready = false;
        this.socket = null;
        if (this.manuallyClosed) {
          finish();
          return;
        }
        if (wasReady) {
          const reasonText = event.reason
            ? `${event.reason} (código ${event.code})`
            : `Conexión cerrada por el anfitrión (código ${event.code}).`;
          handlers.onClose(reasonText);
        } else if (!settled) {
          handlers.onError(
            `El host rechazó o cerró la conexión hacia ${target} antes de completar el enlace (código ${event.code}).`
          );
        }
        finish();
      };
    });
  }

  send(serializedMessage: string): void {
    if (!this.isReady || !this.socket) {
      throw new Error('Transporte WebSocket desconectado.');
    }
    this.socket.send(serializedMessage);
  }

  disconnect(_reason?: string): void {
    this.manuallyClosed = true;
    this.cleanupSocket(true);
  }

  private cleanupSocket(closeActive: boolean): void {
    if (this.connectTimer) {
      clearTimeout(this.connectTimer);
      this.connectTimer = null;
    }
    this.ready = false;
    const active = this.socket;
    this.socket = null;
    if (active && closeActive) {
      active.onopen = null;
      active.onmessage = null;
      active.onerror = null;
      active.onclose = null;
      try {
        if (
          active.readyState === WebSocket.OPEN ||
          active.readyState === WebSocket.CONNECTING
        ) {
          active.close(1000, 'client_disconnect');
        }
      } catch {
        // Ignore close errors on aborted sockets
      }
    }
  }
}

/**
 * WebRTC signaling bootstrap adapter.
 * Connects over WebSocket to a real signaling server when configured;
 * never simulates a DataChannel connection.
 */
export class WebRTCTransportAdapter implements IBridgeTransport {
  readonly kind: TransportKind = 'webrtc';
  private inner = new WebSocketTransportAdapter();

  get isReady(): boolean {
    return this.inner.isReady;
  }

  async connect(
    endpointUrl: string,
    handlers: BridgeTransportHandlers
  ): Promise<void> {
    await this.inner.connect(endpointUrl, {
      onOpen: handlers.onOpen,
      onMessage: handlers.onMessage,
      onClose: handlers.onClose,
      onError: (msg) =>
        handlers.onError(`Señalización WebRTC: ${msg}`),
    });
  }

  send(serializedMessage: string): void {
    this.inner.send(serializedMessage);
  }

  disconnect(reason?: string): void {
    this.inner.disconnect(reason);
  }
}

export function createTransport(kind: TransportKind): IBridgeTransport {
  return kind === 'webrtc'
    ? new WebRTCTransportAdapter()
    : new WebSocketTransportAdapter();
}

/**
 * Executes a real WebSocket reachability probe (no simulated timers).
 * Opens a socket, measures actual handshake RTT if accepted, then closes immediately.
 */
export async function probeWebSocketEndpoint(
  endpointUrl: string,
  timeoutMs = 4000
): Promise<EndpointProbeResult> {
  const check = validateSocketUrl(endpointUrl);
  if (!check.valid || !check.url) {
    return {
      reachable: false,
      endpointUrl,
      latencyMs: null,
      detail: check.error ?? 'URL de conexión inválida.',
      isMixedContent: check.isMixedContent,
    };
  }

  if (typeof WebSocket === 'undefined') {
    return {
      reachable: false,
      endpointUrl: check.url.toString(),
      latencyMs: null,
      detail: 'WebSocket no disponible en este navegador.',
    };
  }

  const target = check.url.toString();
  const startedAt = performance.now();

  return new Promise<EndpointProbeResult>((resolve) => {
    let done = false;
    let ws: WebSocket | null = null;
    const finish = (result: EndpointProbeResult) => {
      if (done) return;
      done = true;
      clearTimeout(timer);
      if (ws) {
        ws.onopen = null;
        ws.onerror = null;
        ws.onclose = null;
        try {
          ws.close(1000, 'probe_complete');
        } catch {
          // ignore
        }
      }
      resolve(result);
    };

    const timer = setTimeout(() => {
      finish({
        reachable: false,
        endpointUrl: target,
        latencyMs: null,
        detail: `Sin respuesta tras ${Math.round(timeoutMs / 1000)}s en ${target}. El host no es alcanzable o el puerto está cerrado.`,
      });
    }, timeoutMs);

    try {
      ws = new WebSocket(target);
    } catch (err) {
      const isSecurity = err instanceof DOMException && err.name === 'SecurityError';
      finish({
        reachable: false,
        endpointUrl: target,
        latencyMs: null,
        isMixedContent: isSecurity,
        detail: isSecurity
          ? `Bloqueo de seguridad (HTTPS → ws://) al probar ${target}. Usa wss://.`
          : `Error al abrir socket: ${err instanceof Error ? err.message : 'desconocido'}.`,
      });
      return;
    }

    ws.onopen = () => {
      const latencyMs = Math.max(1, Math.round(performance.now() - startedAt));
      finish({
        reachable: true,
        endpointUrl: target,
        latencyMs,
        detail: `Puerto WebSocket alcanzable en ${latencyMs} ms (${target}). Listo para autenticación de sesión.`,
      });
    };

    ws.onerror = () => {
      finish({
        reachable: false,
        endpointUrl: target,
        latencyMs: null,
        detail: `No se pudo conectar con ${target}. Verifica red Wi-Fi, IP/puerto de LOOPA 2.1, permiso de red local en iPadOS o certificado TLS.`,
      });
    };

    ws.onclose = (event) => {
      finish({
        reachable: false,
        endpointUrl: target,
        latencyMs: null,
        detail: `Conexión cerrada por el host (código ${event.code}) antes de abrir el canal.`,
      });
    };
  });
}
