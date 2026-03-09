import { useCallback } from 'react';
import { useEditorStore } from '../../../stores/editorStore';
import type { Layer } from '../../../types';

function NumberInput({
  label,
  value,
  onChange,
  min,
  max,
  step = 1,
}: {
  label: string;
  value: number;
  onChange: (v: number) => void;
  min?: number;
  max?: number;
  step?: number;
}) {
  return (
    <div className="flex items-center gap-2.5">
      <label className="text-xs text-[var(--text-secondary)] min-w-12 shrink-0 text-right tracking-wide">
        {label}
      </label>
      <input
        type="number"
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        min={min}
        max={max}
        step={step}
        className="w-full px-2.5 py-1.5 rounded-md bg-[var(--bg-primary)] border border-[var(--border)]
          text-sm text-[var(--text-primary)] outline-none focus:border-[var(--accent)] focus:ring-1 focus:ring-[var(--accent)]/30
          transition-all"
      />
    </div>
  );
}

function TextInput({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
}) {
  return (
    <div className="flex items-center gap-2.5">
      <label className="text-xs text-[var(--text-secondary)] min-w-12 shrink-0 text-right tracking-wide">
        {label}
      </label>
      <input
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full px-2.5 py-1.5 rounded-md bg-[var(--bg-primary)] border border-[var(--border)]
          text-sm text-[var(--text-primary)] outline-none focus:border-[var(--accent)] focus:ring-1 focus:ring-[var(--accent)]/30
          transition-all"
      />
    </div>
  );
}

export function PropPanel() {
  const layers = useEditorStore((s) => s.layers);
  const selectedLayerIds = useEditorStore((s) => s.selectedLayerIds);
  const updateLayer = useEditorStore((s) => s.updateLayer);
  const pushHistory = useEditorStore((s) => s.pushHistory);

  const selectedLayer =
    selectedLayerIds.length === 1 ? layers.find((l) => l.id === selectedLayerIds[0]) : null;

  const handleChange = useCallback(
    (field: keyof Layer, value: number | string | boolean) => {
      if (!selectedLayer) return;
      updateLayer(selectedLayer.id, { [field]: value } as Partial<Layer>);
    },
    [selectedLayer, updateLayer]
  );

  const handleBlur = useCallback(() => {
    pushHistory('Edit property');
  }, [pushHistory]);

  if (!selectedLayer) {
    return (
      <div className="flex flex-col h-full">
        <div className="px-3 py-2.5 border-b border-[var(--border)] bg-black/10">
          <h3 className="panel-title">
            属性
          </h3>
        </div>
        <div className="flex-1 flex items-center justify-center">
          <p className="text-sm text-[var(--text-secondary)]">
            {selectedLayerIds.length > 1 ? '已选择多个图层' : '选择一个图层以编辑属性'}
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full">
      <div className="px-3 py-2.5 border-b border-[var(--border)] bg-black/10">
        <h3 className="panel-title">
          属性
        </h3>
      </div>

      <div className="flex-1 overflow-y-auto px-3.5 py-3.5 space-y-5" onBlur={handleBlur}>
        {/* Name */}
        <div>
          <div className="text-xs text-[var(--text-secondary)] mb-2 font-semibold">名称 / 文件名</div>
          <TextInput
            label="名称"
            value={selectedLayer.name}
            onChange={(v) => {
              handleChange('name', v);
              handleChange('src', v + '.png');
            }}
          />
        </div>

        {/* Position */}
        <div>
          <div className="text-xs text-[var(--text-secondary)] mb-2 font-semibold">位置</div>
          <div className="grid grid-cols-2 gap-2">
            <NumberInput label="X" value={Math.round(selectedLayer.x)} onChange={(v) => handleChange('x', v)} />
            <NumberInput label="Y" value={Math.round(selectedLayer.y)} onChange={(v) => handleChange('y', v)} />
          </div>
        </div>

        {/* Size */}
        <div>
          <div className="text-xs text-[var(--text-secondary)] mb-2 font-semibold">尺寸</div>
          <div className="grid grid-cols-2 gap-2">
            <NumberInput label="W" value={Math.round(selectedLayer.w)} onChange={(v) => handleChange('w', v)} min={1} />
            <NumberInput label="H" value={Math.round(selectedLayer.h)} onChange={(v) => handleChange('h', v)} min={1} />
          </div>
        </div>

        {/* Rotation */}
        <div>
          <div className="text-xs text-[var(--text-secondary)] mb-2 font-semibold">旋转</div>
          <NumberInput
            label="角度"
            value={selectedLayer.rotation}
            onChange={(v) => handleChange('rotation', v)}
            min={-360}
            max={360}
          />
        </div>

        {/* Alpha */}
        <div>
          <div className="text-xs text-[var(--text-secondary)] mb-2 font-semibold">透明度</div>
          <NumberInput
            label="透明度"
            value={selectedLayer.alpha}
            onChange={(v) => handleChange('alpha', v)}
            min={0}
            max={255}
          />
          <div className="mt-2 px-14">
            <input
              type="range"
              min={0}
              max={255}
              value={selectedLayer.alpha}
              onChange={(e) => handleChange('alpha', Number(e.target.value))}
              className="w-full h-1 rounded-full appearance-none bg-[var(--border)] accent-[var(--accent)]"
            />
          </div>
        </div>

        {/* Alignment */}
        <div>
          <div className="text-xs text-[var(--text-secondary)] mb-2 font-semibold">对齐</div>
          <div className="flex gap-1">
            {(['left', 'center', 'right'] as const).map((a) => (
              <button
                key={a}
                className={`flex-1 px-2 py-1.5 rounded-md text-xs transition-colors
                  ${selectedLayer.align === a
                    ? 'bg-[var(--accent)] text-white'
                    : 'bg-[var(--bg-primary)] text-[var(--text-secondary)] hover:bg-[var(--bg-card)]'
                  }`}
                onClick={() => handleChange('align', a)}
              >
                {a === 'left' ? '左' : a === 'center' ? '中' : '右'}
              </button>
            ))}
          </div>
        </div>

        {/* Source file */}
        <div>
          <div className="text-xs text-[var(--text-secondary)] mb-2 font-semibold">图片源</div>
          <TextInput
            label="src"
            value={selectedLayer.src || ''}
            onChange={(v) => handleChange('src', v)}
          />
        </div>
      </div>
    </div>
  );
}
