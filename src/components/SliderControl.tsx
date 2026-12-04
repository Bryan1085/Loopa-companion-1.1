import React, {useState} from 'react';

interface SliderControlProps {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  unit?: string;
  precision?: number;
  disabled?: boolean;
  onChange: (next: number) => void;
  accentColor?: string;
}

export const SliderControl: React.FC<SliderControlProps> = ({
  label,
  value,
  min,
  max,
  step = 0.01,
  unit = '',
  precision = 2,
  disabled = false,
  onChange,
  accentColor = '#22C55E',
}) => {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState('');

  const span = Math.max(0.00001, max - min);
  const pct = Math.max(0, Math.min(100, ((value - min) / span) * 100));

  const commitText = () => {
    const parsed = Number(draft.replace(',', '.'));
    if (!Number.isNaN(parsed) && Number.isFinite(parsed)) {
      const clamped = Math.max(min, Math.min(max, parsed));
      onChange(Number(clamped.toFixed(Math.max(precision, 4))));
    }
    setEditing(false);
  };

  return (
    <div className={`space-y-1.5 ${disabled ? 'opacity-45 pointer-events-none' : ''}`}>
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs text-[#93A198] truncate">{label}</span>
        {editing ? (
          <input
            type="number"
            autoFocus
            step={step}
            value={draft}
            aria-label={label}
            onChange={(e) => setDraft(e.target.value)}
            onBlur={commitText}
            onKeyDown={(e) => {
              if (e.key === 'Enter') commitText();
              if (e.key === 'Escape') setEditing(false);
            }}
            onFocus={(e) => e.currentTarget.select()}
            className="loopa-num w-20 rounded border border-[#22C55E] bg-[#101312] px-1.5 py-0.5 text-right font-mono text-xs text-[#E6ECE8] tabular-nums focus:outline-none"
          />
        ) : (
          <button
            type="button"
            onClick={() => {
              setDraft(value.toFixed(precision));
              setEditing(true);
            }}
            title="Toca para escribir un valor exacto"
            className="rounded px-1.5 py-0.5 font-mono text-xs font-medium text-[#E6ECE8] tabular-nums hover:bg-[#212825] transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#22C55E]"
          >
            {value.toFixed(precision)}
            {unit ? <span className="ml-0.5 text-[11px] text-[#66736B]">{unit}</span> : null}
          </button>
        )}
      </div>

      <div className="relative flex h-7 items-center">
        <svg
          className="pointer-events-none absolute inset-x-0 h-1.5 w-full overflow-hidden rounded-full"
          preserveAspectRatio="none"
          viewBox="0 0 100 6"
          aria-hidden="true"
        >
          <rect x="0" y="0" width="100" height="6" fill="#232A27" />
          <rect x="0" y="0" width={pct} height="6" fill={accentColor} />
        </svg>
        <input
          type="range"
          min={min}
          max={max}
          step={step}
          value={value}
          disabled={disabled}
          aria-label={label}
          onChange={(e) => onChange(Number(e.target.value))}
          className="loopa-range relative z-10 h-7 w-full"
        />
      </div>
    </div>
  );
};
