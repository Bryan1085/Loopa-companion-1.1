import React, {useMemo, useState} from 'react';
import {
  Box,
  Camera,
  ChevronDown,
  ChevronRight,
  Crosshair,
  Eye,
  EyeOff,
  Folder,
  FolderOpen,
  Layers,
  Lock,
  Plus,
  RotateCcw,
  Search,
  Spline,
  Sun,
  Unlock,
  X,
} from 'lucide-react';
import {useCompanion} from '../state';
import type {SceneObject, SceneObjectType} from '../types';

const TYPE_LABELS: Record<SceneObjectType, string> = {
  mesh: 'Malla',
  curve: 'Curva',
  light: 'Luz',
  camera: 'Cámara',
  empty: 'Empty',
};

const ObjectTypeIcon: React.FC<{type: SceneObjectType; active: boolean}> = ({
  type,
  active,
}) => {
  const color = active
    ? 'text-[#4ADE80]'
    : type === 'mesh'
      ? 'text-[#A7B5AC]'
      : type === 'light'
        ? 'text-[#FBBF24]'
        : type === 'camera'
          ? 'text-[#93C5FD]'
          : type === 'curve'
            ? 'text-[#6EE7B7]'
            : 'text-[#819087]';

  const cls = `h-3.5 w-3.5 shrink-0 ${color}`;
  switch (type) {
    case 'mesh':
      return <Box className={cls} />;
    case 'curve':
      return <Spline className={cls} />;
    case 'light':
      return <Sun className={cls} />;
    case 'camera':
      return <Camera className={cls} />;
    case 'empty':
      return <Crosshair className={cls} />;
  }
};

export const OutlinerPanel: React.FC = () => {
  const {state, dispatch} = useCompanion();
  const [query, setQuery] = useState('');
  const [multiSelectMode, setMultiSelectMode] = useState(false);
  const [addMenuOpen, setAddMenuOpen] = useState(false);

  const compact = state.preferences.density === 'compact';
  const rowHeight = compact ? 'min-h-[36px]' : 'min-h-[42px]';
  const normalizedQuery = query.trim().toLowerCase();

  const objectsByCollection = useMemo(() => {
    const map = new Map<string, SceneObject[]>();
    for (const col of state.demo.collections) {
      map.set(col.id, []);
    }
    for (const obj of state.demo.objects) {
      if (
        normalizedQuery &&
        !obj.name.toLowerCase().includes(normalizedQuery) &&
        !TYPE_LABELS[obj.type].toLowerCase().includes(normalizedQuery)
      ) {
        continue;
      }
      const list = map.get(obj.collectionId) ?? [];
      list.push(obj);
      map.set(obj.collectionId, list);
    }
    return map;
  }, [state.demo.collections, state.demo.objects, normalizedQuery]);

  const totalVisibleMatches = useMemo(() => {
    let sum = 0;
    objectsByCollection.forEach((arr) => {
      sum += arr.length;
    });
    return sum;
  }, [objectsByCollection]);

  const handleAdd = (objectType: SceneObjectType) => {
    dispatch({type: 'CREATE_DEMO_OBJECT', objectType});
    setAddMenuOpen(false);
  };

  return (
    <div className="flex h-full flex-col">
      {/* Toolbar strip inside Outliner */}
      <div className="flex flex-col gap-2 border-b border-[#222825] p-2.5">
        <div className="flex items-center gap-1.5">
          <div className="relative flex-1 min-w-0">
            <Search
              className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#66736B]"
              aria-hidden="true"
            />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Filtrar objetos..."
              aria-label="Filtrar objetos en Outliner"
              className="h-9 w-full rounded-md border border-[#262D2A] bg-[#101312] pl-8 pr-7 text-xs text-[#E6ECE8] placeholder:text-[#5B6760] focus:border-[#22C55E] focus:outline-none"
            />
            {query ? (
              <button
                type="button"
                onClick={() => setQuery('')}
                aria-label="Limpiar filtro"
                className="absolute right-1.5 top-1/2 -translate-y-1/2 flex h-6 w-6 items-center justify-center rounded text-[#66736B] hover:text-[#E6ECE8]"
              >
                <X className="h-3 w-3" />
              </button>
            ) : null}
          </div>

          <button
            type="button"
            onClick={() => setMultiSelectMode((v) => !v)}
            aria-pressed={multiSelectMode}
            title="Alternar selección múltiple táctil"
            className={`inline-flex h-9 shrink-0 items-center gap-1 rounded-md border px-2 text-[11px] font-medium whitespace-nowrap transition-colors ${
              multiSelectMode
                ? 'border-[#22C55E]/50 bg-[#22C55E]/16 text-[#4ADE80]'
                : 'border-[#262D2A] bg-[#101312] text-[#93A198] hover:text-[#E6ECE8]'
            }`}
          >
            <Layers className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Multi</span>
          </button>

          <div className="relative shrink-0">
            <button
              type="button"
              onClick={() => setAddMenuOpen((v) => !v)}
              aria-expanded={addMenuOpen}
              title="Añadir objeto de demostración"
              className="inline-flex h-9 w-9 items-center justify-center rounded-md border border-[#262D2A] bg-[#101312] text-[#E6ECE8] hover:border-[#22C55E]/50 hover:text-[#4ADE80] transition-colors"
            >
              <Plus className="h-4 w-4" />
            </button>
            {addMenuOpen ? (
              <div className="absolute right-0 top-10 z-30 w-40 rounded-lg border border-[#2B3330] bg-[#151917] p-1 shadow-xl">
                <div className="px-2 py-1 text-[10px] font-medium text-[#66736B]">
                  Nuevo objeto (DEMO)
                </div>
                {(['mesh', 'curve', 'empty', 'light', 'camera'] as SceneObjectType[]).map(
                  (t) => (
                    <button
                      key={t}
                      type="button"
                      onClick={() => handleAdd(t)}
                      className="flex h-9 w-full items-center gap-2 rounded-md px-2 text-xs text-[#D6DFDA] hover:bg-[#212825] hover:text-[#E6ECE8] text-left"
                    >
                      <ObjectTypeIcon type={t} active={false} />
                      <span>{TYPE_LABELS[t]}</span>
                    </button>
                  )
                )}
              </div>
            ) : null}
          </div>
        </div>

        {/* Scene descriptor line (clean unboxed text metadata) */}
        <div className="flex items-center justify-between gap-2 text-[11px] text-[#66736B]">
          <span className="truncate font-mono">{state.demo.sceneName}</span>
          <div className="flex items-center gap-2 shrink-0 tabular-nums">
            <span>{state.demo.selectedObjectIds.length} sel.</span>
            <span aria-hidden="true">·</span>
            <span>{state.demo.objects.length} obj.</span>
            {state.demo.deletedHistory.length > 0 ? (
              <button
                type="button"
                onClick={() => dispatch({type: 'UNDO_DELETE_OBJECT'})}
                className="inline-flex items-center gap-1 text-[#4ADE80] hover:underline"
              >
                <RotateCcw className="h-3 w-3" />
                Restaurar
              </button>
            ) : null}
          </div>
        </div>
      </div>

      {/* Hierarchy Tree */}
      <div className="loopa-scroll flex-1 overflow-y-auto px-1.5 py-1.5">
        {totalVisibleMatches === 0 ? (
          <div className="flex flex-col items-center justify-center px-4 py-10 text-center">
            <p className="text-xs text-[#93A198]">
              No hay objetos que coincidan con &ldquo;{query}&rdquo;.
            </p>
            <button
              type="button"
              onClick={() => setQuery('')}
              className="mt-2 text-xs font-medium text-[#4ADE80] hover:underline"
            >
              Mostrar todos
            </button>
          </div>
        ) : (
          <div className="space-y-1">
            {state.demo.collections.map((collection) => {
              const items = objectsByCollection.get(collection.id) ?? [];
              if (normalizedQuery && items.length === 0) return null;
              const isExpanded = normalizedQuery ? true : collection.expanded;

              // Sort so children render directly beneath their parent when in same collection
              const topLevel = items.filter(
                (o) => !o.parentId || !items.some((p) => p.id === o.parentId)
              );
              const renderRows = (list: SceneObject[], depth: number): React.ReactNode =>
                list.map((obj) => {
                  const children = items.filter((c) => c.parentId === obj.id);
                  const isActive = state.demo.activeObjectId === obj.id;
                  const isSelected = state.demo.selectedObjectIds.includes(obj.id);
                  const modCount = obj.modifierIds.length;
                  const effectivelyHidden = !collection.visible || !obj.visible;

                  return (
                    <React.Fragment key={obj.id}>
                      <div
                        className={`group flex items-center gap-1 rounded-md pr-1 transition-colors ${rowHeight} ${
                          isActive
                            ? 'bg-[#22C55E]/15 text-[#F4FAF6]'
                            : isSelected
                              ? 'bg-[#22C55E]/8 text-[#E6ECE8]'
                              : 'text-[#C6D1CA] hover:bg-[#1C211F]'
                        } ${effectivelyHidden ? 'opacity-50' : ''}`}
                      >
                        <button
                          type="button"
                          onClick={(e) =>
                            dispatch({
                              type: 'SELECT_OBJECT',
                              objectId: obj.id,
                              multi: multiSelectMode || e.ctrlKey || e.metaKey || e.shiftKey,
                            })
                          }
                          disabled={!obj.selectable && !isActive}
                          className={`flex min-w-0 flex-1 items-center gap-2 h-full py-1.5 text-left focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#22C55E] rounded-l-md ${
                            depth === 0 ? 'pl-6' : 'pl-11'
                          } ${!obj.selectable && !isActive ? 'cursor-not-allowed' : 'cursor-pointer'}`}
                        >
                          <ObjectTypeIcon type={obj.type} active={isActive} />
                          <span
                            className={`truncate text-xs ${
                              isActive ? 'font-semibold text-[#F4FAF6]' : 'font-normal'
                            }`}
                          >
                            {obj.name}
                          </span>
                          {isActive ? (
                            <span className="shrink-0 text-[10px] font-medium text-[#4ADE80]">
                              Activo
                            </span>
                          ) : null}
                          {modCount > 0 ? (
                            <span className="ml-auto shrink-0 font-mono text-[10px] text-[#66736B] tabular-nums pr-1">
                              {modCount}M
                            </span>
                          ) : null}
                        </button>

                        <button
                          type="button"
                          onClick={() =>
                            dispatch({type: 'TOGGLE_OBJECT_SELECTABLE', objectId: obj.id})
                          }
                          title={obj.selectable ? 'Bloquear selección' : 'Permitir selección'}
                          aria-label={
                            obj.selectable
                              ? `Bloquear selección de ${obj.name}`
                              : `Desbloquear selección de ${obj.name}`
                          }
                          className={`flex h-8 w-8 shrink-0 items-center justify-center rounded transition-colors ${
                            obj.selectable
                              ? 'text-[#55615A] hover:bg-[#242B28] hover:text-[#E6ECE8]'
                              : 'text-[#FBBF24] hover:bg-[#242B28]'
                          }`}
                        >
                          {obj.selectable ? (
                            <Unlock className="h-3.5 w-3.5" />
                          ) : (
                            <Lock className="h-3.5 w-3.5" />
                          )}
                        </button>

                        <button
                          type="button"
                          onClick={() =>
                            dispatch({type: 'TOGGLE_OBJECT_VISIBILITY', objectId: obj.id})
                          }
                          title={obj.visible ? 'Ocultar en visor' : 'Mostrar en visor'}
                          aria-label={
                            obj.visible
                              ? `Ocultar ${obj.name}`
                              : `Mostrar ${obj.name}`
                          }
                          className={`flex h-8 w-8 shrink-0 items-center justify-center rounded transition-colors ${
                            obj.visible
                              ? 'text-[#8D9B92] hover:bg-[#242B28] hover:text-[#E6ECE8]'
                              : 'text-[#55615A] hover:bg-[#242B28] hover:text-[#E6ECE8]'
                          }`}
                        >
                          {obj.visible ? (
                            <Eye className="h-3.5 w-3.5" />
                          ) : (
                            <EyeOff className="h-3.5 w-3.5" />
                          )}
                        </button>
                      </div>
                      {children.length > 0 ? renderRows(children, depth + 1) : null}
                    </React.Fragment>
                  );
                });

              return (
                <div key={collection.id} className="space-y-0.5">
                  <div
                    className={`flex items-center justify-between gap-1 rounded-md px-1 hover:bg-[#1B201E] transition-colors ${
                      compact ? 'h-8' : 'h-9'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() =>
                        dispatch({
                          type: 'TOGGLE_COLLECTION_EXPANDED',
                          collectionId: collection.id,
                        })
                      }
                      className="flex min-w-0 flex-1 items-center gap-1.5 h-full text-left focus-visible:outline-none"
                    >
                      {isExpanded ? (
                        <ChevronDown className="h-3.5 w-3.5 shrink-0 text-[#66736B]" />
                      ) : (
                        <ChevronRight className="h-3.5 w-3.5 shrink-0 text-[#66736B]" />
                      )}
                      {isExpanded ? (
                        <FolderOpen className="h-3.5 w-3.5 shrink-0 text-[#7A887F]" />
                      ) : (
                        <Folder className="h-3.5 w-3.5 shrink-0 text-[#7A887F]" />
                      )}
                      <span className="truncate text-xs font-medium text-[#D6DFDA]">
                        {collection.name}
                      </span>
                      <span className="font-mono text-[10px] text-[#66736B] tabular-nums">
                        {items.length}
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        dispatch({
                          type: 'TOGGLE_COLLECTION_VISIBLE',
                          collectionId: collection.id,
                        })
                      }
                      title={
                        collection.visible
                          ? 'Ocultar colección'
                          : 'Mostrar colección'
                      }
                      aria-label={`Visibilidad de colección ${collection.name}`}
                      className={`flex h-8 w-8 shrink-0 items-center justify-center rounded transition-colors ${
                        collection.visible
                          ? 'text-[#7A887F] hover:text-[#E6ECE8]'
                          : 'text-[#4F5B54] hover:text-[#E6ECE8]'
                      }`}
                    >
                      {collection.visible ? (
                        <Eye className="h-3.5 w-3.5" />
                      ) : (
                        <EyeOff className="h-3.5 w-3.5" />
                      )}
                    </button>
                  </div>

                  {isExpanded ? (
                    <div className="space-y-0.5">{renderRows(topLevel, 0)}</div>
                  ) : null}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
