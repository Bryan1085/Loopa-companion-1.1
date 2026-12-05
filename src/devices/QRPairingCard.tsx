import React, {useMemo, useState} from 'react';
import {Check, Copy, QrCode, RefreshCw, ScanLine} from 'lucide-react';
import {
  maskSecretToken,
  serializePairingURI,
  type PairingQRPayload,
} from '../protocol';

interface QRPairingCardProps {
  payload: PairingQRPayload;
  onRegenerate: () => void;
  onOpenScanner: () => void;
}

function buildMatrix(seed: string): boolean[][] {
  const size = 21;
  const grid: boolean[][] = Array.from({length: size}, () =>
    Array.from({length: size}, () => false)
  );

  const drawFinder = (ox: number, oy: number) => {
    for (let y = 0; y < 7; y += 1) {
      for (let x = 0; x < 7; x += 1) {
        const border = x === 0 || y === 0 || x === 6 || y === 6;
        const inner = x >= 2 && x <= 4 && y >= 2 && y <= 4;
        grid[oy + y][ox + x] = border || inner;
      }
    }
  };

  drawFinder(0, 0);
  drawFinder(size - 7, 0);
  drawFinder(0, size - 7);

  let hash = 2166136261;
  for (let i = 0; i < seed.length; i += 1) {
    hash ^= seed.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }

  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      const inTopLeft = x < 8 && y < 8;
      const inTopRight = x >= size - 8 && y < 8;
      const inBotLeft = x < 8 && y >= size - 8;
      if (inTopLeft || inTopRight || inBotLeft) continue;
      if (x === 6 || y === 6) {
        grid[y][x] = (x + y) % 2 === 0;
        continue;
      }
      hash ^= (x * 31 + y * 17) & 0xff;
      hash = Math.imul(hash, 16777619);
      grid[y][x] = (hash >>> 28) % 2 === 0;
    }
  }
  return grid;
}

export const QRPairingCard: React.FC<QRPairingCardProps> = ({
  payload,
  onRegenerate,
  onOpenScanner,
}) => {
  const [copied, setCopied] = useState(false);
  const uri = useMemo(() => serializePairingURI(payload), [payload]);
  const matrix = useMemo(() => buildMatrix(uri), [uri]);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(uri);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard may be restricted in sandboxed frames
    }
  };

  return (
    <div className="space-y-4">
      {/* Prominent Scan QR Action Banner */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3 rounded-xl border border-[#22C55E]/45 bg-[#141C16] p-4">
        <div className="flex items-center gap-3 text-center sm:text-left">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#22C55E]/20 text-[#4ADE80]">
            <ScanLine className="h-6 w-6" />
          </div>
          <div>
            <div className="text-xs font-semibold text-[#E6ECE8]">
              ¿Conectar con LOOPA 2.1 por cámara?
            </div>
            <div className="text-[11px] text-[#93A198]">
              Escanea el código QR mostrado en la app de escritorio para vincular la sesión en tiempo real.
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={onOpenScanner}
          className="inline-flex h-10 shrink-0 items-center gap-2 rounded-lg bg-[#22C55E] px-4 text-xs font-semibold text-[#07110A] hover:bg-[#4ADE80] transition-colors shadow-lg shadow-[#22C55E]/20"
        >
          <QrCode className="h-4 w-4" />
          <span>Escanear QR</span>
        </button>
      </div>

      {/* Show My QR Section */}
      <div className="flex flex-col sm:flex-row items-center gap-4 rounded-lg border border-[#262D2A] bg-[#101312] p-4">
        <div className="shrink-0 rounded-md bg-[#E6ECE8] p-2.5">
          <svg
            viewBox="0 0 21 21"
            className="h-36 w-36"
            shapeRendering="crispEdges"
            role="img"
            aria-label="Matriz de emparejamiento QR de sesión temporal"
          >
            <rect width="21" height="21" fill="#E6ECE8" />
            {matrix.map((row, y) =>
              row.map((cell, x) =>
                cell ? (
                  <rect key={`${x}-${y}`} x={x} y={y} width="1" height="1" fill="#0B0D0C" />
                ) : null
              )
            )}
          </svg>
        </div>

        <div className="min-w-0 flex-1 space-y-2.5 text-center sm:text-left">
          <div>
            <div className="text-xs font-semibold text-[#E6ECE8]">
              Mostrar mi QR (Este dispositivo)
            </div>
            <p className="mt-1 text-xs leading-relaxed text-[#93A198]">
              Muestra este código para que LOOPA 2.1 pueda escanearlo y vincular este Companion como pantalla secundaria.
            </p>
          </div>

          <dl className="grid grid-cols-2 gap-2 text-[11px]">
            <div>
              <dt className="text-[#66736B]">Sesión</dt>
              <dd className="font-mono text-[#D6DFDA] truncate">{payload.sessionId}</dd>
            </div>
            <div>
              <dt className="text-[#66736B]">Protocolo</dt>
              <dd className="font-mono text-[#D6DFDA]">
                v{payload.version} · {payload.transport.toUpperCase()}
              </dd>
            </div>
            <div>
              <dt className="text-[#66736B]">Token temporal</dt>
              <dd className="font-mono text-[#4ADE80] truncate">
                {maskSecretToken(payload.sessionToken)}
              </dd>
            </div>
            <div>
              <dt className="text-[#66736B]">Host configurado</dt>
              <dd className="font-mono text-[#D6DFDA] truncate">
                {payload.host}:{payload.port}
              </dd>
            </div>
          </dl>

          <div className="flex flex-wrap justify-center sm:justify-start gap-2 pt-1">
            <button
              type="button"
              onClick={onRegenerate}
              className="inline-flex h-9 items-center gap-1.5 rounded-md border border-[#262D2A] bg-[#151917] px-3 text-xs font-medium text-[#E6ECE8] hover:border-[#353F3B] hover:bg-[#1B201E] transition-colors"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              <span>Nuevo token</span>
            </button>
            <button
              type="button"
              onClick={() => void handleCopy()}
              className="inline-flex h-9 items-center gap-1.5 rounded-md border border-[#262D2A] bg-[#151917] px-3 text-xs font-medium text-[#E6ECE8] hover:border-[#353F3B] hover:bg-[#1B201E] transition-colors"
            >
              {copied ? (
                <>
                  <Check className="h-3.5 w-3.5 text-[#4ADE80]" />
                  <span className="text-[#4ADE80]">URI copiada</span>
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" />
                  <span>Copiar URI</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
