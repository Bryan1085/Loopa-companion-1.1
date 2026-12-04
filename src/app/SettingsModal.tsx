import React from 'react';
import {RotateCcw, X} from 'lucide-react';
import {PWAInstallButton, SelectControl, SwitchControl} from '../components';
import {COMPANION_PROTOCOL_VERSION} from '../protocol';
import {useCompanion} from '../state';
import type {TouchDensity} from '../types';

interface SettingsModalProps {
  open: boolean;
  onClose: () => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({open, onClose}) => {
  const {state, dispatch} = useCompanion();
  const prefs = state.preferences;

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/75 sm:p-4 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Configuración de LOOPA Companion"
        onClick={(e) => e.stopPropagation()}
        className="flex max-h-[88vh] w-full sm:max-w-md flex-col rounded-t-2xl sm:rounded-xl border border-[#262D2A] bg-[#151917] text-[#E6ECE8] shadow-2xl"
      >
        <div className="sm:hidden flex justify-center pt-2.5">
          <div className="h-1 w-10 rounded-full bg-[#353F3B]" />
        </div>

        <div className="flex items-center justify-between gap-3 border-b border-[#222825] px-4 py-3">
          <div>
            <h2 className="font-display text-sm font-semibold">Configuración</h2>
            <p className="text-[11px] text-[#66736B]">
              Preferencias locales de LOOPA Companion 1.0
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar configuración"
            className="flex h-9 w-9 items-center justify-center rounded-md text-[#93A198] hover:bg-[#212825] hover:text-[#E6ECE8]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="loopa-scroll flex-1 overflow-y-auto divide-y divide-[#222825]">
          {/* PWA Installation */}
          <div className="space-y-2.5 p-4">
            <div className="text-xs font-medium text-[#D6DFDA]">
              Aplicación instalable (PWA)
            </div>
            <p className="text-[11px] leading-relaxed text-[#66736B]">
              Instala LOOPA Companion en tu celular o tablet para usarla a pantalla completa como pantalla secundaria, incluso sin conexión.
            </p>
            <PWAInstallButton variant="settings" />
          </div>

          {/* Interface controls */}
          <div className="space-y-3 p-4">
            <div className="text-xs font-medium text-[#D6DFDA]">
              Interfaz y ergonomía táctil
            </div>

            <SelectControl<TouchDensity>
              label="Densidad de controles"
              variant="segmented"
              value={prefs.density}
              options={[
                {value: 'comfortable', label: 'Cómoda (táctil)'},
                {value: 'compact', label: 'Compacta'},
              ]}
              onChange={(density) =>
                dispatch({type: 'UPDATE_PREFERENCES', patch: {density}})
              }
            />

            <SwitchControl
              label="Mostrar nombres en Toolbar"
              description="Expande la barra vertical en pantallas amplias"
              checked={prefs.toolbarExpanded}
              onChange={(toolbarExpanded) =>
                dispatch({type: 'UPDATE_PREFERENCES', patch: {toolbarExpanded}})
              }
            />

            <SwitchControl
              label="Deslizadores en Transform"
              description="Alterna entre campos numéricos y deslizadores finos"
              checked={prefs.showTransformSliders}
              onChange={(showTransformSliders) =>
                dispatch({
                  type: 'UPDATE_PREFERENCES',
                  patch: {showTransformSliders},
                })
              }
            />

            <SwitchControl
              label="Confirmar eliminaciones"
              description="Pide confirmación antes de borrar un objeto en DEMO"
              checked={prefs.confirmDestructiveActions}
              onChange={(confirmDestructiveActions) =>
                dispatch({
                  type: 'UPDATE_PREFERENCES',
                  patch: {confirmDestructiveActions},
                })
              }
            />
          </div>

          {/* Demo & Reset */}
          <div className="space-y-2.5 p-4">
            <div className="text-xs font-medium text-[#D6DFDA]">
              Datos de demostración y restablecimiento
            </div>
            <p className="text-[11px] leading-relaxed text-[#66736B]">
              Esta versión funciona de forma independiente en modo <span className="text-[#E6ECE8]">DEMO</span> y no modifica el código fuente ni los archivos de LOOPA 2.1.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
              <button
                type="button"
                onClick={() => dispatch({type: 'RESET_DEMO_SCENE'})}
                className="inline-flex h-10 items-center justify-center gap-1.5 rounded-md border border-[#262D2A] bg-[#101312] px-3 text-xs font-medium text-[#E6ECE8] hover:border-[#353F3B] hover:bg-[#1B201E] transition-colors"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>Reiniciar DEMO</span>
              </button>
              <button
                type="button"
                onClick={() => dispatch({type: 'RESET_LAYOUTS'})}
                className="inline-flex h-10 items-center justify-center gap-1.5 rounded-md border border-[#262D2A] bg-[#101312] px-3 text-xs font-medium text-[#E6ECE8] hover:border-[#353F3B] hover:bg-[#1B201E] transition-colors"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>Reiniciar paneles</span>
              </button>
            </div>
          </div>

          {/* Quiet version metadata */}
          <div className="flex items-center justify-between px-4 py-3 text-[11px] text-[#66736B]">
            <span>LOOPA Companion 1.0</span>
            <span className="font-mono">Bridge Protocol v{COMPANION_PROTOCOL_VERSION}</span>
          </div>
        </div>
      </div>
    </div>
  );
};
