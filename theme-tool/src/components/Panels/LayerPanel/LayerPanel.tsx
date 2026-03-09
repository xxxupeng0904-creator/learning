import { useEditorStore } from '../../../stores/editorStore';
import { Eye, EyeOff, Lock, Unlock, Trash2, Image, Type, Clock } from 'lucide-react';
import type { Layer } from '../../../types';

function LayerIcon({ type }: { type: Layer['type'] }) {
  switch (type) {
    case 'text':
      return <Type className="w-4 h-4" />;
    case 'datetime':
      return <Clock className="w-4 h-4" />;
    default:
      return <Image className="w-4 h-4" />;
  }
}

export function LayerPanel() {
  const layers = useEditorStore((s) => s.layers);
  const selectedLayerIds = useEditorStore((s) => s.selectedLayerIds);
  const selectLayer = useEditorStore((s) => s.selectLayer);
  const updateLayer = useEditorStore((s) => s.updateLayer);
  const removeLayer = useEditorStore((s) => s.removeLayer);
  const pushHistory = useEditorStore((s) => s.pushHistory);

  // Show layers in reverse z-order (top layer first)
  const sortedLayers = [...layers].sort((a, b) => b.zIndex - a.zIndex);

  const getThumbnail = (layer: Layer): string | null => {
    if (layer.imageUrl) return layer.imageUrl;
    if (layer.imageElement instanceof HTMLCanvasElement) {
      try {
        return layer.imageElement.toDataURL('image/png');
      } catch {
        return null;
      }
    }
    return null;
  };

  return (
    <div className="flex flex-col h-full">
      <div className="px-3 py-2.5 border-b border-[var(--border)] flex items-center justify-between bg-black/10">
        <h3 className="panel-title">
          图层
        </h3>
        <span className="text-xs text-[var(--text-secondary)] px-2 py-0.5 rounded bg-white/5">{layers.length}</span>
      </div>

      <div className="flex-1 overflow-y-auto">
        {sortedLayers.map((layer) => {
          const isSelected = selectedLayerIds.includes(layer.id);
          const thumbnail = getThumbnail(layer);

          return (
            <div
              key={layer.id}
              className={`
                flex items-center gap-2.5 px-3 py-2.5 cursor-pointer
                border-b border-[var(--border)]/50
                transition-colors duration-100
                ${isSelected
                  ? 'bg-[var(--accent)]/15 border-l-2 border-l-[var(--accent)]'
                  : 'hover:bg-[var(--bg-card)]/50 border-l-2 border-l-transparent'
                }
              `}
              onClick={(e) => selectLayer(layer.id, e.shiftKey)}
            >
              {/* Thumbnail */}
              <div className="w-9 h-9 rounded-md bg-[var(--bg-primary)] border border-[var(--border)] overflow-hidden shrink-0 flex items-center justify-center">
                {thumbnail ? (
                  <img
                    src={thumbnail}
                    alt={layer.name}
                    className="w-full h-full object-contain"
                  />
                ) : (
                  <LayerIcon type={layer.type} />
                )}
              </div>

              {/* Name */}
              <div className="flex-1 min-w-0">
                <p className="text-sm text-[var(--text-primary)] truncate">{layer.name}</p>
                <p className="text-xs text-[var(--text-secondary)]">
                  {Math.round(layer.x)}, {Math.round(layer.y)} · {Math.round(layer.w)}×{Math.round(layer.h)}
                </p>
              </div>

              {/* Controls */}
              <div className="flex items-center gap-0.5 shrink-0">
                <button
                  className="p-1.5 rounded hover:bg-white/10 text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                  onClick={(e) => {
                    e.stopPropagation();
                    updateLayer(layer.id, { visible: !layer.visible });
                    pushHistory(layer.visible ? 'Hide layer' : 'Show layer');
                  }}
                  title={layer.visible ? '隐藏' : '显示'}
                >
                  {layer.visible ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5 text-[var(--text-secondary)]/50" />}
                </button>
                <button
                  className="p-1.5 rounded hover:bg-white/10 text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                  onClick={(e) => {
                    e.stopPropagation();
                    updateLayer(layer.id, { locked: !layer.locked });
                    pushHistory(layer.locked ? 'Unlock layer' : 'Lock layer');
                  }}
                  title={layer.locked ? '解锁' : '锁定'}
                >
                  {layer.locked ? <Lock className="w-3.5 h-3.5 text-amber-400" /> : <Unlock className="w-3.5 h-3.5" />}
                </button>
                <button
                  className="p-1.5 rounded hover:bg-red-500/20 text-[var(--text-secondary)] hover:text-red-400"
                  onClick={(e) => {
                    e.stopPropagation();
                    removeLayer(layer.id);
                    pushHistory('Delete layer');
                  }}
                  title="删除"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          );
        })}

        {layers.length === 0 && (
          <div className="flex items-center justify-center h-24 text-sm text-[var(--text-secondary)]">
            暂无图层
          </div>
        )}
      </div>
    </div>
  );
}
