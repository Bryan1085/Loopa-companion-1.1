import React from 'react';
import {
  BoxSelect,
  Diamond,
  GitCommitVertical,
  Maximize2,
  MousePointer2,
  Move,
  PenTool,
  RotateCw,
  Scissors,
  SquareDashed,
  Trash2,
} from 'lucide-react';
import type {ToolDefinition} from '../types';

interface ToolIconProps {
  name: ToolDefinition['iconName'];
  className?: string;
}

export const ToolIcon: React.FC<ToolIconProps> = ({
  name,
  className = 'h-4 w-4',
}) => {
  switch (name) {
    case 'mouse-pointer':
      return <MousePointer2 className={className} />;
    case 'move':
      return <Move className={className} />;
    case 'rotate-cw':
      return <RotateCw className={className} />;
    case 'maximize':
      return <Maximize2 className={className} />;
    case 'box-select':
      return <BoxSelect className={className} />;
    case 'scissors':
      return <Scissors className={className} />;
    case 'diamond':
      return <Diamond className={className} />;
    case 'square-dashed':
      return <SquareDashed className={className} />;
    case 'git-commit-vertical':
      return <GitCommitVertical className={className} />;
    case 'pen-tool':
      return <PenTool className={className} />;
    case 'trash':
      return <Trash2 className={className} />;
  }
};
