import React, {useState} from 'react';
import {Check, Download, Share, X} from 'lucide-react';
import {usePWAInstall} from '../hooks';

interface PWAInstallButtonProps {
  /** In Settings modal we always render installation status or guidance */
  variant?: 'header' | 'settings';
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({
  variant = 'header',
}) => {
  const {isInstallable, isInstalled, isIOS, install} = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) {
    if (variant === 'settings') {
      return (
        <div className="flex items-center gap-2 text-xs text-[#4ADE80]">
          <Check className="h-4 w-4 shrink-0" />
          <span>Instalada en modo independiente (PWA)</span>
        </div>
      );
    }
    return null;
  }

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={() => void install()}
        className={
          variant === 'header'
            ? 'inline-flex h-8 items-center gap-1.5 rounded-md border border-[#22C55E]/40 bg-[#22C55E]/15 px-2.5 text-xs font-medium text-[#4ADE80] hover:bg-[#22C55E]/25 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#22C55E]'
            : 'inline-flex h-10 w-full items-center justify-center gap-2 rounded-md bg-[#22C55E] px-4 text-xs font-semibold text-[#07110A] hover:bg-[#4ADE80] transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4ADE80]'
        }
      >
        <Download className="h-3.5 w-3.5 shrink-0" />
        <span>Instalar app</span>
      </button>
    );
  }

  if (isIOS || variant === 'settings') {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowGuide(true)}
          className={
            variant === 'header'
              ? 'inline-flex h-8 items-center gap-1.5 rounded-md border border-[#262D2A] bg-[#151917] px-2.5 text-xs font-medium text-[#E6ECE8] hover:border-[#353F3B] hover:bg-[#1B201E] transition-colors whitespace-nowrap shrink-0'
              : 'inline-flex h-10 w-full items-center justify-center gap-2 rounded-md border border-[#22C55E]/40 bg-[#22C55E]/12 px-4 text-xs font-medium text-[#4ADE80] hover:bg-[#22C55E]/20 transition-colors whitespace-nowrap'
          }
        >
          <Download className="h-3.5 w-3.5 shrink-0" />
          <span>{isIOS ? 'Instalar en iOS' : 'Cómo instalar como PWA'}</span>
        </button>

        {showGuide ? (
          <div
            className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/70 p-4 backdrop-blur-xs"
            onClick={() => setShowGuide(false)}
          >
            <div
              className="w-full max-w-sm rounded-xl border border-[#262D2A] bg-[#151917] p-5 text-[#E6ECE8]"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between gap-3">
                <h3 className="font-display text-sm font-semibold">
                  {isIOS ? 'Instalar en iPhone / iPad' : 'Instalar LOOPA Companion'}
                </h3>
                <button
                  type="button"
                  onClick={() => setShowGuide(false)}
                  aria-label="Cerrar guía"
                  className="flex h-8 w-8 items-center justify-center rounded-md text-[#93A198] hover:bg-[#212825] hover:text-[#E6ECE8]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {isIOS ? (
                <ol className="mt-3 space-y-2.5 text-xs leading-relaxed text-[#93A198]">
                  <li className="flex items-start gap-2">
                    <span className="font-mono text-[#4ADE80]">1.</span>
                    <span>
                      Toca el botón <strong className="text-[#E6ECE8] inline-flex items-center gap-1">Compartir <Share className="h-3 w-3 inline" /></strong> en la barra de Safari.
                    </span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="font-mono text-[#4ADE80]">2.</span>
                    <span>
                      Desplázate hacia abajo y selecciona{' '}
                      <strong className="text-[#E6ECE8]">Añadir a pantalla de inicio</strong>.
                    </span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="font-mono text-[#4ADE80]">3.</span>
                    <span>Abre LOOPA Companion a pantalla completa sin barras del navegador.</span>
                  </li>
                </ol>
              ) : (
                <ol className="mt-3 space-y-2.5 text-xs leading-relaxed text-[#93A198]">
                  <li className="flex items-start gap-2">
                    <span className="font-mono text-[#4ADE80]">1.</span>
                    <span>
                      Abre esta aplicación directamente en Chrome, Edge o Android (fuera de una vista incrustada).
                    </span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="font-mono text-[#4ADE80]">2.</span>
                    <span>
                      Pulsa el botón <strong className="text-[#E6ECE8]">Instalar</strong> en la barra de direcciones o en el menú del navegador (<strong className="text-[#E6ECE8]">Instalar aplicación</strong>).
                    </span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="font-mono text-[#4ADE80]">3.</span>
                    <span>El modo demostración y tus distribuciones guardadas funcionan también sin conexión.</span>
                  </li>
                </ol>
              )}

              <button
                type="button"
                onClick={() => setShowGuide(false)}
                className="mt-4 h-10 w-full rounded-md border border-[#262D2A] bg-[#1B201E] text-xs font-medium text-[#E6ECE8] hover:bg-[#212825] transition-colors"
              >
                Entendido
              </button>
            </div>
          </div>
        ) : null}
      </>
    );
  }

  return null;
};
