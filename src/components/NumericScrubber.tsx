import React, {useRef, useState} from 'react';
import {Minus, Plus} from 'lucide-react';
import {AXIS_META, type AxisKey} from '../styles/tokens';

interface NumericScrubberProps {
  value: number;
  onChange: (next: number) => void;
  axis?: AxisKey;
  label?: string;
  unit?: string;
  step?: number;
  min?: number;
  max?: number;
  precision?: number;
  disabled?: boolean;
  compact?: boolean;
  showSteppers?: boolean;
  ariaLabel?: string;
}

function clamp(val: number, min?: number, max?: number): number {
  let out = val;
  if (min !== undefined) out = Math.max(min, out);
  if (max !== undefined) out = Math.min(max, out);
  return out;
}

export const NumericScrubber: React.FC<NumericScrubberProps> = ({
  value,
  onChange,
  axis,
  label,
  unit = '',
  step = 0.05,
  min,
  max,
  precision = 2,
  disabled = false,
  compact = false,
  showSteppers = true,
  ariaLabel,
}) => {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState('');
  const [scrubbing, setScrubbing] = useState(false);
  const dragRef = useRef<{startX: number; startValue: number; moved: boolean} | null>(
    null
  );

  const axisStyle = axis ? AXIS_META[axis] : null;
  const heightClass = compact ? 'h-9' : 'h-11';

  const commit = (next: number) => {
    const clamped = clamp(next, min, max);
    const rounded = Number(clamped.toFixed(Math.max(precision, 4)));
    onChange(Object.is(rounded, -0) ? 0 : rounded);
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (disabled || editing) return;
    if ((e.target as HTMLElement).closest('button')) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    dragRef.current = {startX: e.clientX, startValue: value, moved: false};
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const d = dragRef.current;
    if (!d || disabled) return;
    const dx = e.clientX - d.startX;
    if (!d.moved && Math.abs(dx) < 5) return;
    d.moved = true;
    setScrubbing(true);
    const sensitivity = e.shiftKey ? 0.2 : 1;
    const delta = (dx / 8) * step * sensitivity;
    commit(d.startValue + delta);
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    const d = dragRef.current;
    dragRef.current = null;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    setScrubbing(false);
    if (d && !d.moved && !disabled) {
      setDraft(value.toFixed(precision));
      setEditing(true);
    }
  };

  const finishEdit = () => {
    const parsed = Number(draft.replace(',', '.'));
    if (!Number.isNaN(parsed) && Number.isFinite(parsed)) {
      commit(parsed);
    }
    setEditing(false);
  };

  return (
    <div
      className={`group flex items-center rounded-md border bg-[#101312] transition-colors select-none ${heightClass} ${
        scrubbing
          ? 'border-[#22C55E] bg-[#141A17]'
          : `border-[#262D2A] hover:border-[#353F3B] ${axisStyle?.ringClass ?? 'focus-within:border-[#22C55E]/70'}`
      } ${disabled ? 'opacity-45 pointer-events-none' : ''}`}
    >
      {showSteppers && (
        <button
          type="button"
          onClick={() => commit(value - step)}
          aria-label={`Reducir ${ariaLabel ?? label ?? axis ?? 'valor'}`}
          className="flex h-full w-8 shrink-0 items-center justify-center text-[#66736B] hover:bg-[#1B201E] hover:text-[#E6ECE8] active:bg-[#22C55E]/15 rounded-l-md transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#22C55E]"
        >
          <Minus className="h-3.5 w-3.5" />
        </button>
      )}

      <div
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        title="Toca para editar o arrastra horizontalmente para ajustar"
        className={`flex min-w-0 flex-1 h-full items-center justify-between gap-1.5 px-2 touch-none ${
          editing ? 'cursor-text' : 'cursor-ew-resize'
        }`}
      >
        {axisStyle ? (
          <span className={`font-mono text-xs font-semibold shrink-0 ${axisStyle.textClass}`}>
            {axisStyle.label}
          </span>
        ) : label ? (
          <span className="truncate text-xs text-[#93A198]">{label}</span>
        ) : null}

        {editing ? (
          <input
            type="number"
            step={step}
            autoFocus
            value={draft}
            aria-label={ariaLabel ?? label ?? axis ?? 'Valor numérico'}
            onChange={(e) => setDraft(e.target.value)}
            onBlur={finishEdit}
            onKeyDown={(e) => {
              if (e.key === 'Enter') finishEdit();
              if (e.key === 'Escape') setEditing(false);
            }}
            onFocus={(e) => e.currentTarget.select()}
            className="loopa-num w-full min-w-0 bg-transparent text-right font-mono text-xs font-medium text-[#E6ECE8] tabular-nums focus:outline-none"
          />
        ) : (
          <span className="ml-auto font-mono text-xs font-medium text-[#E6ECE8] tabular-nums truncate">
            {value.toFixed(precision)}
            {unit ? <span className="ml-0.5 text-[11px] text-[#66736B]">{unit}</span> : null}
          </span>
        )}
      </div>

      {showSteppers && (
        <button
          type="button"
          onClick={() => commit(value + step)}
          aria-label={`Aumentar ${ariaLabel ?? label ?? axis ?? 'valor'}`}
          className="flex h-full w-8 shrink-0 items-center justify-center text-[#66736B] hover:bg-[#1B201E] hover:text-[#E6ECE8] active:bg-[#22C55E]/15 rounded-r-md transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#22C55E]"
        >
          <Plus className="h-3.5 w-3.5" />
        </button>
      )}
    </div>
  );
};
