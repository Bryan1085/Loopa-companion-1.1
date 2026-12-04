import React, {createContext, useCallback, useContext, useEffect, useMemo, useReducer, useState} from 'react';
import {sharedBridgeClient, type CompanionBridgeClient} from '../connection';
import type {QueuedProtocolRecord, RemoteSessionState} from '../protocol';
import type {LayoutDefinition, SceneModifier, SceneObject} from '../types';
import {
  companionReducer,
  createInitialAppState,
  type CompanionAction,
  type CompanionAppState,
} from './companionReducer';
import {saveLocalConfig} from './storage';

interface CompanionContextValue {
  state: CompanionAppState;
  remote: RemoteSessionState;
  protocolHistory: QueuedProtocolRecord[];
  bridge: CompanionBridgeClient;
  dispatch: (action: CompanionAction) => void;
  activeLayout: LayoutDefinition;
  activeObject: SceneObject | null;
  activeObjectModifiers: SceneModifier[];
}

const CompanionContext = createContext<CompanionContextValue | null>(null);

export const CompanionProvider: React.FC<{children: React.ReactNode}> = ({
  children,
}) => {
  const [state, rawDispatch] = useReducer(
    companionReducer,
    undefined,
    createInitialAppState
  );
  const [remote, setRemote] = useState<RemoteSessionState>(() =>
    sharedBridgeClient.getState()
  );
  const [protocolHistory, setProtocolHistory] = useState<QueuedProtocolRecord[]>(
    () => sharedBridgeClient.getHistory()
  );

  useEffect(() => {
    const unsubState = sharedBridgeClient.subscribeState(setRemote);
    const unsubHistory = sharedBridgeClient.subscribeHistory(setProtocolHistory);
    return () => {
      unsubState();
      unsubHistory();
    };
  }, []);

  // Persist local device layout & UI preferences whenever they change
  useEffect(() => {
    saveLocalConfig({
      version: 1,
      activeAppId: state.activeAppId,
      activeLayoutId: state.activeLayoutId,
      layoutMode: state.layoutMode,
      layouts: state.layouts,
      preferences: state.preferences,
    });
  }, [
    state.activeAppId,
    state.activeLayoutId,
    state.layoutMode,
    state.layouts,
    state.preferences,
  ]);

  // Auto-dismiss transient notices cleanly
  useEffect(() => {
    if (!state.notice) return;
    const timer = setTimeout(() => {
      rawDispatch({type: 'SET_NOTICE', notice: null});
    }, 2800);
    return () => clearTimeout(timer);
  }, [state.notice]);

  // Wrap dispatch so scene/tool/modifier changes emit typed Bridge protocol records
  const dispatch = useCallback(
    (action: CompanionAction) => {
      rawDispatch(action);

      switch (action.type) {
        case 'SELECT_OBJECT':
          sharedBridgeClient.dispatchCommand('scene.selectObject', action.objectId, {
            multi: Boolean(action.multi),
          });
          break;
        case 'TOGGLE_OBJECT_VISIBILITY':
          sharedBridgeClient.dispatchCommand('scene.toggleVisibility', action.objectId);
          break;
        case 'TOGGLE_OBJECT_SELECTABLE':
          sharedBridgeClient.dispatchCommand('scene.toggleSelectable', action.objectId);
          break;
        case 'RENAME_OBJECT':
          sharedBridgeClient.dispatchCommand('scene.renameObject', action.objectId, {
            name: action.name,
          });
          break;
        case 'DELETE_OBJECT':
          sharedBridgeClient.dispatchCommand('scene.deleteObject', action.objectId);
          break;
        case 'CREATE_DEMO_OBJECT':
          sharedBridgeClient.dispatchCommand('scene.createObject', undefined, {
            objectType: action.objectType,
          });
          break;
        case 'UPDATE_TRANSFORM':
          sharedBridgeClient.dispatchParameterChange({
            scope: 'transform',
            objectId: action.objectId,
            field: action.field,
            value: action.value,
          });
          break;
        case 'UPDATE_DIMENSIONS':
          sharedBridgeClient.dispatchParameterChange({
            scope: 'dimensions',
            objectId: action.objectId,
            value: action.value,
          });
          break;
        case 'RESET_TRANSFORM':
          sharedBridgeClient.dispatchCommand('transform.reset', action.objectId, {
            field: action.field ?? 'all',
          });
          break;
        case 'UPDATE_OBJECT_PROPERTIES': {
          const entries = Object.entries(action.patch);
          if (entries.length > 0) {
            const [key, value] = entries[0];
            sharedBridgeClient.dispatchParameterChange({
              scope: 'property',
              objectId: action.objectId,
              key,
              value,
            });
          }
          break;
        }
        case 'ADD_MODIFIER':
          sharedBridgeClient.dispatchCommand('modifier.add', action.objectId, {
            modifierType: action.modifierType,
          });
          break;
        case 'REMOVE_MODIFIER':
          sharedBridgeClient.dispatchCommand('modifier.remove', action.modifierId);
          break;
        case 'REORDER_MODIFIER':
          sharedBridgeClient.dispatchCommand('modifier.reorder', action.modifierId, {
            objectId: action.objectId,
            direction: action.direction,
          });
          break;
        case 'DUPLICATE_MODIFIER':
          sharedBridgeClient.dispatchCommand('modifier.duplicate', action.modifierId);
          break;
        case 'TOGGLE_MODIFIER_VIEWPORT':
          sharedBridgeClient.dispatchCommand('modifier.toggleViewport', action.modifierId);
          break;
        case 'SUBDIVIDE_MULTIRES':
          sharedBridgeClient.dispatchCommand('modifier.multiresSubdivide', action.modifierId);
          break;
        case 'UPDATE_MODIFIER_PARAMS': {
          const targetMod = state.demo.modifiers.find((m) => m.id === action.modifierId);
          if (targetMod) {
            sharedBridgeClient.dispatchParameterChange({
              scope: 'modifier',
              objectId: targetMod.objectId,
              modifierId: targetMod.id,
              modifierType: targetMod.type,
              patch: action.patch,
            });
          }
          break;
        }
        case 'SET_ACTIVE_TOOL':
          sharedBridgeClient.dispatchCommand('tool.activate', action.toolId);
          break;
        case 'SET_TOOL_PARAM':
          sharedBridgeClient.dispatchParameterChange({
            scope: 'tool',
            toolId: action.toolId,
            key: action.key,
            value: action.value,
          });
          break;
        case 'SET_ACTIVE_BRUSH':
          sharedBridgeClient.dispatchCommand('brush.activate', action.brushId);
          break;
        case 'UPDATE_BRUSH': {
          const entries = Object.entries(action.patch);
          if (entries.length > 0) {
            const [key, value] = entries[0];
            sharedBridgeClient.dispatchParameterChange({
              scope: 'brush',
              key,
              value,
            });
          }
          break;
        }
        case 'SET_ACTIVE_APP':
          sharedBridgeClient.dispatchCommand('app.switchContext', action.appId);
          break;
        default:
          break;
      }
    },
    [state.demo.modifiers]
  );

  const activeLayout = useMemo(
    () =>
      state.layouts.find((l) => l.id === state.activeLayoutId) ?? state.layouts[0],
    [state.layouts, state.activeLayoutId]
  );

  const activeObject = useMemo(
    () =>
      state.demo.objects.find((o) => o.id === state.demo.activeObjectId) ?? null,
    [state.demo.objects, state.demo.activeObjectId]
  );

  const activeObjectModifiers = useMemo(() => {
    if (!activeObject) return [];
    const byId = new Map(state.demo.modifiers.map((m) => [m.id, m]));
    return activeObject.modifierIds
      .map((id) => byId.get(id))
      .filter((m): m is SceneModifier => Boolean(m));
  }, [activeObject, state.demo.modifiers]);

  const value = useMemo<CompanionContextValue>(
    () => ({
      state,
      remote,
      protocolHistory,
      bridge: sharedBridgeClient,
      dispatch,
      activeLayout,
      activeObject,
      activeObjectModifiers,
    }),
    [
      state,
      remote,
      protocolHistory,
      dispatch,
      activeLayout,
      activeObject,
      activeObjectModifiers,
    ]
  );

  return (
    <CompanionContext.Provider value={value}>{children}</CompanionContext.Provider>
  );
};

export function useCompanion(): CompanionContextValue {
  const ctx = useContext(CompanionContext);
  if (!ctx) {
    throw new Error('useCompanion debe utilizarse dentro de CompanionProvider.');
  }
  return ctx;
}
