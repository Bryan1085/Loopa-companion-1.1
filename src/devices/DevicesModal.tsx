import React, {useMemo, useState} from 'react';
import {
  Activity,
  AlertCircle,
  CheckCircle2,
  Code2,
  Loader2,
  QrCode,
  Radio,
  ScanLine,
  Trash2,
  Unplug,
  Wifi,
  X,
} from 'lucide-react';
import {SelectControl, SwitchControl} from '../components';
import {CONNECTION_STATUS_LABELS} from '../connection';
import {maskSecretToken, type TransportKind} from '../protocol';
import {useCompanion} from '../state';
import {QRPairingCard} from './QRPairingCard';
import {QRScannerModal} from './QRScannerModal';
import {SyncDiagnosticsModal} from './SyncDiagnosticsModal';
import type {DecodedPairingData, QRDiagnosticReport} from './qrParser';

interface DevicesModalProps {
  open: boolean;
  onClose: () => void;
}

type ModalTab = 'connection' | 'qr' | 'protocol';

export const DevicesModal: React.FC<DevicesModalProps> = ({open, onClose}) => {
  const {remote, bridge, protocolHistory, dispatch} = useCompanion();
  const [tab, setTab] = useState<ModalTab>('connection');
  const [endpointDraft, setEndpointDraft] = useState(remote.endpointUrl);
  const [autoReconnect, setAutoReconnect] = useState(
    () => bridge.getReconnectPolicy().enabled
  );
  const [qrSeed, setQrSeed] = useState(0);
  const [scannerOpen, setScannerOpen] = useState(false);
  const [diagnosticsOpen, setDiagnosticsOpen] = useState(false);
  const [lastScannedData, setLastScannedData] = useState<DecodedPairingData | null>(null);
  const [lastScanReport, setLastScanReport] = useState<QRDiagnosticReport | null>(null);
  const [pairingNotice, setPairingNotice] = useState<string | null>(null);

  const pairingPayload = useMemo(() => {
    void qrSeed;
    return bridge.generatePairingPayload('LOOPA Companion Web');
  }, [bridge, qrSeed, remote.transport, remote.endpointUrl]);

  if (!open) return null;

  const isBusy =
    remote.status === 'searching' ||
    remote.status === 'connecting' ||
    remote.status === 'reconnecting';
  const isConnected = remote.status === 'connected';

  const handleTransportChange = (kind: TransportKind) => {
    bridge.setTransport(kind);
    const updated = bridge.getState().endpointUrl;
    setEndpointDraft(updated);
  };

  const handleScanAttempt = (
    report: QRDiagnosticReport,
    data: DecodedPairingData | null
  ) => {
    setLastScanReport(report);
    setLastScannedData(data);
  };

  const handleVerifiedSession = (data: DecodedPairingData) => {
    setLastScannedData(data);
    setEndpointDraft(data.endpoint);
    setPairingNotice(
      `QR válido (${maskSecretToken(data.sessionToken)}). Intentando conexión y autenticación real con "${data.deviceName}" en ${data.endpoint}...`
    );
    setTab('connection');

    // Real authenticated handshake attempt (never sets connected until host sends pair.ack)
    void bridge.connectWithPairing({
      sessionToken: data.sessionToken,
      sessionId: data.sessionId,
      hostDeviceId: data.hostDeviceId,
      deviceName: data.deviceName,
      host: data.host,
      port: data.port,
      path: data.path,
      endpoint: data.endpoint,
      transport: data.transport,
      version: data.version,
      expiresAt: data.expiresAt,
    });

    dispatch({
      type: 'SET_NOTICE',
      notice: {
        id: `qr-connect-${Date.now()}`,
        message: `QR válido: conectando con ${data.deviceName}...`,
        tone: 'accent',
        timestamp: Date.now(),
      },
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/75 sm:p-4 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Administrar dispositivos y Companion Bridge"
        onClick={(e) => e.stopPropagation()}
        className="flex max-h-[90vh] w-full sm:max-w-xl flex-col rounded-t-2xl sm:rounded-xl border border-[#262D2A] bg-[#151917] text-[#E6ECE8] shadow-2xl"
      >
        {/* Mobile sheet drag bar */}
        <div className="sm:hidden flex justify-center pt-2.5">
          <div className="h-1 w-10 rounded-full bg-[#353F3B]" />
        </div>

        {/* Header */}
        <div className="flex items-center justify-between gap-3 border-b border-[#222825] px-4 py-3">
          <div className="min-w-0">
            <h2 className="font-display text-sm font-semibold text-[#E6ECE8]">
              Dispositivos y Sincronización QR
            </h2>
            <p className="text-[11px] text-[#66736B] truncate">
              Estado: {CONNECTION_STATUS_LABELS[remote.status]} · Protocolo Companion Bridge v1.0
            </p>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => setDiagnosticsOpen(true)}
              title="Abrir diagnóstico de QR y sincronización"
              className="inline-flex h-8 items-center gap-1.5 rounded-md border border-[#262D2A] bg-[#101312] px-2.5 text-[11px] font-medium text-[#D6DFDA] hover:border-[#353F3B] hover:bg-[#1B201E] transition-colors"
            >
              <Activity
                className={`h-3.5 w-3.5 ${
                  lastScanReport && !lastScanReport.valid
                    ? 'text-[#F87171]'
                    : 'text-[#4ADE80]'
                }`}
              />
              <span className="hidden sm:inline">Diagnóstico</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Cerrar dispositivos"
              className="flex h-9 w-9 items-center justify-center rounded-md text-[#93A198] hover:bg-[#212825] hover:text-[#E6ECE8]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex items-center gap-1 overflow-x-auto border-b border-[#222825] bg-[#101312] px-4 py-2">
          {(
            [
              {id: 'connection', label: 'Conexión', icon: Wifi},
              {id: 'qr', label: 'Código QR', icon: QrCode},
              {
                id: 'protocol',
                label: `Protocolo (${protocolHistory.length})`,
                icon: Code2,
              },
            ] as const
          ).map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`inline-flex h-9 items-center gap-1.5 rounded-md px-3 text-xs font-medium whitespace-nowrap transition-colors ${
                  active
                    ? 'border border-[#22C55E]/40 bg-[#22C55E]/15 text-[#4ADE80]'
                    : 'border border-transparent text-[#93A198] hover:bg-[#1B201E] hover:text-[#E6ECE8]'
                }`}
              >
                <Icon className="h-3.5 w-3.5 shrink-0" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>

        {/* Body */}
        <div className="loopa-scroll flex-1 overflow-y-auto p-4 space-y-4">
          {pairingNotice ? (
            <div className="flex items-start gap-2 rounded-lg border border-[#22C55E]/40 bg-[#22C55E]/10 p-3 text-xs text-[#86EFAC]">
              <ScanLine className="h-4 w-4 shrink-0 mt-0.5" />
              <div className="flex-1 min-w-0 break-words">{pairingNotice}</div>
              <button
                type="button"
                onClick={() => setPairingNotice(null)}
                aria-label="Ocultar aviso"
                className="shrink-0 text-[#86EFAC]/70 hover:text-[#86EFAC]"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          ) : null}

          {tab === 'connection' ? (
            <>
              {/* Honest current state summary */}
              <div className="rounded-lg border border-[#262D2A] bg-[#101312] p-3.5 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-xs font-semibold text-[#E6ECE8]">
                    {isBusy ? (
                      <Loader2 className="h-4 w-4 animate-spin text-[#4ADE80]" />
                    ) : isConnected ? (
                      <CheckCircle2 className="h-4 w-4 text-[#4ADE80]" />
                    ) : (
                      <Unplug className="h-4 w-4 text-[#93A198]" />
                    )}
                    <span>{CONNECTION_STATUS_LABELS[remote.status]}</span>
                  </div>
                  {isConnected ? (
                    <button
                      type="button"
                      onClick={() => bridge.disconnect()}
                      className="text-[11px] font-medium text-[#F87171] hover:underline"
                    >
                      Desconectar
                    </button>
                  ) : (
                    <span className="font-mono text-[11px] text-[#66736B]">
                      Modo DEMO activo
                    </span>
                  )}
                </div>

                <dl className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1 text-xs">
                  <div>
                    <dt className="text-[11px] text-[#66736B]">Dispositivo conectado</dt>
                    <dd className="text-[#D6DFDA]">
                      {remote.connectedDevice?.name ?? 'Ningún dispositivo'}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[11px] text-[#66736B]">Aplicación remota</dt>
                    <dd className="text-[#D6DFDA]">
                      {remote.detectedAppName
                        ? `${remote.detectedAppName} ${remote.detectedAppVersion ?? ''}`.trim()
                        : 'No detectada (solo local)'}
                    </dd>
                  </div>
                </dl>

                {remote.lastError ? (
                  <div className="mt-2 space-y-2 rounded-md border border-[#D97706]/35 bg-[#D97706]/10 p-2.5 text-[11px] leading-relaxed text-[#FCD34D]">
                    <div className="flex items-start gap-2">
                      <AlertCircle className="h-3.5 w-3.5 shrink-0 mt-0.5" />
                      <span className="break-words">{remote.lastError}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setDiagnosticsOpen(true)}
                      className="inline-flex items-center gap-1 font-medium text-[#E6ECE8] underline hover:text-[#4ADE80]"
                    >
                      <Activity className="h-3 w-3" />
                      <span>Ver diagnóstico detallado de sincronización</span>
                    </button>
                  </div>
                ) : null}
              </div>

              {/* Discovery action */}
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <div className="text-xs font-medium text-[#E6ECE8]">
                      Descubrimiento en red local
                    </div>
                    <div className="text-[11px] text-[#66736B]">
                      {remote.lastScanAt
                        ? `Última búsqueda: ${new Date(remote.lastScanAt).toLocaleTimeString('es-ES')}`
                        : 'Busca instancias de LOOPA Suite con puente activo'}
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => void bridge.scanForDevices()}
                    className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-md border border-[#22C55E]/45 bg-[#22C55E]/15 px-3 text-xs font-medium text-[#4ADE80] hover:bg-[#22C55E]/25 disabled:opacity-45 transition-colors whitespace-nowrap"
                  >
                    {remote.status === 'searching' ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Radio className="h-3.5 w-3.5" />
                    )}
                    <span>
                      {remote.status === 'searching' ? 'Buscando...' : 'Buscar'}
                    </span>
                  </button>
                </div>

                <div className="rounded-md border border-dashed border-[#2B3330] px-3 py-4 text-center text-xs text-[#66736B]">
                  {remote.status === 'searching'
                    ? 'Comprobando servicios Companion Bridge...'
                    : 'No hay dispositivos emparejados ni hosts LOOPA detectados. Usa Escanear QR o introduce la dirección real.'}
                </div>
              </div>

              {/* Manual bridge transport configuration */}
              <div className="space-y-3 border-t border-[#222825] pt-4">
                <div className="text-xs font-medium text-[#E6ECE8]">
                  Configuración de transporte (Companion Bridge Client)
                </div>

                <SelectControl<TransportKind>
                  label="Protocolo de transporte"
                  variant="segmented"
                  value={remote.transport}
                  options={[
                    {value: 'websocket', label: 'WebSocket'},
                    {value: 'webrtc', label: 'WebRTC'},
                  ]}
                  onChange={handleTransportChange}
                />

                <div className="space-y-1.5">
                  <label
                    htmlFor="bridge-endpoint-url"
                    className="block text-xs text-[#93A198]"
                  >
                    Dirección real del servidor puente
                  </label>
                  <div className="flex gap-2">
                    <input
                      id="bridge-endpoint-url"
                      type="text"
                      value={endpointDraft}
                      onChange={(e) => {
                        setEndpointDraft(e.target.value);
                        bridge.setEndpointUrl(e.target.value);
                      }}
                      placeholder="wss://<ip-real-host>:9470/loopa-bridge"
                      className="h-10 min-w-0 flex-1 rounded-md border border-[#262D2A] bg-[#101312] px-2.5 font-mono text-xs text-[#E6ECE8] focus:border-[#22C55E] focus:outline-none"
                    />
                    <button
                      type="button"
                      disabled={isBusy || !endpointDraft.trim()}
                      onClick={() => void bridge.connect(endpointDraft)}
                      className="h-10 shrink-0 rounded-md border border-[#262D2A] bg-[#1B201E] px-3.5 text-xs font-medium text-[#E6ECE8] hover:border-[#353F3B] hover:bg-[#212825] disabled:opacity-45 transition-colors whitespace-nowrap"
                    >
                      {remote.status === 'connecting' ? 'Conectando...' : 'Conectar'}
                    </button>
                  </div>
                </div>

                <SwitchControl
                  label="Reconexión automática"
                  description="Backoff exponencial (1.2s hasta 15s, máx. 5 intentos)"
                  checked={autoReconnect}
                  onChange={(next) => {
                    setAutoReconnect(next);
                    bridge.setReconnectEnabled(next);
                  }}
                />
              </div>

              {/* Quick shortcuts to open QR scanner & diagnostics */}
              <div className="flex flex-col sm:flex-row gap-2 border-t border-[#222825] pt-4">
                <button
                  type="button"
                  onClick={() => setScannerOpen(true)}
                  className="flex h-11 flex-1 items-center justify-center gap-2 rounded-lg border border-[#22C55E]/40 bg-[#22C55E]/15 text-xs font-semibold text-[#4ADE80] hover:bg-[#22C55E]/25 transition-colors"
                >
                  <ScanLine className="h-4 w-4" />
                  <span>Escanear QR (cámara)</span>
                </button>
                <button
                  type="button"
                  onClick={() => setDiagnosticsOpen(true)}
                  className="flex h-11 items-center justify-center gap-2 rounded-lg border border-[#262D2A] bg-[#101312] px-4 text-xs font-medium text-[#D6DFDA] hover:border-[#353F3B] hover:bg-[#1B201E] transition-colors"
                >
                  <Activity className="h-4 w-4 text-[#4ADE80]" />
                  <span>Diagnóstico QR</span>
                </button>
              </div>
            </>
          ) : null}

          {tab === 'qr' ? (
            <QRPairingCard
              payload={pairingPayload}
              onRegenerate={() => setQrSeed((s) => s + 1)}
              onOpenScanner={() => setScannerOpen(true)}
            />
          ) : null}

          {tab === 'protocol' ? (
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs text-[#93A198]">
                  Mensajes tipados del protocolo (los tokens de autenticación se enmascaran automáticamente).
                </p>
                {protocolHistory.length > 0 ? (
                  <button
                    type="button"
                    onClick={() => bridge.clearHistory()}
                    className="inline-flex h-8 shrink-0 items-center gap-1 rounded-md border border-[#262D2A] bg-[#101312] px-2.5 text-[11px] text-[#93A198] hover:text-[#E6ECE8]"
                  >
                    <Trash2 className="h-3 w-3" />
                    Limpiar
                  </button>
                ) : null}
              </div>

              {protocolHistory.length === 0 ? (
                <div className="rounded-md border border-dashed border-[#2B3330] p-6 text-center text-xs text-[#66736B]">
                  Interactúa con cualquier panel o intenta una vinculación QR para inspeccionar aquí los mensajes del protocolo.
                </div>
              ) : (
                <div className="space-y-2">
                  {protocolHistory.map((rec) => (
                    <div
                      key={rec.id}
                      className="rounded-md border border-[#222825] bg-[#101312] p-2.5 space-y-1"
                    >
                      <div className="flex items-center justify-between gap-2 text-[11px]">
                        <span className="font-mono font-medium text-[#4ADE80]">
                          {rec.direction === 'inbound' ? '← ' : '→ '}
                          {rec.type}
                        </span>
                        <span className="font-mono text-[#66736B] tabular-nums">
                          {new Date(rec.timestamp).toLocaleTimeString('es-ES')} · {rec.reason}
                        </span>
                      </div>
                      <pre className="overflow-x-auto font-mono text-[10px] leading-relaxed text-[#A7B5AC]">
                        {JSON.stringify(rec.payload)}
                      </pre>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ) : null}
        </div>
      </div>

      <QRScannerModal
        open={scannerOpen}
        onClose={() => setScannerOpen(false)}
        onVerifiedSession={handleVerifiedSession}
        onScanAttempt={handleScanAttempt}
        onOpenDiagnostics={() => setDiagnosticsOpen(true)}
      />

      <SyncDiagnosticsModal
        open={diagnosticsOpen}
        onClose={() => setDiagnosticsOpen(false)}
        lastScannedData={lastScannedData}
        lastScanReport={lastScanReport}
        onOpenScanner={() => setScannerOpen(true)}
      />
    </div>
  );
};
