import React, {useState} from 'react';
import {
  ArrowDown,
  ArrowUp,
  Camera,
  ChevronDown,
  ChevronRight,
  Combine,
  Copy,
  Diamond,
  FlipHorizontal2,
  Grid2x2,
  Layers,
  Monitor,
  Plus,
  SquareStack,
  Trash2,
} from 'lucide-react';
import {
  NumericScrubber,
  SelectControl,
  SliderControl,
  SwitchControl,
} from '../components';
import {useCompanion} from '../state';
import {
  MODIFIER_CATALOG,
  type ModifierType,
  type SceneModifier,
} from '../types';

const ModifierIcon: React.FC<{type: ModifierType; active: boolean}> = ({
  type,
  active,
}) => {
  const cls = `h-4 w-4 shrink-0 ${active ? 'text-[#4ADE80]' : 'text-[#66736B]'}`;
  switch (type) {
    case 'mirror':
      return <FlipHorizontal2 className={cls} />;
    case 'subdivision':
      return <Grid2x2 className={cls} />;
    case 'bevel':
      return <Diamond className={cls} />;
    case 'solidify':
      return <SquareStack className={cls} />;
    case 'boolean':
      return <Combine className={cls} />;
    case 'multiresolution':
      return <Layers className={cls} />;
  }
};

const AxisToggle: React.FC<{
  label: string;
  active: boolean;
  onClick: () => void;
  tone: 'x' | 'y' | 'z';
}> = ({label, active, onClick, tone}) => {
  const activeStyle =
    tone === 'x'
      ? 'border-[#EF4444]/60 bg-[#EF4444]/16 text-[#F87171]'
      : tone === 'y'
        ? 'border-[#22C55E]/60 bg-[#22C55E]/16 text-[#4ADE80]'
        : 'border-[#3B82F6]/60 bg-[#3B82F6]/16 text-[#60A5FA]';
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={`h-9 flex-1 rounded-md border font-mono text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#22C55E] ${
        active
          ? activeStyle
          : 'border-[#262D2A] bg-[#101312] text-[#66736B] hover:border-[#353F3B] hover:text-[#E6ECE8]'
      }`}
    >
      {label}
    </button>
  );
};

export const ModifiersPanel: React.FC = () => {
  const {state, dispatch, activeObject, activeObjectModifiers} = useCompanion();
  const [addOpen, setAddOpen] = useState(false);

  const meshTargets = state.demo.objects.filter(
    (o) => o.type === 'mesh' && o.id !== activeObject?.id
  );

  if (!activeObject) {
    return (
      <div className="flex h-full flex-col items-center justify-center p-6 text-center">
        <p className="text-xs text-[#93A198]">
          Selecciona un objeto en Outliner para administrar sus modificadores.
        </p>
      </div>
    );
  }

  if (activeObject.type !== 'mesh') {
    return (
      <div className="flex h-full flex-col items-center justify-center p-6 text-center space-y-2">
        <p className="text-xs font-medium text-[#E6ECE8]">{activeObject.name}</p>
        <p className="max-w-xs text-xs text-[#66736B]">
          Los objetos de tipo <span className="text-[#93A198]">{activeObject.type}</span> no admiten modificadores de malla en esta vista.
        </p>
      </div>
    );
  }

  const updateParams = (modifierId: string, patch: Record<string, unknown>) => {
    dispatch({type: 'UPDATE_MODIFIER_PARAMS', modifierId, patch});
  };

  const renderModifierBody = (mod: SceneModifier) => {
    switch (mod.type) {
      case 'mirror':
        return (
          <div className="grid grid-cols-1 gap-3 @md:grid-cols-2">
            <div className="space-y-1.5">
              <div className="text-xs text-[#93A198]">Ejes de simetría</div>
              <div className="flex gap-1.5">
                <AxisToggle
                  label="X"
                  tone="x"
                  active={mod.params.axisX}
                  onClick={() => updateParams(mod.id, {axisX: !mod.params.axisX})}
                />
                <AxisToggle
                  label="Y"
                  tone="y"
                  active={mod.params.axisY}
                  onClick={() => updateParams(mod.id, {axisY: !mod.params.axisY})}
                />
                <AxisToggle
                  label="Z"
                  tone="z"
                  active={mod.params.axisZ}
                  onClick={() => updateParams(mod.id, {axisZ: !mod.params.axisZ})}
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="text-xs text-[#93A198]">Cortar (Bisect)</div>
              <div className="flex gap-1.5">
                <AxisToggle
                  label="X"
                  tone="x"
                  active={mod.params.bisectX}
                  onClick={() => updateParams(mod.id, {bisectX: !mod.params.bisectX})}
                />
                <AxisToggle
                  label="Y"
                  tone="y"
                  active={mod.params.bisectY}
                  onClick={() => updateParams(mod.id, {bisectY: !mod.params.bisectY})}
                />
                <AxisToggle
                  label="Z"
                  tone="z"
                  active={mod.params.bisectZ}
                  onClick={() => updateParams(mod.id, {bisectZ: !mod.params.bisectZ})}
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="text-xs text-[#93A198]">Distancia de fusión</div>
              <NumericScrubber
                value={mod.params.mergeDistance}
                min={0}
                max={0.25}
                step={0.001}
                precision={3}
                unit="m"
                ariaLabel="Distancia de fusión"
                onChange={(v) => updateParams(mod.id, {mergeDistance: v})}
              />
            </div>

            <div className="flex items-end">
              <SwitchControl
                label="Clipping central"
                checked={mod.params.clipping}
                onChange={(v) => updateParams(mod.id, {clipping: v})}
                compact
              />
            </div>
          </div>
        );

      case 'subdivision':
        return (
          <div className="grid grid-cols-1 gap-3 @md:grid-cols-2">
            <div className="@md:col-span-2">
              <SelectControl
                label="Algoritmo"
                value={mod.params.algorithm}
                variant="segmented"
                options={[
                  {value: 'catmull-clark', label: 'Catmull-Clark'},
                  {value: 'simple', label: 'Simple'},
                ]}
                onChange={(v) => updateParams(mod.id, {algorithm: v})}
              />
            </div>

            <SliderControl
              label="Niveles Visor"
              value={mod.params.levelsViewport}
              min={0}
              max={5}
              step={1}
              precision={0}
              onChange={(v) => updateParams(mod.id, {levelsViewport: v})}
            />

            <SliderControl
              label="Niveles Render"
              value={mod.params.levelsRender}
              min={0}
              max={6}
              step={1}
              precision={0}
              onChange={(v) => updateParams(mod.id, {levelsRender: v})}
            />

            <SwitchControl
              label="Visualización óptima"
              checked={mod.params.optimalDisplay}
              onChange={(v) => updateParams(mod.id, {optimalDisplay: v})}
              compact
            />

            <SwitchControl
              label="Respetar pliegues (Creases)"
              checked={mod.params.useCreases}
              onChange={(v) => updateParams(mod.id, {useCreases: v})}
              compact
            />
          </div>
        );

      case 'bevel':
        return (
          <div className="grid grid-cols-1 gap-3 @md:grid-cols-2">
            <SliderControl
              label="Ancho (Amount)"
              value={mod.params.amount}
              min={0.001}
              max={0.15}
              step={0.001}
              precision={3}
              unit="m"
              onChange={(v) => updateParams(mod.id, {amount: v})}
            />

            <SliderControl
              label="Segmentos"
              value={mod.params.segments}
              min={1}
              max={12}
              step={1}
              precision={0}
              onChange={(v) => updateParams(mod.id, {segments: v})}
            />

            <SliderControl
              label="Perfil"
              value={mod.params.profile}
              min={0.05}
              max={1.0}
              step={0.01}
              precision={2}
              onChange={(v) => updateParams(mod.id, {profile: v})}
            />

            <SelectControl
              label="Método límite"
              value={mod.params.limitMethod}
              variant="segmented"
              options={[
                {value: 'none', label: 'Ninguno'},
                {value: 'angle', label: 'Ángulo'},
                {value: 'weight', label: 'Peso'},
              ]}
              onChange={(v) => updateParams(mod.id, {limitMethod: v})}
            />

            {mod.params.limitMethod === 'angle' ? (
              <div className="@md:col-span-2">
                <SliderControl
                  label="Ángulo límite"
                  value={mod.params.angleLimit}
                  min={0}
                  max={90}
                  step={1}
                  precision={0}
                  unit="°"
                  onChange={(v) => updateParams(mod.id, {angleLimit: v})}
                />
              </div>
            ) : null}

            <SwitchControl
              label="Limitar superposición"
              checked={mod.params.clampOverlap}
              onChange={(v) => updateParams(mod.id, {clampOverlap: v})}
              compact
            />

            <SwitchControl
              label="Endurecer normales"
              checked={mod.params.hardenNormals}
              onChange={(v) => updateParams(mod.id, {hardenNormals: v})}
              compact
            />
          </div>
        );

      case 'solidify':
        return (
          <div className="grid grid-cols-1 gap-3 @md:grid-cols-2">
            <div className="@md:col-span-2">
              <SelectControl
                label="Modo"
                value={mod.params.mode}
                variant="segmented"
                options={[
                  {value: 'simple', label: 'Simple'},
                  {value: 'complex', label: 'Complex'},
                ]}
                onChange={(v) => updateParams(mod.id, {mode: v})}
              />
            </div>

            <SliderControl
              label="Grosor"
              value={mod.params.thickness}
              min={-0.25}
              max={0.25}
              step={0.002}
              precision={3}
              unit="m"
              onChange={(v) => updateParams(mod.id, {thickness: v})}
            />

            <SliderControl
              label="Desfase (Offset)"
              value={mod.params.offset}
              min={-1}
              max={1}
              step={0.05}
              precision={2}
              onChange={(v) => updateParams(mod.id, {offset: v})}
            />

            <SwitchControl
              label="Grosor uniforme"
              checked={mod.params.evenThickness}
              onChange={(v) => updateParams(mod.id, {evenThickness: v})}
              compact
            />

            <SwitchControl
              label="Rellenar borde (Rim)"
              checked={mod.params.fillRim}
              onChange={(v) => updateParams(mod.id, {fillRim: v})}
              compact
            />
          </div>
        );

      case 'boolean':
        return (
          <div className="grid grid-cols-1 gap-3 @md:grid-cols-2">
            <div className="@md:col-span-2">
              <SelectControl
                label="Operación"
                value={mod.params.operation}
                variant="segmented"
                options={[
                  {value: 'difference', label: 'Diferencia'},
                  {value: 'union', label: 'Unión'},
                  {value: 'intersect', label: 'Intersección'},
                ]}
                onChange={(v) => updateParams(mod.id, {operation: v})}
              />
            </div>

            <SelectControl
              label="Objeto objetivo"
              variant="dropdown"
              value={mod.params.targetObjectId ?? ''}
              options={[
                {value: '', label: 'Seleccionar objeto...'},
                ...meshTargets.map((o) => ({value: o.id, label: o.name})),
              ]}
              onChange={(v) =>
                updateParams(mod.id, {targetObjectId: v === '' ? null : v})
              }
            />

            <SelectControl
              label="Solver"
              value={mod.params.solver}
              variant="segmented"
              options={[
                {value: 'exact', label: 'Exact'},
                {value: 'fast', label: 'Fast'},
              ]}
              onChange={(v) => updateParams(mod.id, {solver: v})}
            />

            <div className="@md:col-span-2">
              <SwitchControl
                label="Auto-intersección segura"
                checked={mod.params.selfIntersection}
                onChange={(v) => updateParams(mod.id, {selfIntersection: v})}
                compact
              />
            </div>
          </div>
        );

      case 'multiresolution':
        return (
          <div className="grid grid-cols-1 gap-3 @md:grid-cols-2">
            <SliderControl
              label="Nivel Visor"
              value={mod.params.levelViewport}
              min={0}
              max={mod.params.maxSubdividedLevel}
              step={1}
              precision={0}
              onChange={(v) => updateParams(mod.id, {levelViewport: v})}
            />

            <SliderControl
              label="Nivel Esculpido"
              value={mod.params.levelSculpt}
              min={0}
              max={mod.params.maxSubdividedLevel}
              step={1}
              precision={0}
              onChange={(v) => updateParams(mod.id, {levelSculpt: v})}
            />

            <SliderControl
              label="Nivel Render"
              value={mod.params.levelRender}
              min={0}
              max={mod.params.maxSubdividedLevel}
              step={1}
              precision={0}
              onChange={(v) => updateParams(mod.id, {levelRender: v})}
            />

            <SliderControl
              label="Calidad"
              value={mod.params.quality}
              min={1}
              max={6}
              step={1}
              precision={0}
              onChange={(v) => updateParams(mod.id, {quality: v})}
            />

            <div className="flex items-center justify-between gap-3 @md:col-span-2 pt-1">
              <SwitchControl
                label="Visualización óptima"
                checked={mod.params.optimalDisplay}
                onChange={(v) => updateParams(mod.id, {optimalDisplay: v})}
                compact
              />
              <button
                type="button"
                disabled={mod.params.maxSubdividedLevel >= 6}
                onClick={() =>
                  dispatch({type: 'SUBDIVIDE_MULTIRES', modifierId: mod.id})
                }
                className="h-9 shrink-0 rounded-md border border-[#22C55E]/40 bg-[#22C55E]/14 px-3 text-xs font-medium text-[#4ADE80] hover:bg-[#22C55E]/22 disabled:opacity-40 whitespace-nowrap transition-colors"
              >
                Subdividir ({mod.params.maxSubdividedLevel}/6)
              </button>
            </div>
          </div>
        );
    }
  };

  return (
    <div className="@container flex h-full flex-col">
      {/* Top action strip */}
      <div className="relative flex items-center justify-between gap-2 border-b border-[#222825] p-2.5">
        <div className="min-w-0">
          <div className="truncate text-xs font-medium text-[#E6ECE8]">
            {activeObject.name}
          </div>
          <div className="text-[11px] text-[#66736B] tabular-nums">
            {activeObjectModifiers.length}{' '}
            {activeObjectModifiers.length === 1 ? 'modificador' : 'modificadores'} · DEMO
          </div>
        </div>

        <button
          type="button"
          onClick={() => setAddOpen((v) => !v)}
          aria-expanded={addOpen}
          className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-md border border-[#22C55E]/45 bg-[#22C55E]/15 px-3 text-xs font-medium text-[#4ADE80] hover:bg-[#22C55E]/25 transition-colors whitespace-nowrap"
        >
          <Plus className="h-3.5 w-3.5" />
          <span>Añadir</span>
        </button>

        {addOpen ? (
          <div className="absolute right-2.5 top-14 z-30 w-64 rounded-lg border border-[#2E3733] bg-[#151917] p-1.5 shadow-2xl">
            <div className="px-2 py-1 text-[11px] font-medium text-[#66736B]">
              Agregar modificador a {activeObject.name}
            </div>
            <div className="space-y-0.5">
              {MODIFIER_CATALOG.map((entry) => (
                <button
                  key={entry.type}
                  type="button"
                  onClick={() => {
                    dispatch({
                      type: 'ADD_MODIFIER',
                      objectId: activeObject.id,
                      modifierType: entry.type,
                    });
                    setAddOpen(false);
                  }}
                  className="flex w-full items-start gap-2.5 rounded-md px-2.5 py-2 text-left hover:bg-[#212825] transition-colors"
                >
                  <div className="mt-0.5">
                    <ModifierIcon type={entry.type} active={true} />
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs font-medium text-[#E6ECE8]">
                      {entry.label}
                    </div>
                    <div className="text-[11px] text-[#66736B] leading-snug">
                      {entry.description}
                    </div>
                  </div>
                </button>
              ))}
            </div>
          </div>
        ) : null}
      </div>

      {/* Modifier Stack (flat hairline rows — avoids cluttered nested cards) */}
      <div className="loopa-scroll flex-1 overflow-y-auto divide-y divide-[#222825]">
        {activeObjectModifiers.length === 0 ? (
          <div className="flex flex-col items-center justify-center p-8 text-center space-y-3">
            <p className="text-xs text-[#93A198]">
              {activeObject.name} no tiene modificadores aplicados.
            </p>
            <button
              type="button"
              onClick={() => setAddOpen(true)}
              className="inline-flex h-9 items-center gap-1.5 rounded-md border border-[#262D2A] bg-[#101312] px-3 text-xs font-medium text-[#E6ECE8] hover:border-[#22C55E]/50 hover:text-[#4ADE80] transition-colors"
            >
              <Plus className="h-3.5 w-3.5" />
              Añadir primer modificador
            </button>
          </div>
        ) : (
          activeObjectModifiers.map((mod, idx) => (
            <div
              key={mod.id}
              className={`transition-colors ${
                mod.enabledViewport ? 'bg-transparent' : 'bg-[#101312]/50'
              }`}
            >
              {/* Modifier header row */}
              <div className="flex min-h-[44px] items-center justify-between gap-1 px-2.5 py-1 hover:bg-[#1A1F1D]">
                <button
                  type="button"
                  onClick={() =>
                    dispatch({type: 'TOGGLE_MODIFIER_EXPANDED', modifierId: mod.id})
                  }
                  className="flex min-w-0 flex-1 items-center gap-2 py-1 text-left focus-visible:outline-none"
                >
                  {mod.expanded ? (
                    <ChevronDown className="h-3.5 w-3.5 shrink-0 text-[#66736B]" />
                  ) : (
                    <ChevronRight className="h-3.5 w-3.5 shrink-0 text-[#66736B]" />
                  )}
                  <ModifierIcon type={mod.type} active={mod.enabledViewport} />
                  <span
                    className={`truncate text-xs font-medium ${
                      mod.enabledViewport ? 'text-[#E6ECE8]' : 'text-[#66736B] line-through'
                    }`}
                  >
                    {mod.name}
                  </span>
                </button>

                <div className="flex items-center gap-0.5 shrink-0">
                  <button
                    type="button"
                    onClick={() =>
                      dispatch({type: 'TOGGLE_MODIFIER_VIEWPORT', modifierId: mod.id})
                    }
                    title={mod.enabledViewport ? 'Desactivar en visor' : 'Activar en visor'}
                    aria-label={`Alternar ${mod.name} en visor`}
                    aria-pressed={mod.enabledViewport}
                    className={`flex h-8 w-8 items-center justify-center rounded transition-colors ${
                      mod.enabledViewport
                        ? 'text-[#4ADE80] hover:bg-[#22C55E]/15'
                        : 'text-[#55615A] hover:bg-[#242B28]'
                    }`}
                  >
                    <Monitor className="h-3.5 w-3.5" />
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      dispatch({type: 'TOGGLE_MODIFIER_RENDER', modifierId: mod.id})
                    }
                    title={mod.enabledRender ? 'Desactivar en render' : 'Activar en render'}
                    aria-label={`Alternar ${mod.name} en render`}
                    aria-pressed={mod.enabledRender}
                    className={`hidden sm:flex h-8 w-8 items-center justify-center rounded transition-colors ${
                      mod.enabledRender
                        ? 'text-[#A7B5AC] hover:bg-[#242B28]'
                        : 'text-[#4F5B54] hover:bg-[#242B28]'
                    }`}
                  >
                    <Camera className="h-3.5 w-3.5" />
                  </button>

                  <button
                    type="button"
                    disabled={idx === 0}
                    onClick={() =>
                      dispatch({
                        type: 'REORDER_MODIFIER',
                        objectId: activeObject.id,
                        modifierId: mod.id,
                        direction: 'up',
                      })
                    }
                    title="Subir en la pila"
                    aria-label={`Subir ${mod.name}`}
                    className="flex h-8 w-7 items-center justify-center rounded text-[#66736B] hover:bg-[#242B28] hover:text-[#E6ECE8] disabled:opacity-25 disabled:pointer-events-none"
                  >
                    <ArrowUp className="h-3.5 w-3.5" />
                  </button>

                  <button
                    type="button"
                    disabled={idx === activeObjectModifiers.length - 1}
                    onClick={() =>
                      dispatch({
                        type: 'REORDER_MODIFIER',
                        objectId: activeObject.id,
                        modifierId: mod.id,
                        direction: 'down',
                      })
                    }
                    title="Bajar en la pila"
                    aria-label={`Bajar ${mod.name}`}
                    className="flex h-8 w-7 items-center justify-center rounded text-[#66736B] hover:bg-[#242B28] hover:text-[#E6ECE8] disabled:opacity-25 disabled:pointer-events-none"
                  >
                    <ArrowDown className="h-3.5 w-3.5" />
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      dispatch({type: 'DUPLICATE_MODIFIER', modifierId: mod.id})
                    }
                    title="Duplicar modificador"
                    aria-label={`Duplicar ${mod.name}`}
                    className="hidden sm:flex h-8 w-7 items-center justify-center rounded text-[#66736B] hover:bg-[#242B28] hover:text-[#E6ECE8]"
                  >
                    <Copy className="h-3.5 w-3.5" />
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      dispatch({type: 'REMOVE_MODIFIER', modifierId: mod.id})
                    }
                    title="Eliminar modificador"
                    aria-label={`Eliminar ${mod.name}`}
                    className="flex h-8 w-8 items-center justify-center rounded text-[#66736B] hover:bg-[#DC2626]/15 hover:text-[#F87171] transition-colors"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              {/* Expanded parameters */}
              {mod.expanded ? (
                <div
                  className={`px-3.5 pb-4 pt-2 ${
                    mod.enabledViewport ? '' : 'opacity-60'
                  }`}
                >
                  {renderModifierBody(mod)}
                </div>
              ) : null}
            </div>
          ))
        )}
      </div>
    </div>
  );
};
