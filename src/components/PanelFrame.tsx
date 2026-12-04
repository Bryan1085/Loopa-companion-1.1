import React, {useState} from 'react';
import {
  ArrowLeft,
  ArrowRight,
  ChevronDown,
  ChevronUp,
  GripVertical,
  X,
} from 'lucide-react';
import type {PanelId} from '../types';

interface PanelFrameProps {
  id: PanelId;
  title: string;
  subtitle?: string;
  collapsed: boolean;
  canMovePrev: boolean;
  canMoveNext: boolean;
  onToggleCollapse: () => void;
  onClose: () => void;
  onMovePrev: () => void;
  onMoveNext: () => void;
  onDropReorder?: (sourceId: PanelId, targetId: PanelId) => void;
  headerActions?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
  mobileSingleView?: boolean;
}

export const PanelFrame: React.FC<PanelFrameProps> = ({
  id,
  title,
  subtitle,
  collapsed,
  canMovePrev,
  canMoveNext,
  onToggleCollapse,
  onClose,
  onMovePrev,
  onMoveNext,
  onDropReorder,
  headerActions,
  children,
  className = '',
  mobileSingleView = false,
}) => {
  const [dragOver, setDragOver] = useState(false);

  const handleDragStart = (e: React.DragEvent<HTMLDivElement>) => {
    e.dataTransfer.setData('text/loopa-panel', id);
    e.dataTransfer.effectAllowed = 'move';
  };

  const handleDragOver = (e: React.DragEvent<HTMLElement>) => {
    if (!onDropReorder) return;
    if (e.dataTransfer.types.includes('text/loopa-panel')) {
      e.preventDefault();
      e.dataTransfer.dropEffect = 'move';
      if (!dragOver) setDragOver(true);
    }
  };

  const handleDrop = (e: React.DragEvent<HTMLElement>) => {
    setDragOver(false);
    if (!onDropReorder) return;
    const source = e.dataTransfer.getData('text/loopa-panel') as PanelId;
    if (source && source !== id) {
      onDropReorder(source, id);
    }
  };

  return (
    <section
      aria-label={title}
      onDragOver={handleDragOver}
      onDragLeave={() => setDragOver(false)}
      onDrop={handleDrop}
      className={`flex min-w-0 flex-col rounded-lg border bg-[#151917] transition-colors ${
        dragOver ? 'border-[#22C55E]' : 'border-[#262D2A]'
      } ${collapsed ? 'shrink-0' : 'min-h-0 flex-1'} ${className}`}
    >
      <header
        draggable={!mobileSingleView && Boolean(onDropReorder)}
        onDragStart={handleDragStart}
        className={`flex h-10 shrink-0 items-center justify-between gap-2 px-3 select-none ${
          collapsed ? '' : 'border-b border-[#222825]'
        } ${!mobileSingleView && onDropReorder ? 'cursor-grab active:cursor-grabbing' : ''}`}
      >
        <div className="flex min-w-0 items-center gap-2">
          {!mobileSingleView && onDropReorder ? (
            <GripVertical className="h-3.5 w-3.5 shrink-0 text-[#4F5B54]" aria-hidden="true" />
          ) : null}
          <h2 className="font-display text-xs font-semibold tracking-wide text-[#E6ECE8] whitespace-nowrap shrink-0">
            {title}
          </h2>
          {subtitle ? (
            <span className="truncate text-[11px] text-[#66736B]">
              · {subtitle}
            </span>
          ) : null}
        </div>

        <div className="flex items-center gap-0.5 shrink-0">
          {headerActions}

          {!mobileSingleView && (canMovePrev || canMoveNext) ? (
            <>
              <button
                type="button"
                disabled={!canMovePrev}
                onClick={onMovePrev}
                title="Mover panel antes"
                aria-label={`Mover ${title} hacia atrás`}
                className="flex h-7 w-7 items-center justify-center rounded text-[#66736B] hover:bg-[#212825] hover:text-[#E6ECE8] disabled:opacity-25 disabled:pointer-events-none transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#22C55E]"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                disabled={!canMoveNext}
                onClick={onMoveNext}
                title="Mover panel después"
                aria-label={`Mover ${title} hacia adelante`}
                className="flex h-7 w-7 items-center justify-center rounded text-[#66736B] hover:bg-[#212825] hover:text-[#E6ECE8] disabled:opacity-25 disabled:pointer-events-none transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#22C55E]"
              >
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </>
          ) : null}

          {!mobileSingleView ? (
            <button
              type="button"
              onClick={onToggleCollapse}
              title={collapsed ? 'Expandir panel' : 'Contraer panel'}
              aria-label={collapsed ? `Expandir ${title}` : `Contraer ${title}`}
              className="flex h-7 w-7 items-center justify-center rounded text-[#66736B] hover:bg-[#212825] hover:text-[#E6ECE8] transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#22C55E]"
            >
              {collapsed ? (
                <ChevronDown className="h-3.5 w-3.5" />
              ) : (
                <ChevronUp className="h-3.5 w-3.5" />
              )}
            </button>
          ) : null}

          <button
            type="button"
            onClick={onClose}
            title="Cerrar panel"
            aria-label={`Cerrar ${title}`}
            className="flex h-7 w-7 items-center justify-center rounded text-[#66736B] hover:bg-[#212825] hover:text-[#E6ECE8] transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#22C55E]"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      </header>

      {!collapsed ? (
        <div className="loopa-scroll min-h-0 flex-1 overflow-y-auto overflow-x-hidden">
          {children}
        </div>
      ) : null}
    </section>
  );
};
