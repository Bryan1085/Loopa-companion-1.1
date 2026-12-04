/**
 * Design tokens for LOOPA Companion 1.0
 * Shared visual constants reflecting the LOOPA Suite dark precision identity.
 */

export const LOOPA_TOKENS = {
  colors: {
    canvas: '#0B0D0C',
    bar: '#101312',
    surface: '#151917',
    raised: '#1B201E',
    hover: '#212825',
    border: '#262D2A',
    borderStrong: '#353F3B',
    text: '#E6ECE8',
    muted: '#93A198',
    subtle: '#66736B',
    accent: '#22C55E',
    accentBright: '#4ADE80',
    accentDim: '#16A34A',
    warning: '#D97706',
    danger: '#DC2626',
    axes: {
      x: '#EF4444',
      y: '#22C55E',
      z: '#3B82F6',
    },
  },
  layout: {
    topBarHeightPx: 48,
    bottomBarHeightPx: 52,
    toolbarCompactWidthPx: 58,
    toolbarExpandedWidthPx: 148,
    minPanelWidthPx: 230,
  },
} as const;

export type AxisKey = 'x' | 'y' | 'z';

export const AXIS_META: Record<
  AxisKey,
  {label: string; textClass: string; barClass: string; ringClass: string}
> = {
  x: {
    label: 'X',
    textClass: 'text-[#F87171]',
    barClass: 'bg-[#EF4444]',
    ringClass: 'focus-within:border-[#EF4444]/70',
  },
  y: {
    label: 'Y',
    textClass: 'text-[#4ADE80]',
    barClass: 'bg-[#22C55E]',
    ringClass: 'focus-within:border-[#22C55E]/70',
  },
  z: {
    label: 'Z',
    textClass: 'text-[#60A5FA]',
    barClass: 'bg-[#3B82F6]',
    ringClass: 'focus-within:border-[#3B82F6]/70',
  },
};
