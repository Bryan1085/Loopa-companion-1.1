import React, {useMemo, useState} from 'react';
import {
  AlertCircle,
  Code2,
  Loader2,
  QrCode,
  Radio,
  Trash2,
  Unplug,
  Wifi,
  X,
} from 'lucide-react';
import {SelectControl, SwitchControl} from '../components';
import {CONNECTION_STATUS_LABELS} from '../connection';
import type {TransportKind} from '../protocol';
import {useCompanion} from '../state';
import {QRPairingCard} from './QRPairingCard';

interface DevicesModalProps {
  open: boolean;
  onClose: () => void;
}

type ModalTab = 'connection' | 'qr' | 'protocol';

export const DevicesModal: React.FC<DevicesModalProps> = ({open, onClose}) => {
  const {remote, bridge, protocolHistory} = useCompanion();
  const [tab, setTab] = useState<ModalTab>('connection');
  const [endpointDraft, setEndpointDraft] = useState(remote.endpointUrl);
  const [autoReconnect, setAutoReconnect] = useState(
    () => bridge.getReconnectPolicy().enabled
  );
  const [qrSeed, setQrSeed] = useState(0);

  const pairingPayload = useMemo(() => {
    void qrSeed;
    return bridge.generatePairingPayload('LOOPA Companion Web');
  }, [bridge, qrSeed, remote.transport, remote.endpointUrl]);

  if (!open) return null;

  const isBusy =
    remote.status === 'searching' ||
    remote.status === 'connecting' ||
    remote.status === 'reconnecting';

  const handleTransportChange = (kind: TransportKind) => {
    bridge.setTransport(kind);
    const updated = bridge.getState().endpointUrl;
    setEndpointDraft(updated);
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
              Dispositivos y Companion Bridge
            </h2>
            <p className="text-[11px] text-[#66736B] truncate">
              Estado actual: {CONNECTION_STATUS_LABELS[remote.status]} · Sin sincronización real en Fase 1
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar dispositivos"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md text-[#93A198] hover:bg-[#212825] hover:text-[#E6ECE8]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Tabs */}
        <div className="flex items-center gap-1 border-b border-[#222825] bg-[#101312] px-4 py-2">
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
          {tab === 'connection' ? (
            <>
              {/* Honest current state summary */}
              <div className="rounded-lg border border-[#262D2A] bg-[#101312] p-3.5 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-xs font-semibold text-[#E6ECE8]">
                    {isBusy ? (
                      <Loader2 className="h-4 w-4 animate-spin text-[#4ADE80]" />
                    ) : (
                      <Unplug className="h-4 w-4 text-[#93A198]" />
                    )}
                    <span>{CONNECTION_STATUS_LABELS[remote.status]}</span>
                  </div>
                  <span className="font-mono text-[11px] text-[#66736B]">
                    Modo DEMO activo
                  </span>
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
                      {remote.detectedAppName ?? 'No detectada (solo local)'}
                    </dd>
                  </div>
                </dl>

                {remote.lastError ? (
                  <div className="mt-2 flex items-start gap-2 rounded-md border border-[#D97706]/35 bg-[#D97706]/10 p-2.5 text-[11px] leading-relaxed text-[#FCD34D]">
                    <AlertCircle className="h-3.5 w-3.5 shrink-0 mt-0.5" />
                    <span>{remote.lastError}</span>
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

                <div className="rounded-md border border-dashed border-[#2B3330] px-3 py-5 text-center text-xs text-[#66736B]">
                  {remote.status === 'searching'
                    ? 'Escaneando servicios Companion Bridge...'
                    : 'No hay dispositivos emparejados ni hosts LOOPA detectados.'}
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
                    Dirección del servidor puente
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
                      placeholder="ws://192.168.1.24:9470/loopa-bridge"
                      className="h-10 min-w-0 flex-1 rounded-md border border-[#262D2A] bg-[#101312] px-2.5 font-mono text-xs text-[#E6ECE8] focus:border-[#22C55E] focus:outline-none"
                    />
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => void bridge.connect(endpointDraft)}
                      className="h-10 shrink-0 rounded-md border border-[#262D2A] bg-[#1B201E] px-3.5 text-xs font-medium text-[#E6ECE8] hover:border-[#353F3B] hover:bg-[#212825] disabled:opacity-45 transition-colors whitespace-nowrap"
                    >
                      {remote.status === 'connecting' ? 'Probando...' : 'Conectar'}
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

              {/* Phase 1 supported lifecycle states reference */}
              <div className="border-t border-[#222825] pt-3 text-[11px] text-[#66736B] leading-relaxed">
                Esta primera versión nunca simula una conexión falsa. Estados preparados en la máquina de conexión:{' '}
                <span className="text-[#93A198]">
                  Desconectado · Buscando dispositivos · Conectando · Conectado · Reconectando
                </span>
                .
              </div>
            </>
          ) : null}

          {tab === 'qr' ? (
            <QRPairingCard
              payload={pairingPayload}
              onRegenerate={() => setQrSeed((s) => s + 1)}
            />
          ) : null}

          {tab === 'protocol' ? (
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs text-[#93A198]">
                  Mensajes tipados generados por tus acciones DEMO (no enviados porque no hay puente activo).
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
                  Interactúa con cualquier panel (selecciona un objeto, edita Transform o cambia un modificador) para inspeccionar aquí el payload exacto del protocolo.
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
    </div>
  );
};
