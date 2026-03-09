import { useCallback } from 'react';
import { useEditorStore } from '../../../stores/editorStore';
import { EASE_TYPES } from '../../../utils/animation';
import type { AnimationType, EaseType, KeyFrame } from '../../../types';
import {
  Plus, Trash2, Play, Pause, RotateCcw,
  Sparkles, Move, RotateCw, Maximize2, Eye
} from 'lucide-react';

const ANIMATION_TYPES: { type: AnimationType; label: string; icon: typeof Sparkles }[] = [
  { type: 'AlphaAnimation', label: '透明度', icon: Eye },
  { type: 'PositionAnimation', label: '位移', icon: Move },
  { type: 'RotationAnimation', label: '旋转', icon: RotateCw },
  { type: 'ScaleAnimation', label: '缩放', icon: Maximize2 },
];

function KeyframeRow({
  kf,
  animType,
  onUpdate,
  onRemove,
}: {
  kf: KeyFrame;
  animType: AnimationType;
  onUpdate: (updates: Partial<KeyFrame>) => void;
  onRemove: () => void;
}) {
  return (
    <div className="flex items-center gap-2 py-2">
      {/* Time */}
      <div className="flex items-center gap-1">
        <span className="text-xs text-[var(--text-secondary)] w-7">ms</span>
        <input
          type="number"
          value={kf.time}
          onChange={(e) => onUpdate({ time: Number(e.target.value) })}
          className="w-20 px-2 py-1 rounded-md bg-[var(--bg-primary)] border border-[var(--border)]
            text-xs text-[var(--text-primary)] outline-none focus:border-[var(--accent)] focus:ring-1 focus:ring-[var(--accent)]/30"
          min={0}
          step={100}
        />
      </div>

      {/* Value(s) */}
      {animType === 'PositionAnimation' ? (
        <>
          <input
            type="number"
            value={kf.x ?? 0}
            onChange={(e) => onUpdate({ x: Number(e.target.value) })}
            placeholder="x"
            className="w-16 px-2 py-1 rounded-md bg-[var(--bg-primary)] border border-[var(--border)]
              text-xs text-[var(--text-primary)] outline-none focus:border-[var(--accent)] focus:ring-1 focus:ring-[var(--accent)]/30"
          />
          <input
            type="number"
            value={kf.y ?? 0}
            onChange={(e) => onUpdate({ y: Number(e.target.value) })}
            placeholder="y"
            className="w-16 px-2 py-1 rounded-md bg-[var(--bg-primary)] border border-[var(--border)]
              text-xs text-[var(--text-primary)] outline-none focus:border-[var(--accent)] focus:ring-1 focus:ring-[var(--accent)]/30"
          />
        </>
      ) : (
        <input
          type="number"
          value={kf.value ?? 0}
          onChange={(e) => onUpdate({ value: Number(e.target.value) })}
          className="w-20 px-2 py-1 rounded-md bg-[var(--bg-primary)] border border-[var(--border)]
            text-xs text-[var(--text-primary)] outline-none focus:border-[var(--accent)] focus:ring-1 focus:ring-[var(--accent)]/30"
          step={animType === 'AlphaAnimation' ? 1 : animType === 'ScaleAnimation' ? 0.1 : 1}
          min={animType === 'AlphaAnimation' ? 0 : undefined}
          max={animType === 'AlphaAnimation' ? 255 : undefined}
        />
      )}

      {/* Ease */}
      <select
        value={kf.easeType || 'Linear'}
        onChange={(e) => onUpdate({ easeType: e.target.value as EaseType })}
        className="w-28 px-1.5 py-1 rounded-md bg-[var(--bg-primary)] border border-[var(--border)]
          text-[10px] text-[var(--text-primary)] outline-none focus:border-[var(--accent)] focus:ring-1 focus:ring-[var(--accent)]/30"
      >
        {EASE_TYPES.map((et) => (
          <option key={et} value={et}>{et}</option>
        ))}
      </select>

      <button
        onClick={onRemove}
        className="p-0.5 rounded hover:bg-red-500/20 text-[var(--text-secondary)] hover:text-red-400"
      >
        <Trash2 className="w-3 h-3" />
      </button>
    </div>
  );
}

export function AnimPanel() {
  const layers = useEditorStore((s) => s.layers);
  const animations = useEditorStore((s) => s.animations);
  const selectedLayerIds = useEditorStore((s) => s.selectedLayerIds);
  const addAnimation = useEditorStore((s) => s.addAnimation);
  const removeAnimation = useEditorStore((s) => s.removeAnimation);
  const updateAnimation = useEditorStore((s) => s.updateAnimation);
  const addKeyframe = useEditorStore((s) => s.addKeyframe);
  const updateKeyframe = useEditorStore((s) => s.updateKeyframe);
  const removeKeyframe = useEditorStore((s) => s.removeKeyframe);
  const isPlaying = useEditorStore((s) => s.isPlaying);
  const setIsPlaying = useEditorStore((s) => s.setIsPlaying);
  const setPlaybackTime = useEditorStore((s) => s.setPlaybackTime);
  const pushHistory = useEditorStore((s) => s.pushHistory);

  const selectedLayer =
    selectedLayerIds.length === 1 ? layers.find((l) => l.id === selectedLayerIds[0]) : null;

  const layerAnimations = selectedLayer
    ? animations.filter((a) => a.layerId === selectedLayer.id)
    : [];

  const handleAddAnimation = useCallback(
    (type: AnimationType) => {
      if (!selectedLayer) return;
      addAnimation(selectedLayer.id, type);
      pushHistory('Add animation');
    },
    [selectedLayer, addAnimation, pushHistory]
  );

  const handleTogglePlay = useCallback(() => {
    if (isPlaying) {
      setIsPlaying(false);
    } else {
      setPlaybackTime(0);
      setIsPlaying(true);
    }
  }, [isPlaying, setIsPlaying, setPlaybackTime]);

  const handleReset = useCallback(() => {
    setIsPlaying(false);
    setPlaybackTime(0);
  }, [setIsPlaying, setPlaybackTime]);

  return (
    <div className="flex flex-col h-full">
      <div className="px-3 py-2.5 border-b border-[var(--border)] flex items-center justify-between bg-black/10">
        <h3 className="panel-title">
          动画
        </h3>
        <div className="flex items-center gap-1">
          <button
            onClick={handleTogglePlay}
            className="p-1.5 rounded-md hover:bg-[var(--accent)]/20 text-[var(--accent)]"
            title={isPlaying ? '暂停' : '播放'}
          >
            {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
          </button>
          <button
            onClick={handleReset}
            className="p-1.5 rounded-md hover:bg-white/10 text-[var(--text-secondary)]"
            title="重置"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto px-3.5 py-3">
        {!selectedLayer ? (
          <div className="flex items-center justify-center h-24 text-sm text-[var(--text-secondary)]">
            选择一个图层以添加动画
          </div>
        ) : (
          <>
            {/* Add animation buttons */}
            <div className="grid grid-cols-2 gap-2 mb-4">
              {ANIMATION_TYPES.map(({ type, label, icon: Icon }) => {
                const exists = layerAnimations.some((a) => a.type === type);
                return (
                  <button
                    key={type}
                    onClick={() => handleAddAnimation(type)}
                    disabled={exists}
                    className={`flex items-center gap-2 px-2.5 py-2 rounded-md text-xs transition-all
                      ${exists
                        ? 'bg-[var(--accent)]/12 text-[var(--accent)] cursor-default shadow-[inset_0_0_0_1px_rgba(109,124,255,0.35)]'
                        : 'bg-[var(--bg-primary)] text-[var(--text-secondary)] hover:bg-[var(--bg-card)] hover:text-[var(--text-primary)]'
                      }`}
                  >
                    <Icon className="w-3 h-3" />
                    {label}
                    {exists && <span className="text-[8px]">✓</span>}
                  </button>
                );
              })}
            </div>

            {/* Animation list */}
            {layerAnimations.map((anim) => (
              <div
                key={anim.id}
                className="mb-3 rounded-xl border border-[var(--border)] bg-[var(--bg-primary)]/45 overflow-hidden"
              >
                {/* Animation header */}
                <div className="flex items-center justify-between px-2.5 py-1.5 bg-[var(--bg-card)]/50">
                  <span className="text-xs font-semibold text-[var(--text-primary)]">
                    {ANIMATION_TYPES.find((t) => t.type === anim.type)?.label || anim.type}
                  </span>
                  <div className="flex items-center gap-2">
                    <label className="flex items-center gap-1 text-[10px] text-[var(--text-secondary)]">
                      <input
                        type="checkbox"
                        checked={anim.loop}
                        onChange={(e) => {
                          updateAnimation(anim.id, { loop: e.target.checked });
                          pushHistory('Toggle loop');
                        }}
                        className="accent-[var(--accent)] w-3 h-3"
                      />
                      循环
                    </label>
                    <label className="flex items-center gap-1 text-[10px] text-[var(--text-secondary)]">
                      <input
                        type="checkbox"
                        checked={anim.initPause}
                        onChange={(e) => {
                          updateAnimation(anim.id, { initPause: e.target.checked });
                          pushHistory('Toggle initPause');
                        }}
                        className="accent-[var(--accent)] w-3 h-3"
                      />
                      暂停
                    </label>
                    <button
                      onClick={() => {
                        removeAnimation(anim.id);
                        pushHistory('Remove animation');
                      }}
                      className="p-0.5 rounded hover:bg-red-500/20 text-[var(--text-secondary)] hover:text-red-400"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </div>
                </div>

                {/* Keyframes */}
                <div className="px-2.5 py-1.5">
                  {anim.keyframes.map((kf) => (
                    <KeyframeRow
                      key={kf.id}
                      kf={kf}
                      animType={anim.type}
                      onUpdate={(updates) => {
                        updateKeyframe(anim.id, kf.id, updates);
                      }}
                      onRemove={() => {
                        removeKeyframe(anim.id, kf.id);
                        pushHistory('Remove keyframe');
                      }}
                    />
                  ))}

                  <button
                    onClick={() => {
                      const lastKf = anim.keyframes[anim.keyframes.length - 1];
                      const newTime = (lastKf?.time ?? 0) + 500;
                      addKeyframe(anim.id, {
                        time: newTime,
                        value: lastKf?.value ?? 0,
                        x: lastKf?.x,
                        y: lastKf?.y,
                      });
                      pushHistory('Add keyframe');
                    }}
                    className="flex items-center gap-1 mt-1 px-2.5 py-1 rounded-md text-[10px] 
                      text-[var(--accent)] hover:bg-[var(--accent)]/10 transition-colors"
                  >
                    <Plus className="w-3 h-3" />
                    添加关键帧
                  </button>
                </div>
              </div>
            ))}
          </>
        )}
      </div>
    </div>
  );
}
