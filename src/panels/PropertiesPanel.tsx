import React, {useEffect, useState} from 'react';
import {SelectControl, SliderControl, SwitchControl} from '../components';
import {DEMO_MATERIALS, estimateModifiedStats} from '../demo/demoScene';
import {useCompanion} from '../state';
import type {SceneObjectType, ShadingMode} from '../types';

const TYPE_NAME: Record<SceneObjectType, string> = {
  mesh: 'Malla poligonal',
  curve: 'Curva Bézier',
  light: 'Fuente de luz',
  camera: 'Cámara',
  empty: 'Objeto vacío (Empty)',
};

export const PropertiesPanel: React.FC = () => {
  const {state, dispatch, activeObject, activeObjectModifiers} = useCompanion();
  const [nameDraft, setNameDraft] = useState(activeObject?.name ?? '');

  useEffect(() => {
    setNameDraft(activeObject?.name ?? '');
  }, [activeObject?.id, activeObject?.name]);

  if (!activeObject) {
    return (
      <div className="flex h-full items-center justify-center p-6 text-center">
        <p className="text-xs text-[#93A198]">
          Selecciona un objeto para consultar y editar sus propiedades.
        </p>
      </div>
    );
  }

  const collection = state.demo.collections.find(
    (c) => c.id === activeObject.collectionId
  );
  const parentObj = activeObject.parentId
    ? state.demo.objects.find((o) => o.id === activeObject.parentId)
    : null;
  const evaluatedStats = estimateModifiedStats(activeObject, activeObjectModifiers);
  const props = activeObject.properties;

  const commitName = () => {
    const clean = nameDraft.trim();
    if (clean && clean !== activeObject.name) {
      dispatch({type: 'RENAME_OBJECT', objectId: activeObject.id, name: clean});
    } else {
      setNameDraft(activeObject.name);
    }
  };

  return (
    <div className="flex flex-col divide-y divide-[#222825]">
      {/* Object identity */}
      <div className="space-y-3 p-3">
        <div className="space-y-1.5">
          <label
            htmlFor="loopa-object-name"
            className="block text-xs text-[#93A198]"
          >
            Nombre del objeto
          </label>
          <input
            id="loopa-object-name"
            type="text"
            value={nameDraft}
            onChange={(e) => setNameDraft(e.target.value)}
            onBlur={commitName}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                commitName();
                e.currentTarget.blur();
              }
              if (e.key === 'Escape') {
                setNameDraft(activeObject.name);
                e.currentTarget.blur();
              }
            }}
            className="h-10 w-full rounded-md border border-[#262D2A] bg-[#101312] px-2.5 text-xs font-medium text-[#E6ECE8] focus:border-[#22C55E] focus:outline-none"
          />
        </div>

        <dl className="grid grid-cols-2 gap-x-3 gap-y-2 text-xs">
          <div>
            <dt className="text-[11px] text-[#66736B]">Tipo</dt>
            <dd className="text-[#D6DFDA] truncate">{TYPE_NAME[activeObject.type]}</dd>
          </div>
          <div>
            <dt className="text-[11px] text-[#66736B]">Colección</dt>
            <dd className="text-[#D6DFDA] truncate">{collection?.name ?? '—'}</dd>
          </div>
          <div>
            <dt className="text-[11px] text-[#66736B]">Objeto padre</dt>
            <dd className="text-[#D6DFDA] truncate">{parentObj?.name ?? 'Ninguno'}</dd>
          </div>
          <div>
            <dt className="text-[11px] text-[#66736B]">Modificadores</dt>
            <dd className="font-mono text-[#D6DFDA] tabular-nums">
              {activeObjectModifiers.filter((m) => m.enabledViewport).length} /{' '}
              {activeObjectModifiers.length} activos
            </dd>
          </div>
        </dl>
      </div>

      {/* Geometry stats (for mesh/curve) */}
      {activeObject.stats && evaluatedStats ? (
        <div className="space-y-2 p-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-[#D6DFDA]">
              Información de geometría
            </span>
            <span className="text-[10px] text-[#66736B]">Estimado DEMO</span>
          </div>
          <div className="grid grid-cols-3 gap-2 rounded-md border border-[#222825] bg-[#101312] p-2.5 text-center">
            <div>
              <div className="font-mono text-xs font-semibold text-[#E6ECE8] tabular-nums">
                {evaluatedStats.vertices.toLocaleString('es-ES')}
              </div>
              <div className="text-[10px] text-[#66736B]">Vértices</div>
            </div>
            <div className="border-x border-[#222825]">
              <div className="font-mono text-xs font-semibold text-[#E6ECE8] tabular-nums">
                {evaluatedStats.edges.toLocaleString('es-ES')}
              </div>
              <div className="text-[10px] text-[#66736B]">Aristas</div>
            </div>
            <div>
              <div className="font-mono text-xs font-semibold text-[#E6ECE8] tabular-nums">
                {evaluatedStats.faces.toLocaleString('es-ES')}
              </div>
              <div className="text-[10px] text-[#66736B]">Caras</div>
            </div>
          </div>
          {evaluatedStats.faces !== activeObject.stats.faces ? (
            <p className="text-[11px] text-[#66736B] font-mono tabular-nums">
              Base sin modificadores: {activeObject.stats.faces.toLocaleString('es-ES')} caras
            </p>
          ) : null}
        </div>
      ) : null}

      {/* Shading (mesh only) */}
      {activeObject.type === 'mesh' ? (
        <div className="space-y-3 p-3">
          <SelectControl<ShadingMode>
            label="Sombreado de superficie"
            variant="segmented"
            value={props.shading}
            options={[
              {value: 'smooth', label: 'Smooth'},
              {value: 'auto-smooth', label: 'Auto'},
              {value: 'flat', label: 'Flat'},
            ]}
            onChange={(shading) =>
              dispatch({
                type: 'UPDATE_OBJECT_PROPERTIES',
                objectId: activeObject.id,
                patch: {shading},
              })
            }
          />

          {props.shading === 'auto-smooth' ? (
            <SliderControl
              label="Ángulo Auto Smooth"
              value={props.autoSmoothAngle}
              min={5}
              max={90}
              step={1}
              unit="°"
              precision={0}
              onChange={(autoSmoothAngle) =>
                dispatch({
                  type: 'UPDATE_OBJECT_PROPERTIES',
                  objectId: activeObject.id,
                  patch: {autoSmoothAngle},
                })
              }
            />
          ) : null}
        </div>
      ) : null}

      {/* Material summary (mesh/curve) */}
      {activeObject.type === 'mesh' || activeObject.type === 'curve' ? (
        <div className="space-y-3 p-3">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-[#D6DFDA]">Material</span>
            <label className="inline-flex items-center gap-2 cursor-pointer text-[11px] font-mono text-[#93A198]">
              <span>{props.material.baseColor.toUpperCase()}</span>
              <input
                type="color"
                aria-label="Color base del material"
                value={props.material.baseColor}
                onChange={(e) =>
                  dispatch({
                    type: 'UPDATE_OBJECT_MATERIAL',
                    objectId: activeObject.id,
                    patch: {baseColor: e.target.value},
                  })
                }
                className="h-6 w-7 cursor-pointer rounded border border-[#353F3B] bg-transparent p-0"
              />
            </label>
          </div>

          <SelectControl
            variant="dropdown"
            value={props.material.id}
            options={DEMO_MATERIALS.map((m) => ({value: m.id, label: m.name}))}
            onChange={(materialId) =>
              dispatch({
                type: 'UPDATE_OBJECT_MATERIAL',
                objectId: activeObject.id,
                materialId,
              })
            }
          />

          <SliderControl
            label="Rugosidad (Roughness)"
            value={props.material.roughness}
            min={0}
            max={1}
            step={0.01}
            precision={2}
            onChange={(roughness) =>
              dispatch({
                type: 'UPDATE_OBJECT_MATERIAL',
                objectId: activeObject.id,
                patch: {roughness},
              })
            }
          />

          <SliderControl
            label="Metálico (Metallic)"
            value={props.material.metallic}
            min={0}
            max={1}
            step={0.01}
            precision={2}
            onChange={(metallic) =>
              dispatch({
                type: 'UPDATE_OBJECT_MATERIAL',
                objectId: activeObject.id,
                patch: {metallic},
              })
            }
          />
        </div>
      ) : null}

      {/* General display flags */}
      <div className="space-y-1 p-3">
        <div className="pb-1 text-xs font-medium text-[#D6DFDA]">
          Propiedades generales
        </div>
        <SwitchControl
          label="Mostrar wireframe"
          checked={props.showWireframe}
          onChange={(showWireframe) =>
            dispatch({
              type: 'UPDATE_OBJECT_PROPERTIES',
              objectId: activeObject.id,
              patch: {showWireframe},
            })
          }
          compact
        />
        <SwitchControl
          label="Mostrar nombre en visor"
          checked={props.showNameInViewport}
          onChange={(showNameInViewport) =>
            dispatch({
              type: 'UPDATE_OBJECT_PROPERTIES',
              objectId: activeObject.id,
              patch: {showNameInViewport},
            })
          }
          compact
        />
        <SwitchControl
          label="Mostrar ejes locales"
          checked={props.showAxes}
          onChange={(showAxes) =>
            dispatch({
              type: 'UPDATE_OBJECT_PROPERTIES',
              objectId: activeObject.id,
              patch: {showAxes},
            })
          }
          compact
        />
        <SwitchControl
          label="Proyectar sombras"
          checked={props.castShadows}
          onChange={(castShadows) =>
            dispatch({
              type: 'UPDATE_OBJECT_PROPERTIES',
              objectId: activeObject.id,
              patch: {castShadows},
            })
          }
          compact
        />
        <SwitchControl
          label="Bloquear transformación"
          description="Evita cambios accidentales en Transform"
          checked={props.lockTransform}
          onChange={(lockTransform) =>
            dispatch({
              type: 'UPDATE_OBJECT_PROPERTIES',
              objectId: activeObject.id,
              patch: {lockTransform},
            })
          }
          compact
        />
      </div>
    </div>
  );
};
