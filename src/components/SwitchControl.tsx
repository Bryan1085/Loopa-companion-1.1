import React from 'react';

interface SwitchControlProps {
  label: string;
  description?: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  disabled?: boolean;
  compact?: boolean;
}

export const SwitchControl: React.FC<SwitchControlProps> = ({
  label,
  description,
  checked,
  onChange,
  disabled = false,
  compact = false,
}) => (
  <button
    type="button"
    role="switch"
    aria-checked={checked}
    disabled={disabled}
    onClick={() => onChange(!checked)}
    className={`flex w-full items-center justify-between gap-3 rounded-md text-left transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#22C55E] ${
      compact ? 'min-h-[36px] py-1' : 'min-h-[42px] py-1.5'
    } ${disabled ? 'opacity-45 cursor-not-allowed' : 'cursor-pointer hover:text-[#F4FAF6]'}`}
  >
    <div className="min-w-0 flex-1">
      <div className="text-xs font-medium text-[#D6DFDA] truncate">{label}</div>
      {description ? (
        <div className="text-[11px] text-[#66736B] truncate">{description}</div>
      ) : null}
    </div>
    <span
      aria-hidden="true"
      className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full border transition-colors ${
        checked
          ? 'border-[#22C55E] bg-[#22C55E]'
          : 'border-[#353F3B] bg-[#101312]'
      }`}
    >
      <span
        className={`inline-block h-3.5 w-3.5 rounded-full transition-transform ${
          checked
            ? 'translate-x-4 bg-[#07110A]'
            : 'translate-x-0.5 bg-[#93A198]'
        }`}
      />
    </span>
  </button>
);
