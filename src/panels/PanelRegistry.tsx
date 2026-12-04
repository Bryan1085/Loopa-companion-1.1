import React from 'react';
import type {PanelId} from '../types';
import {BrushControlsPanel} from './BrushControlsPanel';
import {ModifiersPanel} from './ModifiersPanel';
import {OutlinerPanel} from './OutlinerPanel';
import {PropertiesPanel} from './PropertiesPanel';
import {ToolSettingsPanel} from './ToolSettingsPanel';
import {TransformPanel} from './TransformPanel';

export function renderPanelContent(panelId: PanelId): React.ReactNode {
  switch (panelId) {
    case 'outliner':
      return <OutlinerPanel />;
    case 'modifiers':
      return <ModifiersPanel />;
    case 'transform':
      return <TransformPanel />;
    case 'properties':
      return <PropertiesPanel />;
    case 'tool-settings':
      return <ToolSettingsPanel />;
    case 'brush-controls':
      return <BrushControlsPanel />;
    case 'toolbar':
      return null;
  }
}
