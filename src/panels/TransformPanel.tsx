import React from 'react';
import {Link2, Link2Off, Lock, RotateCcw, SlidersHorizontal} from 'lucide-react';
import {NumericScrubber, SliderControl} from '../components';
import {useCompanion} from '../state';
import type {AxisKey} from '../styles/tokens';

const AXES: AxisKey[] = ['x', 'y', 'z'];

export const TransformPanel: React.FC = () => {
  const {state, dispatch, activeObject} = useCompanion();
  const showSliders = state.preferences.showTransformSliders;
  const compact = state.preferences.density === 'compact';

  if (!activeObject) {
    return (
      <div className="flex h-full items-center justify-center p-6 text-center">
        <p className="text-xs text-[#93A198]">
          Selecciona un objeto para editar su transformación.
        </p>
      </div>
    );
  }

  const locked = activeObject.properties.lockTransform;
  const {position, rotation, scale, uniformScaleLocked} = activeObject.transform;
  const dimensions = {
    x: Number((activeObject.baseDimensions.x * Math.abs(scale.x)).toFixed(3)),
    y: Number((activeObject.baseDimensions.y * Math.abs(scale.y)).toFixed(3)),
    z: Number((activeObject.baseDimensions.z * Math.abs(scale.z)).toFixed(3)),
  };

  const handleScaleChange = (axis: AxisKey, next: number) => {
    const safeNext = Math.max(0.01, next);
    if (uniformScaleLocked) {
      const prev = Math.max(0.01, scale[axis]);
      const ratio = safeNext / prev;
      dispatch({
        type: 'UPDATE_TRANSFORM',
        objectId: activeObject.id,
        field: 'scale',
        value: {
          x: Number(Math.max(0.01, scale.x * ratio).toFixed(3)),
          y: Number(Math.max(0.01, scale.y * ratio).toFixed(3)),
          z: Number(Math.max(0.01, scale.z * ratio).toFixed(3)),
        },
      });
    } else {
      dispatch({
        type: 'UPDATE_TRANSFORM',
        objectId: activeObject.id,
        field: 'scale',
        value: {...scale, [axis]: safeNext},
      });
    }
  };

  const handleDimensionChange = (axis: AxisKey, nextDim: number) => {
    const safeDim = Math.max(0.005, nextDim);
    if (uniformScaleLocked) {
      const prevDim = Math.max(0.005, dimensions[axis]);
      const ratio = safeDim / prevDim;
      dispatch({
        type: 'UPDATE_DIMENSIONS',
        objectId: activeObject.id,
        value: {
          x: dimensions.x * ratio,
          y: dimensions.y * ratio,
          z: dimensions.z * ratio,
        },
      });
    } else {
      dispatch({
        type: 'UPDATE_DIMENSIONS',
        objectId: activeObject.id,
        value: {...dimensions, [axis]: safeDim},
      });
    }
  };

  return (
    <div className="flex flex-col divide-y divide-[#222825]">
      {/* Object context strip */}
      <div className="flex items-center justify-between gap-2 px-3 py-2.5">
        <div className="min-w-0">
          <div className="truncate text-xs font-medium text-[#E6ECE8]">
            {activeObject.name}
          </div>
          <div className="text-[11px] text-[#66736B]">
            Arrastra un valor o toca para editar · DEMO
          </div>
        </div>
        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={() =>
              dispatch({
                type: 'UPDATE_PREFERENCES',
                patch: {showTransformSliders: !showSliders},
              })
            }
            aria-pressed={showSliders}
            title="Mostrar u ocultar deslizadores finos"
            className={`flex h-8 w-8 items-center justify-center rounded-md border transition-colors ${
              showSliders
                ? 'border-[#22C55E]/50 bg-[#22C55E]/15 text-[#4ADE80]'
                : 'border-[#262D2A] bg-[#101312] text-[#93A198] hover:text-[#E6ECE8]'
            }`}
          >
            <SlidersHorizontal className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            disabled={locked}
            onClick={() =>
              dispatch({type: 'RESET_TRANSFORM', objectId: activeObject.id})
            }
            title="Restablecer toda la transformación"
            className="inline-flex h-8 items-center gap-1 rounded-md border border-[#262D2A] bg-[#101312] px-2 text-[11px] font-medium text-[#93A198] hover:text-[#E6ECE8] disabled:opacity-35 transition-colors whitespace-nowrap"
          >
            <RotateCcw className="h-3 w-3" />
            <span>Reset</span>
          </button>
        </div>
      </div>

      {locked ? (
        <div className="flex items-center justify-between gap-2 bg-[#1A1710] px-3 py-2 text-xs text-[#FBBF24]">
          <span className="inline-flex items-center gap-1.5">
            <Lock className="h-3.5 w-3.5 shrink-0" />
            Transformación bloqueada
          </span>
          <button
            type="button"
            onClick={() =>
              dispatch({
                type: 'UPDATE_OBJECT_PROPERTIES',
                objectId: activeObject.id,
                patch: {lockTransform: false},
              })
            }
            className="font-medium underline"
          >
            Desbloquear
          </button>
        </div>
      ) : null}

      {/* Position */}
      <div className="space-y-2 p-3">
        <div className="flex items-center justify-between">
          <span className="text-xs font-medium text-[#D6DFDA]">Posición</span>
          <button
            type="button"
            disabled={locked}
            onClick={() =>
              dispatch({
                type: 'RESET_TRANSFORM',
                objectId: activeObject.id,
                field: 'position',
              })
            }
            className="text-[11px] text-[#66736B] hover:text-[#E6ECE8] disabled:opacity-35"
          >
            Cero
          </button>
        </div>
        <div className="space-y-1.5">
          {AXES.map((axis) =>
            showSliders ? (
              <SliderControl
                key={`pos-${axis}`}
                label={`Posición ${axis.toUpperCase()}`}
                value={position[axis]}
                min={-10}
                max={10}
                step={0.05}
                unit="m"
                precision={2}
                disabled={locked}
                accentColor={
                  axis === 'x' ? '#EF4444' : axis === 'y' ? '#22C55E' : '#3B82F6'
                }
                onChange={(v) =>
                  dispatch({
                    type: 'UPDATE_TRANSFORM',
                    objectId: activeObject.id,
                    field: 'position',
                    value: {...position, [axis]: v},
                  })
                }
              />
            ) : (
              <NumericScrubber
                key={`pos-${axis}`}
                axis={axis}
                value={position[axis]}
                step={0.05}
                unit="m"
                precision={3}
                compact={compact}
                disabled={locked}
                ariaLabel={`Posición ${axis.toUpperCase()}`}
                onChange={(v) =>
                  dispatch({
                    type: 'UPDATE_TRANSFORM',
                    objectId: activeObject.id,
                    field: 'position',
                    value: {...position, [axis]: v},
                  })
                }
              />
            )
          )}
        </div>
      </div>

      {/* Rotation */}
      <div className="space-y-2 p-3">
        <div className="flex items-center justify-between">
          <span className="text-xs font-medium text-[#D6DFDA]">Rotación</span>
          <button
            type="button"
            disabled={locked}
            onClick={() =>
              dispatch({
                type: 'RESET_TRANSFORM',
                objectId: activeObject.id,
                field: 'rotation',
              })
            }
            className="text-[11px] text-[#66736B] hover:text-[#E6ECE8] disabled:opacity-35"
          >
            Cero
          </button>
        </div>
        <div className="space-y-1.5">
          {AXES.map((axis) =>
            showSliders ? (
              <SliderControl
                key={`rot-${axis}`}
                label={`Rotación ${axis.toUpperCase()}`}
                value={rotation[axis]}
                min={-180}
                max={180}
                step={1}
                unit="°"
                precision={1}
                disabled={locked}
                accentColor={
                  axis === 'x' ? '#EF4444' : axis === 'y' ? '#22C55E' : '#3B82F6'
                }
                onChange={(v) =>
                  dispatch({
                    type: 'UPDATE_TRANSFORM',
                    objectId: activeObject.id,
                    field: 'rotation',
                    value: {...rotation, [axis]: v},
                  })
                }
              />
            ) : (
              <NumericScrubber
                key={`rot-${axis}`}
                axis={axis}
                value={rotation[axis]}
                step={1}
                unit="°"
                precision={1}
                compact={compact}
                disabled={locked}
                ariaLabel={`Rotación ${axis.toUpperCase()}`}
                onChange={(v) =>
                  dispatch({
                    type: 'UPDATE_TRANSFORM',
                    objectId: activeObject.id,
                    field: 'rotation',
                    value: {...rotation, [axis]: v},
                  })
                }
              />
            )
          )}
        </div>
      </div>

      {/* Scale */}
      <div className="space-y-2 p-3">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-medium text-[#D6DFDA]">Escala</span>
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() =>
                dispatch({type: 'TOGGLE_UNIFORM_SCALE', objectId: activeObject.id})
              }
              aria-pressed={uniformScaleLocked}
              className={`inline-flex items-center gap-1 text-[11px] font-medium transition-colors ${
                uniformScaleLocked ? 'text-[#4ADE80]' : 'text-[#66736B] hover:text-[#E6ECE8]'
              }`}
            >
              {uniformScaleLocked ? (
                <Link2 className="h-3 w-3" />
              ) : (
                <Link2Off className="h-3 w-3" />
              )}
              <span>{uniformScaleLocked ? 'Uniforme' : 'Libre'}</span>
            </button>
            <button
              type="button"
              disabled={locked}
              onClick={() =>
                dispatch({
                  type: 'RESET_TRANSFORM',
                  objectId: activeObject.id,
                  field: 'scale',
                })
              }
              className="text-[11px] text-[#66736B] hover:text-[#E6ECE8] disabled:opacity-35"
            >
              1.0
            </button>
          </div>
        </div>
        <div className="space-y-1.5">
          {AXES.map((axis) =>
            showSliders ? (
              <SliderControl
                key={`scl-${axis}`}
                label={`Escala ${axis.toUpperCase()}`}
                value={scale[axis]}
                min={0.05}
                max={4}
                step={0.05}
                unit="x"
                precision={2}
                disabled={locked}
                accentColor={
                  axis === 'x' ? '#EF4444' : axis === 'y' ? '#22C55E' : '#3B82F6'
                }
                onChange={(v) => handleScaleChange(axis, v)}
              />
            ) : (
              <NumericScrubber
                key={`scl-${axis}`}
                axis={axis}
                value={scale[axis]}
                min={0.01}
                step={0.05}
                unit="x"
                precision={3}
                compact={compact}
                disabled={locked}
                ariaLabel={`Escala ${axis.toUpperCase()}`}
                onChange={(v) => handleScaleChange(axis, v)}
              />
            )
          )}
        </div>
      </div>

      {/* Live Dimensions */}
      <div className="space-y-2 p-3">
        <div className="flex items-center justify-between">
          <span className="text-xs font-medium text-[#D6DFDA]">Dimensiones</span>
          <span className="font-mono text-[10px] text-[#66736B]">metros</span>
        </div>
        <div className="space-y-1.5">
          {AXES.map((axis) => (
            <NumericScrubber
              key={`dim-${axis}`}
              axis={axis}
              value={dimensions[axis]}
              min={0.005}
              step={0.02}
              unit="m"
              precision={3}
              compact={compact}
              disabled={locked}
              ariaLabel={`Dimensión ${axis.toUpperCase()}`}
              onChange={(v) => handleDimensionChange(axis, v)}
            />
          ))}
        </div>
      </div>
    </div>
  );
};
