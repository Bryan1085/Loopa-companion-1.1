import React from 'react';
import {
  Brush,
  CircleDot,
  FoldVertical,
  Hand,
  Layers2,
  Maximize,
  Minimize2,
  Minus,
  Plus,
  Waves,
} from 'lucide-react';
import {SliderControl} from '../components';
import {DEMO_BRUSHES} from '../demo/demoBrushes';
import {useCompanion} from '../state';
import type {BrushId} from '../types';

const BrushIcon: React.FC<{id: BrushId; className?: string}> = ({
  id,
  className = 'h-4 w-4',
}) => {
  switch (id) {
    case 'draw':
      return <Brush className={className} />;
    case 'clay-strips':
      return <Layers2 className={className} />;
    case 'smooth':
      return <Waves className={className} />;
    case 'grab':
      return <Hand className={className} />;
    case 'crease':
      return <FoldVertical className={className} />;
    case 'inflate':
      return <Maximize className={className} />;
    case 'pinch':
      return <Minimize2 className={className} />;
    case 'flatten':
      return <CircleDot className={className} />;
  }
};

export const BrushControlsPanel: React.FC = () => {
  const {state, dispatch} = useCompanion();
  const brush = state.demo.brush;
  const activeDef =
    DEMO_BRUSHES.find((b) => b.id === brush.activeBrushId) ?? DEMO_BRUSHES[0];

  const previewRadius = Math.max(8, Math.min(34, (brush.radius / 200) * 34));

  return (
    <div className="@container flex flex-col divide-y divide-[#222825]">
      {/* Active brush summary + visual radius preview */}
      <div className="flex items-center gap-3 p-3">
        <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-md border border-[#262D2A] bg-[#101312]">
          <svg viewBox="0 0 80 80" className="h-14 w-14" aria-hidden="true">
            <circle
              cx="40"
              cy="40"
              r={previewRadius}
              fill={brush.direction === 'add' ? '#22C55E' : '#EF4444'}
              fillOpacity={0.12 + brush.strength * 0.25}
              stroke={brush.direction === 'add' ? '#22C55E' : '#EF4444'}
              strokeWidth="1.6"
            />
            <circle
              cx="40"
              cy="40"
              r={previewRadius * Math.max(0.18, brush.hardness)}
              fill="none"
              stroke="#E6ECE8"
              strokeOpacity="0.45"
              strokeDasharray="2 2"
              strokeWidth="1"
            />
          </svg>
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <span className="font-display text-sm font-semibold text-[#E6ECE8] truncate">
              {activeDef.label}
            </span>
            <span className="text-[11px] text-[#66736B]">DEMO</span>
          </div>
          <p className="mt-0.5 text-[11px] leading-snug text-[#93A198] line-clamp-2">
            {activeDef.description}
          </p>
        </div>
      </div>

      {/* Primary tactile sliders */}
      <div className="space-y-3.5 p-3">
        {/* Add / Subtract segmented toggle */}
        <div className="grid grid-cols-2 gap-1.5 rounded-md border border-[#262D2A] bg-[#101312] p-1">
          <button
            type="button"
            onClick={() =>
              dispatch({type: 'UPDATE_BRUSH', patch: {direction: 'add'}})
            }
            aria-pressed={brush.direction === 'add'}
            className={`inline-flex h-10 items-center justify-center gap-1.5 rounded text-xs font-medium transition-colors ${
              brush.direction === 'add'
                ? 'border border-[#22C55E]/45 bg-[#22C55E]/16 text-[#4ADE80]'
                : 'border border-transparent text-[#93A198] hover:text-[#E6ECE8]'
            }`}
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Añadir</span>
          </button>
          <button
            type="button"
            onClick={() =>
              dispatch({type: 'UPDATE_BRUSH', patch: {direction: 'subtract'}})
            }
            aria-pressed={brush.direction === 'subtract'}
            className={`inline-flex h-10 items-center justify-center gap-1.5 rounded text-xs font-medium transition-colors ${
              brush.direction === 'subtract'
                ? 'border border-[#EF4444]/45 bg-[#EF4444]/16 text-[#F87171]'
                : 'border border-transparent text-[#93A198] hover:text-[#E6ECE8]'
            }`}
          >
            <Minus className="h-3.5 w-3.5" />
            <span>Sustraer</span>
          </button>
        </div>

        <SliderControl
          label="Radio del pincel"
          value={brush.radius}
          min={4}
          max={200}
          step={1}
          unit="px"
          precision={0}
          onChange={(radius) => dispatch({type: 'UPDATE_BRUSH', patch: {radius}})}
        />

        <SliderControl
          label="Fuerza"
          value={brush.strength}
          min={0.01}
          max={1}
          step={0.01}
          precision={2}
          onChange={(strength) =>
            dispatch({type: 'UPDATE_BRUSH', patch: {strength}})
          }
        />

        {/* Quick Symmetry X / Y / Z */}
        <div className="space-y-1.5">
          <div className="text-xs text-[#93A198]">Simetría de esculpido</div>
          <div className="grid grid-cols-3 gap-1.5">
            {(
              [
                {key: 'symmetryX', label: 'Eje X', active: 'border-[#EF4444]/55 bg-[#EF4444]/15 text-[#F87171]'},
                {key: 'symmetryY', label: 'Eje Y', active: 'border-[#22C55E]/55 bg-[#22C55E]/15 text-[#4ADE80]'},
                {key: 'symmetryZ', label: 'Eje Z', active: 'border-[#3B82F6]/55 bg-[#3B82F6]/15 text-[#60A5FA]'},
              ] as const
            ).map((item) => {
              const on = brush[item.key];
              return (
                <button
                  key={item.key}
                  type="button"
                  aria-pressed={on}
                  onClick={() =>
                    dispatch({type: 'UPDATE_BRUSH', patch: {[item.key]: !on}})
                  }
                  className={`h-10 rounded-md border font-mono text-xs font-semibold transition-colors ${
                    on
                      ? item.active
                      : 'border-[#262D2A] bg-[#101312] text-[#66736B] hover:text-[#E6ECE8]'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Brush selector grid */}
      <div className="space-y-2 p-3">
        <div className="text-xs font-medium text-[#D6DFDA]">Pinceles</div>
        <div className="grid grid-cols-2 gap-1.5 @md:grid-cols-4">
          {DEMO_BRUSHES.map((item) => {
            const active = item.id === brush.activeBrushId;
            return (
              <button
                key={item.id}
                type="button"
                aria-pressed={active}
                onClick={() =>
                  dispatch({
                    type: 'SET_ACTIVE_BRUSH',
                    brushId: item.id,
                    defaults: {
                      radius: item.defaultRadius,
                      strength: item.defaultStrength,
                      falloff: item.defaultFalloff,
                    },
                  })
                }
                className={`flex min-h-[48px] flex-col items-center justify-center gap-1 rounded-md border px-2 py-2 text-center transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#22C55E] ${
                  active
                    ? 'border-[#22C55E]/55 bg-[#22C55E]/16 text-[#4ADE80]'
                    : 'border-[#262D2A] bg-[#101312] text-[#93A198] hover:border-[#353F3B] hover:text-[#E6ECE8]'
                }`}
              >
                <BrushIcon id={item.id} className="h-4 w-4 shrink-0" />
                <span className="truncate max-w-full text-[11px] font-medium">
                  {item.shortLabel}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
