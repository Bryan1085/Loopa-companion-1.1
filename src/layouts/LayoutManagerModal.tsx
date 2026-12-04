import React, {useState} from 'react';
import {
  ArrowDown,
  ArrowUp,
  BookmarkPlus,
  Check,
  RotateCcw,
  Trash2,
  X,
} from 'lucide-react';
import {SwitchControl} from '../components';
import {useCompanion} from '../state';
import {PANEL_METADATA} from './presets';

interface LayoutManagerModalProps {
  open: boolean;
  onClose: () => void;
}

export const LayoutManagerModal: React.FC<LayoutManagerModalProps> = ({
  open,
  onClose,
}) => {
  const {state, dispatch, activeLayout} = useCompanion();
  const [newName, setNewName] = useState('');

  if (!open) return null;

  const sortedPanels = activeLayout.panels
    .slice()
    .sort((a, b) => a.order - b.order);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
    dispatch({type: 'SAVE_CUSTOM_LAYOUT', name: newName.trim()});
    setNewName('');
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/75 sm:p-4 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Gestionar distribuciones y paneles"
        onClick={(e) => e.stopPropagation()}
        className="flex max-h-[88vh] w-full sm:max-w-lg flex-col rounded-t-2xl sm:rounded-xl border border-[#262D2A] bg-[#151917] text-[#E6ECE8] shadow-2xl"
      >
        <div className="sm:hidden flex justify-center pt-2.5">
          <div className="h-1 w-10 rounded-full bg-[#353F3B]" />
        </div>

        <div className="flex items-center justify-between gap-3 border-b border-[#222825] px-4 py-3">
          <div>
            <h2 className="font-display text-sm font-semibold">
              Distribuciones y paneles
            </h2>
            <p className="text-[11px] text-[#66736B]">
              Activa, reordena y guarda tus espacios de control en este dispositivo
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar distribuciones"
            className="flex h-9 w-9 items-center justify-center rounded-md text-[#93A198] hover:bg-[#212825] hover:text-[#E6ECE8]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="loopa-scroll flex-1 overflow-y-auto p-4 space-y-5">
          {/* Layout presets list */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-[#D6DFDA]">
                Distribuciones disponibles
              </span>
              <button
                type="button"
                onClick={() => dispatch({type: 'RESET_LAYOUTS'})}
                className="inline-flex items-center gap-1 text-[11px] text-[#66736B] hover:text-[#E6ECE8]"
              >
                <RotateCcw className="h-3 w-3" />
                Restablecer
              </button>
            </div>

            <div className="divide-y divide-[#222825] rounded-lg border border-[#262D2A] bg-[#101312]">
              {state.layouts.map((layout) => {
                const isActive = layout.id === activeLayout.id;
                const visCount = layout.panels.filter((p) => p.visible).length;
                return (
                  <div
                    key={layout.id}
                    className={`flex items-center justify-between gap-2 px-3 py-2.5 transition-colors ${
                      isActive ? 'bg-[#22C55E]/10' : 'hover:bg-[#171B19]'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() =>
                        dispatch({type: 'SET_ACTIVE_LAYOUT', layoutId: layout.id})
                      }
                      className="flex min-w-0 flex-1 items-center gap-2.5 text-left"
                    >
                      <span
                        className={`flex h-5 w-5 shrink-0 items-center justify-center rounded border ${
                          isActive
                            ? 'border-[#22C55E] bg-[#22C55E] text-[#07110A]'
                            : 'border-[#353F3B]'
                        }`}
                      >
                        {isActive ? <Check className="h-3.5 w-3.5" /> : null}
                      </span>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-semibold text-[#E6ECE8] truncate">
                            {layout.name}
                          </span>
                          <span className="font-mono text-[10px] text-[#66736B] tabular-nums">
                            {visCount} paneles
                          </span>
                        </div>
                        <div className="text-[11px] text-[#66736B] truncate">
                          {layout.description}
                        </div>
                      </div>
                    </button>

                    {!layout.builtIn ? (
                      <button
                        type="button"
                        onClick={() =>
                          dispatch({type: 'DELETE_SAVED_LAYOUT', layoutId: layout.id})
                        }
                        aria-label={`Eliminar distribución ${layout.name}`}
                        className="flex h-8 w-8 shrink-0 items-center justify-center rounded text-[#66736B] hover:bg-[#DC2626]/15 hover:text-[#F87171]"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    ) : null}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Save current layout */}
          <form onSubmit={handleSave} className="space-y-2">
            <label
              htmlFor="save-layout-name"
              className="block text-xs font-medium text-[#D6DFDA]"
            >
              Guardar configuración actual como nueva distribución
            </label>
            <div className="flex gap-2">
              <input
                id="save-layout-name"
                type="text"
                maxLength={28}
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder="Ej. Retopología Tablet"
                className="h-10 min-w-0 flex-1 rounded-md border border-[#262D2A] bg-[#101312] px-3 text-xs text-[#E6ECE8] placeholder:text-[#5B6760] focus:border-[#22C55E] focus:outline-none"
              />
              <button
                type="submit"
                disabled={!newName.trim()}
                className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-md bg-[#22C55E] px-3.5 text-xs font-semibold text-[#07110A] hover:bg-[#4ADE80] disabled:opacity-40 transition-colors whitespace-nowrap"
              >
                <BookmarkPlus className="h-3.5 w-3.5" />
                <span>Guardar</span>
              </button>
            </div>
          </form>

          {/* Panel visibility & ordering for active layout */}
          <div className="space-y-2">
            <div className="text-xs font-medium text-[#D6DFDA]">
              Paneles en &ldquo;{activeLayout.name}&rdquo;
            </div>
            <div className="divide-y divide-[#222825] rounded-lg border border-[#262D2A] bg-[#101312] px-3">
              {sortedPanels.map((panel) => {
                const meta = PANEL_METADATA[panel.id];
                const nonRailVisible = sortedPanels.filter(
                  (p) => p.visible && p.id !== 'toolbar'
                );
                const nonRailIdx = nonRailVisible.findIndex((p) => p.id === panel.id);
                const canMoveUp = panel.visible && panel.id !== 'toolbar' && nonRailIdx > 0;
                const canMoveDown =
                  panel.visible &&
                  panel.id !== 'toolbar' &&
                  nonRailIdx >= 0 &&
                  nonRailIdx < nonRailVisible.length - 1;

                return (
                  <div
                    key={panel.id}
                    className="flex items-center justify-between gap-2 py-1"
                  >
                    <div className="min-w-0 flex-1">
                      <SwitchControl
                        label={meta.title}
                        description={meta.description}
                        checked={panel.visible}
                        onChange={() =>
                          dispatch({type: 'TOGGLE_PANEL_VISIBLE', panelId: panel.id})
                        }
                        compact
                      />
                    </div>
                    {panel.id !== 'toolbar' ? (
                      <div className="flex items-center gap-0.5 shrink-0">
                        <button
                          type="button"
                          disabled={!canMoveUp}
                          onClick={() =>
                            dispatch({
                              type: 'MOVE_PANEL_ORDER',
                              panelId: panel.id,
                              direction: 'prev',
                            })
                          }
                          aria-label={`Subir ${meta.title}`}
                          className="flex h-8 w-7 items-center justify-center rounded text-[#66736B] hover:bg-[#212825] hover:text-[#E6ECE8] disabled:opacity-20"
                        >
                          <ArrowUp className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={!canMoveDown}
                          onClick={() =>
                            dispatch({
                              type: 'MOVE_PANEL_ORDER',
                              panelId: panel.id,
                              direction: 'next',
                            })
                          }
                          aria-label={`Bajar ${meta.title}`}
                          className="flex h-8 w-7 items-center justify-center rounded text-[#66736B] hover:bg-[#212825] hover:text-[#E6ECE8] disabled:opacity-20"
                        >
                          <ArrowDown className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    ) : null}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
