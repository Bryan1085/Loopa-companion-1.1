import React from 'react';
import {ChevronDown} from 'lucide-react';

export interface SelectOption<T extends string = string> {
  value: T;
  label: string;
}

interface SelectControlProps<T extends string = string> {
  label?: string;
  value: T;
  options: SelectOption<T>[];
  onChange: (value: T) => void;
  variant?: 'auto' | 'segmented' | 'dropdown';
  disabled?: boolean;
  compact?: boolean;
}

export function SelectControl<T extends string = string>({
  label,
  value,
  options,
  onChange,
  variant = 'auto',
  disabled = false,
  compact = false,
}: SelectControlProps<T>) {
  const useSegmented =
    variant === 'segmented' ||
    (variant === 'auto' &&
      options.length <= 3 &&
      options.every((o) => o.label.length <= 12));

  return (
    <div className={`space-y-1.5 ${disabled ? 'opacity-45 pointer-events-none' : ''}`}>
      {label ? <div className="text-xs text-[#93A198]">{label}</div> : null}

      {useSegmented ? (
        <div className="flex items-center gap-1 rounded-md border border-[#262D2A] bg-[#101312] p-0.5">
          {options.map((opt) => {
            const active = opt.value === value;
            return (
              <button
                key={opt.value}
                type="button"
                onClick={() => onChange(opt.value)}
                className={`flex-1 whitespace-nowrap truncate rounded px-2 font-medium transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#22C55E] ${
                  compact ? 'h-8 text-[11px]' : 'h-9 text-xs'
                } ${
                  active
                    ? 'bg-[#22C55E]/18 text-[#4ADE80] border border-[#22C55E]/40'
                    : 'text-[#93A198] border border-transparent hover:bg-[#1B201E] hover:text-[#E6ECE8]'
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>
      ) : (
        <div className="relative">
          <select
            value={value}
            disabled={disabled}
            aria-label={label ?? 'Selector'}
            onChange={(e) => onChange(e.target.value as T)}
            className={`w-full appearance-none rounded-md border border-[#262D2A] bg-[#101312] pl-2.5 pr-8 text-xs font-medium text-[#E6ECE8] transition-colors hover:border-[#353F3B] focus:border-[#22C55E] focus:outline-none ${
              compact ? 'h-9' : 'h-10'
            }`}
          >
            {options.map((opt) => (
              <option key={opt.value} value={opt.value} className="bg-[#151917] text-[#E6ECE8]">
                {opt.label}
              </option>
            ))}
          </select>
          <ChevronDown
            className="pointer-events-none absolute right-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#66736B]"
            aria-hidden="true"
          />
        </div>
      )}
    </div>
  );
}
