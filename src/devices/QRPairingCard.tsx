import React, {useMemo, useState} from 'react';
import {Check, Copy, RefreshCw} from 'lucide-react';
import {serializePairingURI, type PairingQRPayload} from '../protocol';

interface QRPairingCardProps {
  payload: PairingQRPayload;
  onRegenerate: () => void;
}

/**
 * Generates a deterministic 21x21 visual matrix preview with standard finder corners
 * encoded from the session token URI. Used strictly as the Phase 1 pairing interface preview
 * until LOOPA Core QR handshake scanner is wired.
 */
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
              Emparejamiento por código QR
            </div>
            <p className="mt-1 text-xs leading-relaxed text-[#93A198]">
              Cuando LOOPA 2.1 integre el módulo <span className="text-[#E6ECE8]">Companion Bridge</span>, escanea este código desde la aplicación de escritorio para vincular el dispositivo en red local.
            </p>
          </div>

          <dl className="grid grid-cols-2 gap-2 text-[11px]">
            <div>
              <dt className="text-[#66736B]">Transporte</dt>
              <dd className="font-mono text-[#D6DFDA] uppercase">{payload.transport}</dd>
            </div>
            <div>
              <dt className="text-[#66736B]">Protocolo</dt>
              <dd className="font-mono text-[#D6DFDA]">v{payload.version}</dd>
            </div>
            <div>
              <dt className="text-[#66736B]">Token temporal</dt>
              <dd className="font-mono text-[#4ADE80] truncate">
                {payload.sessionToken.slice(0, 12)}…
              </dd>
            </div>
            <div>
              <dt className="text-[#66736B]">Host objetivo</dt>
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

      <div className="rounded-md border border-[#222825] bg-[#101312] p-2.5">
        <div className="text-[10px] font-medium text-[#66736B] mb-1">
          URI de emparejamiento (preparación Fase 1)
        </div>
        <div className="break-all font-mono text-[11px] text-[#93A198] select-all">
          {uri}
        </div>
      </div>
    </div>
  );
};
