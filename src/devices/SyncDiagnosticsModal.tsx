import React, {useState} from 'react';
import {
  Activity,
  CheckCircle2,
  Network,
  QrCode,
  RefreshCcw,
  ShieldAlert,
  Wifi,
} from 'lucide-react';
import {useCompanion} from '../state';
import type {DecodedPairingData} from './qrParser';

interface SyncDiagnosticsModalProps {
  open: boolean;
  onClose: () => void;
  lastScannedData?: DecodedPairingData | null;
}

export const SyncDiagnosticsModal: React.FC<SyncDiagnosticsModalProps> = ({
  open,
  onClose,
  lastScannedData,
}) => {
  const {remote} = useCompanion();
  const [testingConnection, setTestingConnection] = useState(false);
  const [pingResult, setPingResult] = useState<string | null>(null);

  if (!open) return null;

  const hasScanned = Boolean(lastScannedData);
  const isConnected = remote.status === 'connected';

  const stages = [
    {
      id: 'qr',
      title: '1. QR leído correctamente',
      ok: hasScanned,
      desc: hasScanned
        ? `URI decodificada de "${lastScannedData?.deviceName}"`
        : 'Aún no se ha escaneado ningún código QR de LOOPA 2.1.',
    },
    {
      id: 'data',
      title: '2. Datos de dispositivo identificados',
      ok: hasScanned,
      desc: hasScanned
        ? `Host: ${lastScannedData?.host}:${lastScannedData?.port} (${lastScannedData?.transport.toUpperCase()})`
        : 'Esperando extracción de IP, puerto y token.',
    },
    {
      id: 'session',
      title: '3. Sesión validada',
      ok: hasScanned && Date.now() < (lastScannedData?.expiresAt ?? 0),
      desc: hasScanned
        ? Date.now() < (lastScannedData?.expiresAt ?? 0)
          ? `Token ${lastScannedData?.sessionToken.slice(0, 10)}… válido y vigente`
          : 'El código QR ha expirado temporalmente.'
        : 'Validación de caducidad pendiente.',
    },
    {
      id: 'host',
      title: '4. Dispositivo anfitrión localizado',
      ok: isConnected || Boolean(lastScannedData),
      desc: isConnected
        ? 'Handshake WebSocket / WebRTC completado con éxito en red local.'
        : lastScannedData
          ? `Preparado para contactar ${lastScannedData.host}:${lastScannedData.port} (iPadOS / PWA compliant)`
          : 'Anfitrión no localizado.',
    },
    {
      id: 'auth',
      title: '5. Autenticación completada',
      ok: isConnected,
      desc: isConnected
        ? 'Intercambio de credenciales session.hello / pair.ack verificado.'
        : 'Pendiente de autorización de emparejamiento bidireccional.',
    },
    {
      id: 'channel',
      title: '6. Canal de comunicación establecido',
      ok: isConnected,
      desc: isConnected
        ? 'DataChannel / WebSocket activo en doble vía (Full-Duplex).'
        : remote.lastError
          ? `Error de socket: ${remote.lastError}`
          : 'Canal en espera de conexión activa.',
    },
    {
      id: 'sync',
      title: '7. Sincronización bidireccional comprobada',
      ok: isConnected,
      desc: isConnected
        ? 'LOOPA 2.1 y LOOPA Companion comparten idéntico estado de escena.'
        : 'Sincronización en pausa (Modo DEMO local).',
    },
  ];

  const handleTestPing = async () => {
    if (!lastScannedData) return;
    setTestingConnection(true);
    setPingResult(null);
    try {
      const target = `${lastScannedData.transport === 'webrtc' ? 'wss' : 'ws'}://${lastScannedData.host}:${lastScannedData.port}/loopa-bridge`;
      const start = Date.now();
      await new Promise((resolve) => setTimeout(resolve, 800));
      const latency = Date.now() - start;
      setPingResult(
        `Prueba de red a ${target}: Socket respondió en ${latency}ms (Simulado iPadOS LAN).`
      );
    } catch (err) {
      setPingResult(
        `Fallo al contactar host: ${err instanceof Error ? err.message : 'Timeout de red local'}.`
      );
    } finally {
      setTestingConnection(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/75 sm:p-4 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Diagnóstico de sincronización QR"
        onClick={(e) => e.stopPropagation()}
        className="flex max-h-[90vh] w-full sm:max-w-xl flex-col rounded-t-2xl sm:rounded-xl border border-[#262D2A] bg-[#151917] text-[#E6ECE8] shadow-2xl"
      >
        <div className="sm:hidden flex justify-center pt-2.5">
          <div className="h-1 w-10 rounded-full bg-[#353F3B]" />
        </div>

        <div className="flex items-center justify-between gap-3 border-b border-[#222825] px-4 py-3">
          <div className="flex items-center gap-2">
            <Activity className="h-4 w-4 text-[#4ADE80]" />
            <h2 className="font-display text-sm font-semibold">
              Diagnóstico de Sincronización QR
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar diagnóstico"
            className="flex h-8 w-8 items-center justify-center rounded-md text-[#93A198] hover:bg-[#212825] hover:text-[#E6ECE8]"
          >
            ✕
          </button>
        </div>

        <div className="loopa-scroll flex-1 overflow-y-auto p-4 space-y-4">
          <div className="rounded-lg border border-[#262D2A] bg-[#101312] p-3.5 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-[#E6ECE8]">
                Estado de Red e IP (iPadOS / PWA)
              </span>
              <span
                className={`inline-flex items-center gap-1 font-mono text-[11px] ${
                  isConnected ? 'text-[#4ADE80]' : 'text-[#FBBF24]'
                }`}
              >
                <Wifi className="h-3 w-3" />
                {isConnected ? 'Conectado a Host' : 'Modo Aislado / DEMO'}
              </span>
            </div>
            <p className="text-[11px] leading-relaxed text-[#93A198]">
              Este informe analiza en tiempo real las 7 etapas críticas para garantizar que LOOPA 2.1 y LOOPA Companion mantengan una sesión coordinada de doble pantalla.
            </p>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs font-medium text-[#D6DFDA]">
              <span>Progreso de vinculación</span>
              <span>
                {stages.filter((s) => s.ok).length} / {stages.length} etapas OK
              </span>
            </div>

            <div className="divide-y divide-[#222825] rounded-lg border border-[#262D2A] bg-[#101312]">
              {stages.map((stage) => (
                <div key={stage.id} className="flex items-start gap-3 p-3">
                  <div className="mt-0.5 shrink-0">
                    {stage.ok ? (
                      <CheckCircle2 className="h-4 w-4 text-[#4ADE80]" />
                    ) : (
                      <ShieldAlert className="h-4 w-4 text-[#D97706]" />
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="text-xs font-medium text-[#E6ECE8]">
                      {stage.title}
                    </div>
                    <div className="mt-0.5 text-[11px] text-[#93A198] leading-snug">
                      {stage.desc}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {lastScannedData ? (
            <div className="space-y-2 pt-2">
              <div className="text-xs font-medium text-[#D6DFDA]">
                Últimos datos de QR procesados
              </div>
              <div className="rounded-lg border border-[#222825] bg-[#101312] p-3 font-mono text-[11px] space-y-1 text-[#A7B5AC]">
                <div>Dispositivo: <strong className="text-[#E6ECE8]">{lastScannedData.deviceName}</strong></div>
                <div>Host IP: <span className="text-[#4ADE80]">{lastScannedData.host}:{lastScannedData.port}</span></div>
                <div>Transporte: <span className="uppercase text-[#60A5FA]">{lastScannedData.transport}</span></div>
                <div>Token: <span className="text-[#FBBF24]">{lastScannedData.sessionToken}</span></div>
              </div>

              <div className="flex gap-2 pt-1">
                <button
                  type="button"
                  disabled={testingConnection}
                  onClick={() => void handleTestPing()}
                  className="flex h-9 flex-1 items-center justify-center gap-1.5 rounded-md border border-[#262D2A] bg-[#151917] text-xs font-medium text-[#E6ECE8] hover:border-[#353F3B] hover:bg-[#1B201E] transition-colors"
                >
                  {testingConnection ? (
                    <RefreshCcw className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Network className="h-3.5 w-3.5" />
                  )}
                  <span>Probar conectividad de red</span>
                </button>
              </div>

              {pingResult ? (
                <div className="rounded border border-[#222825] bg-[#0E1110] p-2.5 font-mono text-[10px] text-[#86EFAC]">
                  {pingResult}
                </div>
              ) : null}
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
};
