import {useCallback, useRef} from 'react';
import type {PanelId, PanelInstanceConfig} from '../types';

interface UsePanelResizeOptions {
  containerRef: React.RefObject<HTMLDivElement | null>;
  panels: PanelInstanceConfig[];
  onResize: (updates: Array<{id: PanelId; weight: number}>) => void;
}

export function usePanelResize({
  containerRef,
  panels,
  onResize,
}: UsePanelResizeOptions) {
  const dragState = useRef<{
    leftId: PanelId;
    rightId: PanelId;
    startX: number;
    leftWeight: number;
    rightWeight: number;
    totalWeight: number;
    containerWidth: number;
  } | null>(null);

  const startResize = useCallback(
    (
      leftPanel: PanelInstanceConfig,
      rightPanel: PanelInstanceConfig,
      clientX: number
    ) => {
      const containerWidth = containerRef.current?.clientWidth ?? 1000;
      const totalWeight = panels.reduce((sum, p) => sum + p.weight, 0);
      dragState.current = {
        leftId: leftPanel.id,
        rightId: rightPanel.id,
        startX: clientX,
        leftWeight: leftPanel.weight,
        rightWeight: rightPanel.weight,
        totalWeight,
        containerWidth,
      };

      const handleMove = (ev: PointerEvent) => {
        const d = dragState.current;
        if (!d) return;
        const deltaPx = ev.clientX - d.startX;
        const deltaWeight = (deltaPx / Math.max(300, d.containerWidth)) * d.totalWeight;
        const pairSum = d.leftWeight + d.rightWeight;
        const minWeight = 0.55;
        const nextLeft = Math.max(
          minWeight,
          Math.min(pairSum - minWeight, d.leftWeight + deltaWeight)
        );
        const nextRight = pairSum - nextLeft;
        onResize([
          {id: d.leftId, weight: Number(nextLeft.toFixed(3))},
          {id: d.rightId, weight: Number(nextRight.toFixed(3))},
        ]);
      };

      const handleUp = () => {
        dragState.current = null;
        window.removeEventListener('pointermove', handleMove);
        window.removeEventListener('pointerup', handleUp);
        window.removeEventListener('pointercancel', handleUp);
      };

      window.addEventListener('pointermove', handleMove);
      window.addEventListener('pointerup', handleUp);
      window.addEventListener('pointercancel', handleUp);
    },
    [containerRef, panels, onResize]
  );

  return {startResize};
}
