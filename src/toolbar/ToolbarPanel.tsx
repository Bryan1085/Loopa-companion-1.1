import React from 'react';
import {
  PanelLeftClose,
  PanelLeftOpen,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import {DEMO_TOOLS} from '../demo/demoTools';
import {useCompanion} from '../state';
import type {ToolCategory, ToolId} from '../types';
import {ToolIcon} from './ToolIcon';

interface ToolbarPanelProps {
  compactRail?: boolean;
  onClose?: () => void;
  onSelectToolOpenSettings?: (toolId: ToolId) => void;
}

const CATEGORY_ORDER: Array<{id: ToolCategory; label: string}> = [
  {id: 'navigation', label: 'Sel.'},
  {id: 'transform', label: 'Transf.'},
  {id: 'mesh', label: 'Malla'},
  {id: 'action', label: 'Acción'},
];

export const ToolbarPanel: React.FC<ToolbarPanelProps> = ({
  compactRail = false,
  onClose,
  onSelectToolOpenSettings,
}) => {
  const {state, dispatch, activeLayout} = useCompanion();
  const expanded = !compactRail && state.preferences.toolbarExpanded;
  const activeToolId = state.demo.activeToolId;
  const toolSettingsVisible = activeLayout.panels.some(
    (p) => p.id === 'tool-settings' && p.visible
  );

  const handleSelectTool = (toolId: ToolId) => {
    dispatch({type: 'SET_ACTIVE_TOOL', toolId});
    if (onSelectToolOpenSettings) {
      onSelectToolOpenSettings(toolId);
    }
  };

  return (
    <aside
      aria-label="Toolbar de herramientas"
      className={`flex h-full shrink-0 flex-col rounded-lg border border-[#262D2A] bg-[#151917] select-none transition-colors ${
        expanded ? 'w-[162px]' : compactRail ? 'w-[54px]' : 'w-[60px]'
      }`}
    >
      {/* Top header */}
      <div
        className={`flex h-10 shrink-0 items-center border-b border-[#222825] ${
          expanded ? 'justify-between px-2.5' : 'justify-center px-1'
        }`}
      >
        {expanded ? (
          <span className="font-display text-xs font-semibold text-[#E6ECE8] whitespace-nowrap">
            Toolbar
          </span>
        ) : null}

        <div className="flex items-center gap-0.5">
          {!compactRail ? (
            <button
              type="button"
              onClick={() =>
                dispatch({
                  type: 'UPDATE_PREFERENCES',
                  patch: {toolbarExpanded: !state.preferences.toolbarExpanded},
                })
              }
              title={expanded ? 'Compactar barra' : 'Mostrar nombres'}
              aria-label={expanded ? 'Compactar barra de herramientas' : 'Expandir nombres de herramientas'}
              className="flex h-7 w-7 items-center justify-center rounded text-[#66736B] hover:bg-[#212825] hover:text-[#E6ECE8] transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#22C55E]"
            >
              {expanded ? (
                <PanelLeftClose className="h-3.5 w-3.5" />
              ) : (
                <PanelLeftOpen className="h-3.5 w-3.5" />
              )}
            </button>
          ) : null}
          {expanded && onClose ? (
            <button
              type="button"
              onClick={onClose}
              title="Ocultar Toolbar"
              aria-label="Ocultar Toolbar"
              className="flex h-7 w-7 items-center justify-center rounded text-[#66736B] hover:bg-[#212825] hover:text-[#E6ECE8] transition-colors"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          ) : null}
        </div>
      </div>

      {/* Categorized vertical tool list */}
      <div className="loopa-scroll flex-1 overflow-y-auto overflow-x-hidden py-1.5 px-1.5 space-y-2">
        {CATEGORY_ORDER.map((cat, idx) => {
          const items = DEMO_TOOLS.filter((t) => t.category === cat.id);
          return (
            <div key={cat.id} className="space-y-1">
              {idx > 0 ? (
                <div className="mx-1 border-t border-[#222825] pt-1.5">
                  {expanded ? (
                    <div className="px-1.5 pb-0.5 text-[10px] font-medium text-[#66736B]">
                      {items[0]?.categoryLabel ?? cat.label}
                    </div>
                  ) : null}
                </div>
              ) : expanded ? (
                <div className="px-1.5 pb-0.5 text-[10px] font-medium text-[#66736B]">
                  {items[0]?.categoryLabel ?? cat.label}
                </div>
              ) : null}

              {items.map((tool) => {
                const isActive = activeToolId === tool.id;
                const isDestructive = Boolean(tool.destructive);
                return (
                  <button
                    key={tool.id}
                    type="button"
                    onClick={() => handleSelectTool(tool.id)}
                    aria-pressed={isActive}
                    title={`${tool.label} (${tool.shortcut}) — DEMO`}
                    className={`group flex w-full items-center rounded-md border transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#22C55E] ${
                      expanded
                        ? 'h-10 gap-2.5 px-2.5 justify-start'
                        : 'h-10 sm:h-10 min-h-[42px] justify-center'
                    } ${
                      isActive
                        ? isDestructive
                          ? 'border-[#DC2626]/50 bg-[#DC2626]/15 text-[#F87171]'
                          : 'border-[#22C55E]/50 bg-[#22C55E]/16 text-[#4ADE80]'
                        : isDestructive
                          ? 'border-transparent text-[#93A198] hover:bg-[#DC2626]/10 hover:text-[#F87171]'
                          : 'border-transparent text-[#93A198] hover:bg-[#1E2421] hover:text-[#E6ECE8]'
                    }`}
                  >
                    <ToolIcon name={tool.iconName} className="h-[18px] w-[18px] shrink-0" />
                    {expanded ? (
                      <>
                        <span className="truncate text-xs font-medium">{tool.label}</span>
                        <span className="ml-auto font-mono text-[10px] text-[#66736B]">
                          {tool.shortcut}
                        </span>
                      </>
                    ) : null}
                  </button>
                );
              })}
            </div>
          );
        })}
      </div>

      {/* Footer shortcut to toggle Tool Settings directly */}
      <div className="shrink-0 border-t border-[#222825] p-1.5">
        <button
          type="button"
          onClick={() => {
            dispatch({
              type: 'TOGGLE_PANEL_VISIBLE',
              panelId: 'tool-settings',
              forceVisible: true,
            });
            dispatch({
              type: 'UPDATE_PREFERENCES',
              patch: {activeMobilePanelId: 'tool-settings'},
            });
          }}
          title="Abrir Tool Settings de la herramienta activa"
          aria-label="Abrir Tool Settings"
          className={`flex w-full items-center rounded-md border text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#22C55E] ${
            expanded ? 'h-9 gap-2 px-2.5 justify-start' : 'h-9 justify-center'
          } ${
            toolSettingsVisible
              ? 'border-[#22C55E]/35 bg-[#22C55E]/10 text-[#4ADE80]'
              : 'border-[#262D2A] bg-[#101312] text-[#93A198] hover:text-[#E6ECE8] hover:bg-[#1B201E]'
          }`}
        >
          <SlidersHorizontal className="h-3.5 w-3.5 shrink-0" />
          {expanded ? <span className="truncate">Ajustes</span> : null}
        </button>
      </div>
    </aside>
  );
};
