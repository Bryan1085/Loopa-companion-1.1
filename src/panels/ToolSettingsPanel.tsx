import React, {useState} from 'react';
import {RotateCcw, Trash2} from 'lucide-react';
import {
  NumericScrubber,
  SelectControl,
  SliderControl,
  SwitchControl,
} from '../components';
import {DEMO_BRUSHES} from '../demo/demoBrushes';
import {getToolDefinition} from '../demo/demoTools';
import {useCompanion} from '../state';
import {ToolIcon} from '../toolbar/ToolIcon';
import type {BrushFalloff} from '../types';

const FALLOFF_PATHS: Record<BrushFalloff, string> = {
  smooth: 'M 6 44 C 28 44, 34 8, 60 8 C 86 8, 92 44, 114 44',
  sphere: 'M 6 44 C 6 20, 30 8, 60 8 C 90 8, 114 20, 114 44',
  sharp: 'M 6 44 Q 44 42, 60 8 Q 76 42, 114 44',
  constant: 'M 6 44 L 18 44 L 18 10 L 102 10 L 102 44 L 114 44',
};

export const ToolSettingsPanel: React.FC = () => {
  const {state, dispatch, activeLayout, activeObject} = useCompanion();
  const [confirmDelete, setConfirmDelete] = useState(false);

  const isSculptLayout =
    activeLayout.id === 'sculpting' ||
    (activeLayout.panels.some((p) => p.id === 'brush-controls' && p.visible) &&
      !activeLayout.panels.some((p) => p.id === 'toolbar' && p.visible));

  const [tab, setTab] = useState<'auto' | 'tool' | 'brush'>('auto');
  const effectiveMode =
    tab === 'auto' ? (isSculptLayout ? 'brush' : 'tool') : tab;

  const tool = getToolDefinition(state.demo.activeToolId);
  const currentToolParams = state.demo.toolParams[tool.id] ?? {};
  const brush = state.demo.brush;
  const brushDef =
    DEMO_BRUSHES.find((b) => b.id === brush.activeBrushId) ?? DEMO_BRUSHES[0];

  const handleExecuteDelete = () => {
    if (!activeObject) return;
    const targetMode = String(currentToolParams.target ?? 'object');
    if (targetMode === 'object') {
      if (state.preferences.confirmDestructiveActions && !confirmDelete) {
        setConfirmDelete(true);
        return;
      }
      dispatch({type: 'DELETE_OBJECT', objectId: activeObject.id});
      setConfirmDelete(false);
    } else {
      dispatch({
        type: 'SET_NOTICE',
        notice: {
          id: `del-${Date.now()}`,
          message: `Acción "${targetMode}" registrada en modo DEMO (sin visor 3D)`,
          tone: 'neutral',
          timestamp: Date.now(),
        },
      });
    }
  };

  return (
    <div className="flex flex-col divide-y divide-[#222825]">
      {/* Mode switcher (Herramienta / Pincel) */}
      <div className="flex items-center justify-between gap-2 px-3 py-2">
        <div className="flex items-center gap-1 rounded-md border border-[#262D2A] bg-[#101312] p-0.5">
          <button
            type="button"
            onClick={() => setTab('tool')}
            className={`h-7 rounded px-2.5 text-[11px] font-medium transition-colors whitespace-nowrap ${
              effectiveMode === 'tool'
                ? 'bg-[#22C55E]/18 text-[#4ADE80]'
                : 'text-[#93A198] hover:text-[#E6ECE8]'
            }`}
          >
            Herramienta
          </button>
          <button
            type="button"
            onClick={() => setTab('brush')}
            className={`h-7 rounded px-2.5 text-[11px] font-medium transition-colors whitespace-nowrap ${
              effectiveMode === 'brush'
                ? 'bg-[#22C55E]/18 text-[#4ADE80]'
                : 'text-[#93A198] hover:text-[#E6ECE8]'
            }`}
          >
            Pincel
          </button>
        </div>

        <span className="text-[11px] text-[#66736B] whitespace-nowrap">
          Control DEMO
        </span>
      </div>

      {effectiveMode === 'tool' ? (
        <>
          {/* Active tool identity */}
          <div className="flex items-start justify-between gap-2.5 p-3">
            <div className="flex items-start gap-2.5 min-w-0">
              <div
                className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-md border ${
                  tool.destructive
                    ? 'border-[#DC2626]/40 bg-[#DC2626]/12 text-[#F87171]'
                    : 'border-[#22C55E]/40 bg-[#22C55E]/14 text-[#4ADE80]'
                }`}
              >
                <ToolIcon name={tool.iconName} className="h-4 w-4" />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-semibold text-[#E6ECE8] truncate">
                    {tool.label}
                  </span>
                  <span className="font-mono text-[10px] text-[#66736B]">
                    Atajo {tool.shortcut}
                  </span>
                </div>
                <p className="mt-0.5 text-[11px] leading-snug text-[#93A198]">
                  {tool.description}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                setConfirmDelete(false);
                dispatch({type: 'RESET_TOOL_PARAMS', toolId: tool.id});
              }}
              title="Restablecer parámetros de la herramienta"
              aria-label="Restablecer parámetros"
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-[#262D2A] bg-[#101312] text-[#66736B] hover:text-[#E6ECE8] transition-colors"
            >
              <RotateCcw className="h-3.5 w-3.5" />
            </button>
          </div>

          {/* Dynamic tool parameters */}
          <div className="space-y-3.5 p-3">
            {tool.params.map((schema) => {
              const rawVal = currentToolParams[schema.key] ?? schema.defaultValue;
              if (schema.kind === 'select' && schema.options) {
                return (
                  <SelectControl
                    key={schema.key}
                    label={schema.label}
                    value={String(rawVal)}
                    options={schema.options}
                    onChange={(value) => {
                      setConfirmDelete(false);
                      dispatch({
                        type: 'SET_TOOL_PARAM',
                        toolId: tool.id,
                        key: schema.key,
                        value,
                      });
                    }}
                  />
                );
              }
              if (schema.kind === 'slider') {
                return (
                  <SliderControl
                    key={schema.key}
                    label={schema.label}
                    value={Number(rawVal)}
                    min={schema.min ?? 0}
                    max={schema.max ?? 100}
                    step={schema.step ?? 1}
                    unit={schema.unit}
                    precision={schema.precision ?? 2}
                    onChange={(value) =>
                      dispatch({
                        type: 'SET_TOOL_PARAM',
                        toolId: tool.id,
                        key: schema.key,
                        value,
                      })
                    }
                  />
                );
              }
              if (schema.kind === 'number') {
                return (
                  <div key={schema.key} className="space-y-1.5">
                    <div className="text-xs text-[#93A198]">{schema.label}</div>
                    <NumericScrubber
                      value={Number(rawVal)}
                      min={schema.min}
                      max={schema.max}
                      step={schema.step ?? 0.05}
                      unit={schema.unit}
                      precision={schema.precision ?? 2}
                      ariaLabel={schema.label}
                      onChange={(value) =>
                        dispatch({
                          type: 'SET_TOOL_PARAM',
                          toolId: tool.id,
                          key: schema.key,
                          value,
                        })
                      }
                    />
                  </div>
                );
              }
              return (
                <SwitchControl
                  key={schema.key}
                  label={schema.label}
                  checked={Boolean(rawVal)}
                  onChange={(value) =>
                    dispatch({
                      type: 'SET_TOOL_PARAM',
                      toolId: tool.id,
                      key: schema.key,
                      value,
                    })
                  }
                />
              );
            })}

            {/* Action trigger for Delete or Mesh action */}
            {tool.id === 'delete' ? (
              <div className="pt-2 space-y-2 border-t border-[#222825]">
                {confirmDelete && activeObject ? (
                  <div className="space-y-2 rounded-md border border-[#DC2626]/40 bg-[#DC2626]/10 p-2.5">
                    <p className="text-xs text-[#FCA5A5]">
                      ¿Eliminar <strong>{activeObject.name}</strong> de la escena DEMO? Podrás restaurarlo desde Outliner.
                    </p>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={handleExecuteDelete}
                        className="h-9 flex-1 rounded-md bg-[#DC2626] text-xs font-semibold text-white hover:bg-[#EF4444] transition-colors"
                      >
                        Confirmar
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDelete(false)}
                        className="h-9 flex-1 rounded-md border border-[#262D2A] bg-[#151917] text-xs font-medium text-[#E6ECE8] hover:bg-[#1B201E]"
                      >
                        Cancelar
                      </button>
                    </div>
                  </div>
                ) : (
                  <button
                    type="button"
                    disabled={!activeObject}
                    onClick={handleExecuteDelete}
                    className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-md border border-[#DC2626]/45 bg-[#DC2626]/14 px-3 text-xs font-medium text-[#F87171] hover:bg-[#DC2626]/22 disabled:opacity-40 transition-colors"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    <span>
                      {activeObject
                        ? `Eliminar ${activeObject.name} (DEMO)`
                        : 'Sin objeto activo'}
                    </span>
                  </button>
                )}
              </div>
            ) : (
              <div className="pt-2 border-t border-[#222825]">
                <p className="text-[11px] leading-relaxed text-[#66736B]">
                  Los ajustes se editan localmente en modo <span className="text-[#93A198]">DEMO</span> y generan mensajes preparados para Companion Bridge.
                </p>
              </div>
            )}
          </div>
        </>
      ) : (
        /* Sculpt brush advanced tool settings */
        <>
          <div className="p-3 space-y-2.5">
            <div className="flex items-center justify-between">
              <div>
                <div className="text-xs font-semibold text-[#E6ECE8]">
                  {brushDef.label}
                </div>
                <div className="text-[11px] text-[#66736B]">
                  Curva de atenuación (Falloff)
                </div>
              </div>
              <span className="font-mono text-[11px] text-[#4ADE80] tabular-nums">
                {brush.radius}px · {Math.round(brush.strength * 100)}%
              </span>
            </div>

            <div className="rounded-md border border-[#222825] bg-[#101312] p-2">
              <svg
                viewBox="0 0 120 50"
                className="h-14 w-full"
                aria-label={`Curva falloff ${brush.falloff}`}
              >
                <line x1="6" y1="44" x2="114" y2="44" stroke="#262D2A" strokeWidth="1" />
                <line x1="60" y1="6" x2="60" y2="44" stroke="#222825" strokeDasharray="2 2" strokeWidth="1" />
                <path
                  d={FALLOFF_PATHS[brush.falloff]}
                  fill="none"
                  stroke="#22C55E"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </div>

            <SelectControl<BrushFalloff>
              value={brush.falloff}
              variant="segmented"
              options={[
                {value: 'smooth', label: 'Suave'},
                {value: 'sphere', label: 'Esfera'},
                {value: 'sharp', label: 'Agudo'},
                {value: 'constant', label: 'Plano'},
              ]}
              onChange={(falloff) => dispatch({type: 'UPDATE_BRUSH', patch: {falloff}})}
            />
          </div>

          <div className="space-y-3.5 p-3">
            <SliderControl
              label="Auto-suavizado"
              value={brush.autoSmooth}
              min={0}
              max={1}
              step={0.02}
              precision={2}
              onChange={(autoSmooth) =>
                dispatch({type: 'UPDATE_BRUSH', patch: {autoSmooth}})
              }
            />

            <SliderControl
              label="Dureza del trazo"
              value={brush.hardness}
              min={0}
              max={1}
              step={0.02}
              precision={2}
              onChange={(hardness) =>
                dispatch({type: 'UPDATE_BRUSH', patch: {hardness}})
              }
            />

            <SwitchControl
              label="Solo caras frontales"
              description="Evita afectar geometría opuesta en paredes delgadas"
              checked={brush.frontFacesOnly}
              onChange={(frontFacesOnly) =>
                dispatch({type: 'UPDATE_BRUSH', patch: {frontFacesOnly}})
              }
            />

            <SwitchControl
              label="Topología dinámica (Dyntopo)"
              description="Subdivide la malla bajo el trazo en modo DEMO"
              checked={brush.dyntopo}
              onChange={(dyntopo) =>
                dispatch({type: 'UPDATE_BRUSH', patch: {dyntopo}})
              }
            />

            {brush.dyntopo ? (
              <SliderControl
                label="Tamaño de detalle"
                value={brush.dyntopoDetailPx}
                min={3}
                max={32}
                step={1}
                unit="px"
                precision={0}
                onChange={(dyntopoDetailPx) =>
                  dispatch({type: 'UPDATE_BRUSH', patch: {dyntopoDetailPx}})
                }
              />
            ) : null}
          </div>
        </>
      )}
    </div>
  );
};
