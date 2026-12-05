import React, {useState} from 'react';
import {
  Activity,
  AlertTriangle,
  Check,
  CheckCircle2,
  Copy,
  FileCode2,
  Loader2,
  Network,
  RefreshCcw,
  Wifi,
  X,
  XCircle,
} from 'lucide-react';
import {
  CANONICAL_QR_SPEC_JSON,
  CANONICAL_QR_SPEC_URI,
  maskSecretToken,
  type SyncStageStatus,
} from '../protocol';
import type {EndpointProbeResult} from '../connection';
import {useCompanion} from '../state';
import type {
  DecodedPairingData,
  QRDiagnosticReport,
  QRFieldStatus,
} from './qrParser';

interface SyncDiagnosticsModalProps {
  open: boolean;
  onClose: () => void;
  lastScannedData?: DecodedPairingData | null;
  lastScanReport?: QRDiagnosticReport | null;
  onOpenScanner?: () => void;
}

const FIELD_STATUS_META: Record<
  QRFieldStatus,
  {label: string; colorClass: string}
> = {
  ok: {label: 'OK', colorClass: 'text-[#4ADE80]'},
  alias: {label: 'ALIAS', colorClass: 'text-[#60A5FA]'},
  defaulted: {label: 'POR DEFECTO', colorClass: 'text-[#93A198]'},
  missing: {label: 'FALTA', colorClass: 'text-[#FBBF24]'},
  invalid: {label: 'INVÁLIDO', colorClass: 'text-[#F87171]'},
};

function renderStageIcon(status: SyncStageStatus) {
  switch (status) {
    case 'ok':
      return <CheckCircle2 className="h-4 w-4 text-[#4ADE80]" />;
    case 'pending':
      return <Loader2 className="h-4 w-4 animate-spin text-[#4ADE80]" />;
    case 'warning':
      return <AlertTriangle className="h-4 w-4 text-[#FBBF24]" />;
    case 'error':
      return <XCircle className="h-4 w-4 text-[#F87171]" />;
    default:
      return <AlertTriangle className="h-4 w-4 text-[#66736B]" />;
  }
}

export const SyncDiagnosticsModal: React.FC<SyncDiagnosticsModalProps> = ({
  open,
  onClose,
  lastScannedData,
  lastScanReport,
  onOpenScanner,
}) => {
  const {remote, bridge} = useCompanion();
  const [testingConnection, setTestingConnection] = useState(false);
  const [probeResult, setProbeResult] = useState<EndpointProbeResult | null>(null);
  const [copiedSpec, setCopiedSpec] = useState<'json' | 'uri' | null>(null);
  const [showSpec, setShowSpec] = useState(false);

  if (!open) return null;

  const isConnected = remote.status === 'connected';
  const hasReport = Boolean(lastScanReport);
  const isQrValid = Boolean(lastScanReport?.valid && lastScannedData);
  const isExpired =
    lastScannedData?.expiresAt !== null &&
    lastScannedData?.expiresAt !== undefined &&
    Date.now() > lastScannedData.expiresAt;

  const targetEndpoint =
    lastScannedData?.endpoint ??
    remote.handshake.targetEndpoint ??
    (remote.endpointUrl.trim() || null);

  const stage1Status: SyncStageStatus = !hasReport
    ? 'idle'
    : lastScanReport?.failureCode === 'EMPTY' ||
        lastScanReport?.failureCode === 'PARSE_ERROR' ||
        lastScanReport?.failureCode === 'UNSAFE_SCHEME' ||
        lastScanReport?.failureCode === 'UNRECOGNIZED_FORMAT'
      ? 'error'
      : 'ok';

  const hostCheck = lastScanReport?.fieldChecks.find(
    (c) => c.canonical === 'host / endpoint'
  );
  const stage2Status: SyncStageStatus = !hasReport
    ? 'idle'
    : hostCheck?.status === 'ok' || hostCheck?.status === 'alias'
      ? 'ok'
      : stage1Status === 'error'
        ? 'idle'
        : 'error';

  const tokenCheck = lastScanReport?.fieldChecks.find(
    (c) => c.canonical === 'sessionToken'
  );
  const stage3Status: SyncStageStatus = !hasReport
    ? 'idle'
    : stage1Status === 'error'
      ? 'idle'
      : tokenCheck?.status === 'missing' ||
          tokenCheck?.status === 'invalid' ||
          lastScanReport?.failureCode === 'EXPIRED' ||
          lastScanReport?.failureCode === 'INVALID_EXPIRATION' ||
          lastScanReport?.failureCode === 'UNSUPPORTED_PROTOCOL_VERSION' ||
          isExpired
        ? 'error'
        : isQrValid && !lastScanReport?.hasExplicitExpiration
          ? 'warning'
          : isQrValid
            ? 'ok'
            : 'idle';

  const stages: Array<{
    id: string;
    title: string;
    status: SyncStageStatus;
    desc: string;
  }> = [
    {
      id: 'qr',
      title: '1. QR leído y formato reconocido',
      status: stage1Status,
      desc: !hasReport
        ? 'Aún no se ha escaneado ningún código QR de LOOPA 2.1.'
        : stage1Status === 'error'
          ? lastScanReport?.errorMessage ?? 'Formato no reconocido.'
          : `Formato "${lastScanReport?.detectedFormat}" (${lastScanReport?.rawLength} car., ${lastScanReport?.foundKeys.length} claves detectadas).`,
    },
    {
      id: 'data',
      title: '2. Datos de dispositivo y red identificados',
      status: stage2Status,
      desc:
        stage2Status === 'ok'
          ? `${lastScannedData?.deviceName ?? 'Host'} · ${hostCheck?.valuePreview ?? ''}`
          : hostCheck?.note ?? 'Esperando extracción real de host/IP y puerto.',
    },
    {
      id: 'session',
      title: '3. Token de autenticación y vigencia validados',
      status: stage3Status,
      desc:
        stage3Status === 'ok' && lastScannedData
          ? `Token ${maskSecretToken(lastScannedData.sessionToken)} válido${
              lastScannedData.sessionId ? ` · sesión ${lastScannedData.sessionId}` : ''
            }.`
          : stage3Status === 'warning' && lastScannedData
            ? `Token ${maskSecretToken(lastScannedData.sessionToken)} válido, pero el QR no incluye fecha de caducidad (expiresAt).`
            : isExpired
              ? 'La invitación QR ha caducado. Genera una nueva en LOOPA 2.1.'
              : tokenCheck?.note ??
                lastScanReport?.errorMessage ??
                'Validación de token pendiente.',
    },
    {
      id: 'host',
      title: '4. Dispositivo anfitrión alcanzado en red',
      status: remote.handshake.hostReached.status,
      desc: remote.handshake.hostReached.detail,
    },
    {
      id: 'channel',
      title: '5. Canal de comunicación abierto',
      status: remote.handshake.channelOpen.status,
      desc: remote.handshake.channelOpen.detail,
    },
    {
      id: 'auth',
      title: '6. Autenticación mutua confirmada (pair.ack)',
      status: remote.handshake.authenticated.status,
      desc: remote.handshake.authenticated.detail,
    },
    {
      id: 'sync',
      title: '7. Sincronización bidireccional verificada',
      status: remote.handshake.bidirectionalVerified.status,
      desc: remote.handshake.bidirectionalVerified.detail,
    },
  ];

  const completedCount = stages.filter((s) => s.status === 'ok').length;

  const handleRealProbe = async () => {
    if (!targetEndpoint) return;
    setTestingConnection(true);
    setProbeResult(null);
    try {
      const result = await bridge.testEndpointConnectivity(targetEndpoint);
      setProbeResult(result);
    } finally {
      setTestingConnection(false);
    }
  };

  const handleCopySpec = async (kind: 'json' | 'uri') => {
    try {
      await navigator.clipboard.writeText(
        kind === 'json' ? CANONICAL_QR_SPEC_JSON : CANONICAL_QR_SPEC_URI
      );
      setCopiedSpec(kind);
      setTimeout(() => setCopiedSpec(null), 1800);
    } catch {
      // Clipboard may be restricted in sandboxed contexts
    }
  };

  const isHttpsContext =
    typeof window !== 'undefined' && window.location?.protocol === 'https:';

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/75 sm:p-4 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Diagnóstico de sincronización y validación QR"
        onClick={(e) => e.stopPropagation()}
        className="flex max-h-[92vh] w-full sm:max-w-2xl flex-col rounded-t-2xl sm:rounded-xl border border-[#262D2A] bg-[#151917] text-[#E6ECE8] shadow-2xl"
      >
        <div className="sm:hidden flex justify-center pt-2.5">
          <div className="h-1 w-10 rounded-full bg-[#353F3B]" />
        </div>

        {/* Header */}
        <div className="flex items-center justify-between gap-3 border-b border-[#222825] px-4 py-3">
          <div className="flex items-center gap-2 min-w-0">
            <Activity className="h-4 w-4 shrink-0 text-[#4ADE80]" />
            <div className="min-w-0">
              <h2 className="font-display text-sm font-semibold truncate">
                Diagnóstico QR y Sincronización
              </h2>
              <p className="text-[11px] text-[#66736B] truncate">
                Tokens secretos enmascarados automáticamente · Estado real sin simulación
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar diagnóstico"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-[#93A198] hover:bg-[#212825] hover:text-[#E6ECE8]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Body */}
        <div className="loopa-scroll flex-1 overflow-y-auto p-4 space-y-4">
          {/* Context bar */}
          <div className="rounded-lg border border-[#262D2A] bg-[#101312] p-3.5 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-semibold text-[#E6ECE8]">
                Entorno de red ({isHttpsContext ? 'HTTPS' : 'HTTP local'})
              </span>
              <span
                className={`inline-flex items-center gap-1.5 font-mono text-[11px] ${
                  isConnected ? 'text-[#4ADE80]' : 'text-[#93A198]'
                }`}
              >
                <Wifi className="h-3 w-3" />
                {isConnected ? 'Conectado al anfitrión' : 'Sin conexión activa (DEMO)'}
              </span>
            </div>
            {isHttpsContext ? (
              <p className="text-[11px] leading-relaxed text-[#93A198]">
                Nota iPadOS / Safari: al ejecutarse bajo <span className="font-mono text-[#D6DFDA]">HTTPS</span>, los navegadores bloquean sockets <span className="font-mono text-[#D6DFDA]">ws://</span> hacia IPs de red local. LOOPA 2.1 debe exponer <span className="font-mono text-[#4ADE80]">wss://</span> (TLS) o señalización segura.
              </p>
            ) : (
              <p className="text-[11px] leading-relaxed text-[#93A198]">
                Asegúrate de que ambos dispositivos estén en la misma red Wi-Fi y con el permiso de red local habilitado en iPadOS.
              </p>
            )}
          </div>

          {/* Decoded QR comparison (shown whenever a scan happened, valid OR failed!) */}
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-[#D6DFDA]">
                Inspección del último QR decodificado
              </span>
              {lastScanReport ? (
                <span
                  className={`font-mono text-[11px] ${
                    lastScanReport.valid ? 'text-[#4ADE80]' : 'text-[#F87171]'
                  }`}
                >
                  {lastScanReport.valid
                    ? 'VÁLIDO'
                    : `FALLO: ${lastScanReport.failureCode ?? 'ERROR'}`}
                </span>
              ) : null}
            </div>

            {!lastScanReport ? (
              <div className="rounded-lg border border-dashed border-[#2B3330] bg-[#101312] p-4 text-center space-y-2">
                <p className="text-xs text-[#66736B]">
                  Escanea o pega un código QR de LOOPA 2.1 para comparar su estructura campo por campo contra el protocolo esperado.
                </p>
                {onOpenScanner ? (
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenScanner();
                    }}
                    className="inline-flex h-8 items-center gap-1.5 rounded-md border border-[#22C55E]/40 bg-[#22C55E]/15 px-3 text-xs font-medium text-[#4ADE80] hover:bg-[#22C55E]/25 transition-colors"
                  >
                    Abrir lector QR
                  </button>
                ) : null}
              </div>
            ) : (
              <div className="space-y-2.5 rounded-lg border border-[#262D2A] bg-[#101312] p-3">
                {/* Summary metadata */}
                <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono text-[#93A198]">
                  <span>
                    Formato: <strong className="text-[#E6ECE8]">{lastScanReport.detectedFormat}</strong>
                    {lastScanReport.detectedScheme ? ` (${lastScanReport.detectedScheme})` : ''}
                  </span>
                  <span className="tabular-nums">
                    {new Date(lastScanReport.timestamp).toLocaleTimeString('es-ES')} · {lastScanReport.rawLength} car.
                  </span>
                </div>

                {/* Compatibility explanation */}
                <div
                  className={`rounded-md border p-2.5 text-[11px] leading-relaxed ${
                    lastScanReport.valid
                      ? 'border-[#22C55E]/30 bg-[#22C55E]/10 text-[#86EFAC]'
                      : 'border-[#F87171]/35 bg-[#F87171]/10 text-[#FCA5A5]'
                  }`}
                >
                  {lastScanReport.compatibilityHint}
                </div>

                {/* Masked raw preview */}
                <div className="space-y-1">
                  <div className="text-[10px] font-medium uppercase tracking-wider text-[#66736B]">
                    Contenido decodificado (tokens enmascarados)
                  </div>
                  <pre className="loopa-scroll max-h-28 overflow-auto rounded border border-[#222825] bg-[#0B0D0C] p-2.5 font-mono text-[10px] leading-relaxed text-[#A7B5AC] whitespace-pre-wrap break-all select-text">
                    {lastScanReport.sanitizedPreview}
                  </pre>
                </div>

                {/* Discovered keys */}
                {lastScanReport.foundKeys.length > 0 ? (
                  <div className="text-[11px] font-mono text-[#93A198] break-all">
                    <span className="text-[#66736B]">Propiedades detectadas: </span>
                    <span className="text-[#D6DFDA]">
                      {lastScanReport.foundKeys.join(', ')}
                    </span>
                  </div>
                ) : null}

                {/* Field-by-field comparison table */}
                {lastScanReport.fieldChecks.length > 0 ? (
                  <div className="overflow-x-auto rounded border border-[#222825]">
                    <table className="w-full text-left text-[11px]">
                      <thead className="border-b border-[#222825] bg-[#151917] text-[10px] uppercase tracking-wider text-[#66736B]">
                        <tr>
                          <th className="px-2.5 py-2 font-medium">Campo esperado</th>
                          <th className="px-2.5 py-2 font-medium">Estado</th>
                          <th className="px-2.5 py-2 font-medium">Clave / Valor</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#1E2421]">
                        {lastScanReport.fieldChecks.map((check) => {
                          const meta = FIELD_STATUS_META[check.status];
                          return (
                            <tr key={check.canonical} className="align-top">
                              <td className="px-2.5 py-2">
                                <div className="font-medium text-[#E6ECE8]">
                                  {check.label}
                                  {check.required ? (
                                    <span className="ml-1 text-[#F87171]">*</span>
                                  ) : null}
                                </div>
                                <div className="font-mono text-[10px] text-[#66736B]">
                                  {check.canonical}
                                </div>
                              </td>
                              <td className="px-2.5 py-2 whitespace-nowrap">
                                <span
                                  className={`font-mono text-[10px] font-semibold ${meta.colorClass}`}
                                >
                                  {meta.label}
                                </span>
                              </td>
                              <td className="px-2.5 py-2 min-w-[180px]">
                                {check.matchedKey || check.valuePreview ? (
                                  <div className="font-mono text-[10px] text-[#D6DFDA] break-all">
                                    {check.matchedKey ? (
                                      <span className="text-[#93A198]">
                                        {check.matchedKey}:{' '}
                                      </span>
                                    ) : null}
                                    {check.valuePreview ?? ''}
                                  </div>
                                ) : null}
                                <div className="text-[10px] text-[#93A198] leading-snug mt-0.5">
                                  {check.note}
                                </div>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                ) : null}
              </div>
            )}
          </div>

          {/* 7 Real Handshake Stages */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs font-medium text-[#D6DFDA]">
              <span>Etapas reales de vinculación</span>
              <span className="font-mono text-[11px] tabular-nums text-[#93A198]">
                {completedCount} / {stages.length} OK
              </span>
            </div>

            <div className="divide-y divide-[#222825] rounded-lg border border-[#262D2A] bg-[#101312]">
              {stages.map((stage) => (
                <div key={stage.id} className="flex items-start gap-3 p-3">
                  <div className="mt-0.5 shrink-0">{renderStageIcon(stage.status)}</div>
                  <div className="min-w-0 flex-1">
                    <div className="text-xs font-medium text-[#E6ECE8]">
                      {stage.title}
                    </div>
                    <div className="mt-0.5 text-[11px] text-[#93A198] leading-snug break-words">
                      {stage.desc}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Real endpoint reachability test (NO simulated timer) */}
          {targetEndpoint ? (
            <div className="space-y-2 rounded-lg border border-[#262D2A] bg-[#101312] p-3">
              <div className="flex items-center justify-between gap-2 text-[11px]">
                <span className="font-medium text-[#D6DFDA]">
                  Prueba real de socket
                </span>
                <span className="font-mono text-[10px] text-[#93A198] truncate max-w-[260px]">
                  {targetEndpoint}
                </span>
              </div>
              <button
                type="button"
                disabled={testingConnection}
                onClick={() => void handleRealProbe()}
                className="flex h-9 w-full items-center justify-center gap-1.5 rounded-md border border-[#262D2A] bg-[#151917] text-xs font-medium text-[#E6ECE8] hover:border-[#353F3B] hover:bg-[#1B201E] disabled:opacity-50 transition-colors"
              >
                {testingConnection ? (
                  <RefreshCcw className="h-3.5 w-3.5 animate-spin text-[#4ADE80]" />
                ) : (
                  <Network className="h-3.5 w-3.5 text-[#4ADE80]" />
                )}
                <span>
                  {testingConnection
                    ? 'Comprobando conexión real...'
                    : 'Probar conectividad WebSocket real'}
                </span>
              </button>

              {probeResult ? (
                <div
                  className={`rounded border p-2.5 font-mono text-[10px] leading-relaxed ${
                    probeResult.reachable
                      ? 'border-[#22C55E]/35 bg-[#22C55E]/10 text-[#86EFAC]'
                      : 'border-[#D97706]/35 bg-[#D97706]/10 text-[#FCD34D]'
                  }`}
                >
                  {probeResult.detail}
                </div>
              ) : null}
            </div>
          ) : null}

          {/* Canonical Shared Protocol Specification for LOOPA 2.1 */}
          <div className="rounded-lg border border-[#262D2A] bg-[#101312]">
            <button
              type="button"
              onClick={() => setShowSpec((v) => !v)}
              className="flex w-full items-center justify-between gap-2 px-3.5 py-2.5 text-left text-xs font-medium text-[#E6ECE8] hover:bg-[#151917] transition-colors rounded-lg"
            >
              <span className="inline-flex items-center gap-2">
                <FileCode2 className="h-4 w-4 text-[#4ADE80]" />
                <span>Especificación QR esperada para LOOPA 2.1</span>
              </span>
              <span className="font-mono text-[10px] text-[#93A198]">
                {showSpec ? 'Ocultar' : 'Mostrar'}
              </span>
            </button>

            {showSpec ? (
              <div className="border-t border-[#222825] p-3.5 space-y-3">
                <p className="text-[11px] leading-relaxed text-[#93A198]">
                  LOOPA Companion acepta el formato canónico en JSON o URI compacta (además de alias habituales como <span className="font-mono text-[#D6DFDA]">token</span>, <span className="font-mono text-[#D6DFDA]">authToken</span>, <span className="font-mono text-[#D6DFDA]">pairingToken</span>, <span className="font-mono text-[#D6DFDA]">wsUrl</span> o <span className="font-mono text-[#D6DFDA]">ip</span>). Nunca acepta invitaciones sin token real.
                </p>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-[10px] uppercase text-[#66736B]">
                      Formato JSON canónico
                    </span>
                    <button
                      type="button"
                      onClick={() => void handleCopySpec('json')}
                      className="inline-flex items-center gap-1 text-[10px] text-[#93A198] hover:text-[#4ADE80]"
                    >
                      {copiedSpec === 'json' ? (
                        <>
                          <Check className="h-3 w-3 text-[#4ADE80]" />
                          <span className="text-[#4ADE80]">Copiado</span>
                        </>
                      ) : (
                        <>
                          <Copy className="h-3 w-3" />
                          <span>Copiar JSON</span>
                        </>
                      )}
                    </button>
                  </div>
                  <pre className="loopa-scroll overflow-x-auto rounded border border-[#222825] bg-[#0B0D0C] p-2.5 font-mono text-[10px] leading-relaxed text-[#A7B5AC] select-text">
                    {CANONICAL_QR_SPEC_JSON}
                  </pre>
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-[10px] uppercase text-[#66736B]">
                      Formato URI compacto
                    </span>
                    <button
                      type="button"
                      onClick={() => void handleCopySpec('uri')}
                      className="inline-flex items-center gap-1 text-[10px] text-[#93A198] hover:text-[#4ADE80]"
                    >
                      {copiedSpec === 'uri' ? (
                        <>
                          <Check className="h-3 w-3 text-[#4ADE80]" />
                          <span className="text-[#4ADE80]">Copiado</span>
                        </>
                      ) : (
                        <>
                          <Copy className="h-3 w-3" />
                          <span>Copiar URI</span>
                        </>
                      )}
                    </button>
                  </div>
                  <pre className="loopa-scroll overflow-x-auto rounded border border-[#222825] bg-[#0B0D0C] p-2.5 font-mono text-[10px] leading-relaxed text-[#A7B5AC] whitespace-pre-wrap break-all select-text">
                    {CANONICAL_QR_SPEC_URI}
                  </pre>
                </div>
              </div>
            ) : null}
          </div>
        </div>
      </div>
    </div>
  );
};
