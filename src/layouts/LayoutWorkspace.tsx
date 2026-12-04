import React, {useRef, useState} from 'react';
import {
  Columns2,
  LayoutGrid,
  Plus,
  Rows3,
  SlidersHorizontal,
} from 'lucide-react';
import {PanelFrame} from '../components';
import {getToolDefinition} from '../demo/demoTools';
import {usePanelResize, useViewportOrientation} from '../hooks';
import {renderPanelContent} from '../panels';
import {useCompanion} from '../state';
import {ToolbarPanel} from '../toolbar';
import type {PanelId, PanelInstanceConfig} from '../types';
import {ALL_PANEL_IDS, PANEL_METADATA} from './presets';

interface LayoutWorkspaceProps {
  onOpenLayoutManager: () => void;
}

export const LayoutWorkspace: React.FC<LayoutWorkspaceProps> = ({
  onOpenLayoutManager,
}) => {
  const {state, dispatch, activeLayout, activeObject, activeObjectModifiers} =
    useCompanion();
  const viewport = useViewportOrientation();
  const rowContainerRef = useRef<HTMLDivElement | null>(null);
  const [mobileStackMode, setMobileStackMode] = useState(false);

  const sortedPanels = activeLayout.panels
    .slice()
    .sort((a, b) => a.order - b.order);

  const toolbarConfig = sortedPanels.find((p) => p.id === 'toolbar');
  const showToolbar = Boolean(toolbarConfig?.visible);

  const contentPanels = sortedPanels.filter(
    (p) => p.visible && p.id !== 'toolbar'
  );

  const isPortraitPhone =
    viewport.isMobile && viewport.orientation === 'portrait';
  const useResizableColumns =
    !isPortraitPhone &&
    contentPanels.length >= 1 &&
    contentPanels.length <= (viewport.isDesktop ? 4 : 3);

  const {startResize} = usePanelResize({
    containerRef: rowContainerRef,
    panels: contentPanels,
    onResize: (updates) => dispatch({type: 'SET_PANEL_WEIGHTS', updates}),
  });

  const activeTool = getToolDefinition(state.demo.activeToolId);
  const toolSettingsOpen = contentPanels.some((p) => p.id === 'tool-settings');

  const getPanelSubtitle = (panelId: PanelId): string | undefined => {
    switch (panelId) {
      case 'outliner':
        return `${state.demo.objects.length} obj.`;
      case 'modifiers':
        return activeObject
          ? `${activeObjectModifiers.length}`
          : undefined;
      case 'transform':
      case 'properties':
        return activeObject?.name;
      case 'tool-settings':
        return activeTool.label;
      case 'brush-controls':
        return `${state.demo.brush.radius}px`;
      default:
        return undefined;
    }
  };

  // Ensure a valid focused panel in single-panel mobile portrait mode
  const focusedMobilePanel: PanelInstanceConfig | null =
    contentPanels.find(
      (p) => p.id === state.preferences.activeMobilePanelId
    ) ??
    contentPanels[0] ??
    null;

  const handleEqualizePair = (a: PanelInstanceConfig, b: PanelInstanceConfig) => {
    const avg = Number(((a.weight + b.weight) / 2).toFixed(3));
    dispatch({
      type: 'SET_PANEL_WEIGHTS',
      updates: [
        {id: a.id, weight: avg},
        {id: b.id, weight: avg},
      ],
    });
  };

  const renderPanelFrame = (
    panel: PanelInstanceConfig,
    idx: number,
    mobileSingle = false
  ) => {
    const meta = PANEL_METADATA[panel.id];
    return (
      <PanelFrame
        key={panel.id}
        id={panel.id}
        title={meta.title}
        subtitle={getPanelSubtitle(panel.id)}
        collapsed={mobileSingle ? false : panel.collapsed}
        canMovePrev={idx > 0}
        canMoveNext={idx < contentPanels.length - 1}
        onToggleCollapse={() =>
          dispatch({type: 'TOGGLE_PANEL_COLLAPSED', panelId: panel.id})
        }
        onClose={() =>
          dispatch({type: 'TOGGLE_PANEL_VISIBLE', panelId: panel.id})
        }
        onMovePrev={() =>
          dispatch({
            type: 'MOVE_PANEL_ORDER',
            panelId: panel.id,
            direction: 'prev',
          })
        }
        onMoveNext={() =>
          dispatch({
            type: 'MOVE_PANEL_ORDER',
            panelId: panel.id,
            direction: 'next',
          })
        }
        onDropReorder={(sourceId, targetId) =>
          dispatch({type: 'REORDER_PANEL_DROP', sourceId, targetId})
        }
        mobileSingleView={mobileSingle}
        className="h-full"
      >
        {renderPanelContent(panel.id)}
      </PanelFrame>
    );
  };

  return (
    <main className="flex min-h-0 flex-1 flex-col bg-[#0B0D0C] overflow-hidden">
      {/* Inline quick panel bar (zero nested modals needed to open any panel) */}
      <div className="flex h-10 shrink-0 items-center justify-between gap-3 border-b border-[#1D2220] bg-[#0E1110] px-2.5 sm:px-3 overflow-hidden">
        <div className="loopa-scroll flex min-w-0 flex-1 items-center gap-1 overflow-x-auto py-1">
          {ALL_PANEL_IDS.map((panelId) => {
            const cfg = sortedPanels.find((p) => p.id === panelId);
            const visible = Boolean(cfg?.visible);
            const meta = PANEL_METADATA[panelId];
            return (
              <button
                key={panelId}
                type="button"
                aria-pressed={visible}
                onClick={() =>
                  dispatch({type: 'TOGGLE_PANEL_VISIBLE', panelId})
                }
                className={`h-7 shrink-0 rounded px-2.5 text-[11px] font-medium whitespace-nowrap transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#22C55E] ${
                  visible
                    ? 'bg-[#1D2421] text-[#E6ECE8] border border-[#2F3A35]'
                    : 'text-[#66736B] border border-transparent hover:bg-[#161B19] hover:text-[#A7B5AC]'
                }`}
              >
                {meta.shortTitle}
              </button>
            );
          })}
        </div>

        {/* Quiet inline context metadata (desktop/tablet) + mobile stack toggle */}
        <div className="hidden md:flex shrink-0 items-center gap-2 text-[11px] text-[#66736B] whitespace-nowrap">
          <span>
            Herramienta:{' '}
            <span className="text-[#C6D1CA] font-medium">{activeTool.label}</span>
          </span>
          {!toolSettingsOpen && showToolbar ? (
            <button
              type="button"
              onClick={() =>
                dispatch({
                  type: 'TOGGLE_PANEL_VISIBLE',
                  panelId: 'tool-settings',
                  forceVisible: true,
                })
              }
              className="inline-flex items-center gap-1 text-[#4ADE80] hover:underline"
            >
              <SlidersHorizontal className="h-3 w-3" />
              Ver ajustes
            </button>
          ) : null}
          <span aria-hidden="true">·</span>
          <span>
            Activo:{' '}
            <span className="text-[#C6D1CA] font-medium">
              {activeObject?.name ?? 'Ninguno'}
            </span>
          </span>
          <span aria-hidden="true">·</span>
          <span className="font-mono text-[#4ADE80]">DEMO</span>
        </div>

        {isPortraitPhone && contentPanels.length > 1 ? (
          <button
            type="button"
            onClick={() => setMobileStackMode((v) => !v)}
            title={mobileStackMode ? 'Cambiar a vista por pestaña' : 'Apilar paneles'}
            aria-label={mobileStackMode ? 'Vista por pestaña' : 'Apilar paneles'}
            className="flex h-7 w-7 shrink-0 items-center justify-center rounded border border-[#262D2A] bg-[#151917] text-[#93A198] hover:text-[#E6ECE8]"
          >
            {mobileStackMode ? (
              <Columns2 className="h-3.5 w-3.5" />
            ) : (
              <Rows3 className="h-3.5 w-3.5" />
            )}
          </button>
        ) : null}
      </div>

      {/* Main workspace deck */}
      <div className="flex min-h-0 flex-1 gap-2 p-2 sm:p-2.5 overflow-hidden">
        {/* Docked vertical Toolbar rail */}
        {showToolbar ? (
          <ToolbarPanel
            compactRail={isPortraitPhone}
            onClose={() =>
              dispatch({type: 'TOGGLE_PANEL_VISIBLE', panelId: 'toolbar'})
            }
            onSelectToolOpenSettings={(toolId) => {
              if (toolId === 'delete') {
                dispatch({
                  type: 'TOGGLE_PANEL_VISIBLE',
                  panelId: 'tool-settings',
                  forceVisible: true,
                });
                dispatch({
                  type: 'UPDATE_PREFERENCES',
                  patch: {activeMobilePanelId: 'tool-settings'},
                });
              }
            }}
          />
        ) : null}

        {/* Content panels region */}
        {contentPanels.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center rounded-lg border border-dashed border-[#262D2A] bg-[#111413] p-6 text-center space-y-3">
            <LayoutGrid className="h-6 w-6 text-[#4F5B54]" />
            <div className="space-y-1">
              <p className="font-display text-sm font-semibold text-[#E6ECE8]">
                No hay paneles abiertos
              </p>
              <p className="max-w-xs text-xs text-[#66736B]">
                Activa cualquier panel desde la barra superior o carga una distribución guardada.
              </p>
            </div>
            <button
              type="button"
              onClick={onOpenLayoutManager}
              className="inline-flex h-10 items-center gap-1.5 rounded-md border border-[#22C55E]/45 bg-[#22C55E]/15 px-4 text-xs font-medium text-[#4ADE80] hover:bg-[#22C55E]/25 transition-colors"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Abrir gestor de paneles</span>
            </button>
          </div>
        ) : isPortraitPhone ? (
          /* MOBILE PORTRAIT: Thumb-friendly single-panel switcher OR stacked view */
          <div className="flex min-w-0 flex-1 flex-col gap-2 overflow-hidden">
            {mobileStackMode ? (
              <div className="loopa-scroll flex flex-1 flex-col gap-2 overflow-y-auto pr-0.5">
                {contentPanels.map((panel, idx) => (
                  <div
                    key={panel.id}
                    className={panel.collapsed ? 'shrink-0' : 'min-h-[300px] shrink-0 flex flex-col'}
                  >
                    {renderPanelFrame(panel, idx, false)}
                  </div>
                ))}
              </div>
            ) : (
              <>
                <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
                  {focusedMobilePanel
                    ? renderPanelFrame(
                        focusedMobilePanel,
                        contentPanels.findIndex(
                          (p) => p.id === focusedMobilePanel.id
                        ),
                        true
                      )
                    : null}
                </div>

                {/* Natural thumb-zone panel switcher right above BottomBar */}
                {contentPanels.length > 1 ? (
                  <div className="flex shrink-0 items-center gap-1 rounded-lg border border-[#262D2A] bg-[#121614] p-1 overflow-x-auto loopa-scroll">
                    {contentPanels.map((panel) => {
                      const active = focusedMobilePanel?.id === panel.id;
                      const meta = PANEL_METADATA[panel.id];
                      return (
                        <button
                          key={panel.id}
                          type="button"
                          onClick={() =>
                            dispatch({
                              type: 'UPDATE_PREFERENCES',
                              patch: {activeMobilePanelId: panel.id},
                            })
                          }
                          className={`h-9 flex-1 min-w-[74px] rounded-md px-2 text-xs font-medium whitespace-nowrap truncate transition-colors ${
                            active
                              ? 'border border-[#22C55E]/45 bg-[#22C55E]/16 text-[#4ADE80]'
                              : 'border border-transparent text-[#93A198] hover:text-[#E6ECE8]'
                          }`}
                        >
                          {meta.shortTitle}
                        </button>
                      );
                    })}
                  </div>
                ) : null}
              </>
            )}
          </div>
        ) : useResizableColumns ? (
          /* DESKTOP / TABLET / LANDSCAPE: Side-by-side resizable columns */
          <div
            ref={rowContainerRef}
            className="flex min-h-0 min-w-0 flex-1 items-stretch overflow-hidden"
          >
            {contentPanels.map((panel, idx) => {
              const nextPanel = contentPanels[idx + 1];
              return (
                <React.Fragment key={panel.id}>
                  <div
                    className={`flex min-h-0 min-w-[210px] flex-col ${
                      panel.collapsed ? 'justify-start' : ''
                    }`}
                    style={{flex: `${panel.weight} 1 0%`}}
                  >
                    {renderPanelFrame(panel, idx, false)}
                  </div>

                  {nextPanel ? (
                    <div
                      role="separator"
                      aria-orientation="vertical"
                      aria-label={`Redimensionar entre ${PANEL_METADATA[panel.id].title} y ${PANEL_METADATA[nextPanel.id].title}`}
                      title="Arrastra para redimensionar · Doble clic para igualar"
                      onPointerDown={(e) => {
                        e.preventDefault();
                        startResize(panel, nextPanel, e.clientX);
                      }}
                      onDoubleClick={() => handleEqualizePair(panel, nextPanel)}
                      className="group flex w-2.5 shrink-0 cursor-col-resize items-center justify-center touch-none select-none"
                    >
                      <div className="h-12 w-0.5 rounded-full bg-[#262D2A] group-hover:h-24 group-hover:bg-[#22C55E] transition-all" />
                    </div>
                  ) : null}
                </React.Fragment>
              );
            })}
          </div>
        ) : (
          /* DESKTOP / TABLET with 4–6 panels open: Balanced docked grid */
          <div className="loopa-scroll grid min-h-0 min-w-0 flex-1 grid-cols-1 gap-2.5 overflow-y-auto sm:grid-cols-2 xl:grid-cols-3 auto-rows-[minmax(320px,1fr)]">
            {contentPanels.map((panel, idx) => (
              <div
                key={panel.id}
                className={
                  panel.collapsed ? 'min-h-[42px] self-start flex flex-col' : 'min-h-[320px] flex flex-col'
                }
              >
                {renderPanelFrame(panel, idx, false)}
              </div>
            ))}
          </div>
        )}
      </div>
    </main>
  );
};
