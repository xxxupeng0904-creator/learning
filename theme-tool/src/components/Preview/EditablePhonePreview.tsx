import React, { useRef, useEffect, useCallback } from 'react';
import { Stage, Layer as KonvaLayer, Image as KonvaImage, Rect, Transformer, Text as KonvaText } from 'react-konva';
import type Konva from 'konva';
import { Plus, Eye, Move, RotateCw, Maximize2 } from 'lucide-react';
import { useEditorStore } from '../../stores/editorStore';
import type { Layer, AnimationType } from '../../types';
import {
  CANVAS_WIDTH,
  CANVAS_HEIGHT,
  getDragBound,
  getAnimatedProps,
  applyDragEnd,
  applyTransformEnd,
} from '../../utils/canvasHelpers';

const PHONE_W = 270;
const PHONE_H = 540;
const PREVIEW_SCALE = PHONE_W / CANVAS_WIDTH;

const ANIMATION_TYPES: { type: AnimationType; label: string; icon: typeof Plus }[] = [
  { type: 'AlphaAnimation', label: '透明度', icon: Eye },
  { type: 'PositionAnimation', label: '位移', icon: Move },
  { type: 'RotationAnimation', label: '旋转', icon: RotateCw },
  { type: 'ScaleAnimation', label: '缩放', icon: Maximize2 },
];

export function EditablePhonePreview() {
  const stageRef = useRef<Konva.Stage>(null);
  const transformerRef = useRef<Konva.Transformer>(null);

  const layers = useEditorStore((s) => s.layers);
  const animations = useEditorStore((s) => s.animations);
  const selectedLayerIds = useEditorStore((s) => s.selectedLayerIds);
  const mode = useEditorStore((s) => s.mode);
  const isPlaying = useEditorStore((s) => s.isPlaying);
  const playbackTime = useEditorStore((s) => s.playbackTime);
  const selectLayer = useEditorStore((s) => s.selectLayer);
  const deselectAll = useEditorStore((s) => s.deselectAll);
  const updateLayer = useEditorStore((s) => s.updateLayer);
  const pushHistory = useEditorStore((s) => s.pushHistory);
  const addAnimation = useEditorStore((s) => s.addAnimation);

  // Sync Transformer to selected nodes
  useEffect(() => {
    const tr = transformerRef.current;
    const stage = stageRef.current;
    if (!tr || !stage) return;
    const nodes: Konva.Node[] = [];
    for (const id of selectedLayerIds) {
      const node = stage.findOne(`#layer-${id}`);
      if (node) nodes.push(node);
    }
    tr.nodes(nodes);
    tr.getLayer()?.batchDraw();
  }, [selectedLayerIds, layers]);

  const handleStageClick = useCallback(
    (e: Konva.KonvaEventObject<MouseEvent | TouchEvent>) => {
      if (e.target === e.target.getStage() || e.target.name() === 'canvas-bg') {
        deselectAll();
      }
    },
    [deselectAll]
  );

  const handleLayerClick = useCallback(
    (layerId: string, e: Konva.KonvaEventObject<MouseEvent | TouchEvent>) => {
      e.cancelBubble = true;
      if (mode === 'pan' || isPlaying) return;
      const layer = layers.find((l) => l.id === layerId);
      if (layer?.locked) return;
      const isMultiSelect = 'shiftKey' in e.evt ? Boolean(e.evt.shiftKey) : false;
      selectLayer(layerId, isMultiSelect);
    },
    [mode, isPlaying, layers, selectLayer]
  );

  const handleDragEnd = useCallback(
    (layerId: string, e: Konva.KonvaEventObject<DragEvent>) => {
      applyDragEnd(layerId, e.target, updateLayer, pushHistory);
    },
    [updateLayer, pushHistory]
  );

  const handleTransformEnd = useCallback(
    (layerId: string, e: Konva.KonvaEventObject<Event>) => {
      const layer = layers.find((l) => l.id === layerId);
      if (!layer) return;
      applyTransformEnd(layerId, e.target, layer, updateLayer, pushHistory);
    },
    [layers, updateLayer, pushHistory]
  );

  const sortedLayers = [...layers].sort((a, b) => a.zIndex - b.zIndex);
  const canEdit = !isPlaying && mode === 'select';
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

  return (
    <div className="flex flex-col items-center gap-2">
      <div className="text-[10px] text-[var(--text-secondary)] uppercase font-medium">
        可编辑预览
      </div>
      <div
        className="relative rounded-[20px] overflow-hidden border-2 border-[var(--border)] bg-black shadow-lg"
        style={{ width: PHONE_W, height: PHONE_H }}
      >
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-20 h-5 bg-black rounded-b-xl z-10 border-b border-[var(--border)]" />
        <Stage
          ref={stageRef}
          width={PHONE_W}
          height={PHONE_H}
          scaleX={PREVIEW_SCALE}
          scaleY={PREVIEW_SCALE}
          draggable={false}
          onClick={handleStageClick}
          onTap={handleStageClick}
        >
          <KonvaLayer>
            <Rect
              name="canvas-bg"
              x={0}
              y={0}
              width={CANVAS_WIDTH}
              height={CANVAS_HEIGHT}
              fill="#111827"
              listening={true}
            />
            {sortedLayers.map((layer) => {
              if (!layer.visible) return null;
              const animProps = getAnimatedProps(layer, animations, isPlaying, playbackTime);
              const isSelected = selectedLayerIds.includes(layer.id);
              const dragBound = getDragBound(CANVAS_WIDTH, CANVAS_HEIGHT, layer);

              if (layer.imageElement) {
                return (
                  <KonvaImage
                    key={layer.id}
                    id={`layer-${layer.id}`}
                    image={layer.imageElement}
                    x={layer.x}
                    y={layer.y}
                    width={layer.w}
                    height={layer.h}
                    rotation={animProps.rotation ?? layer.rotation}
                    opacity={animProps.opacity ?? layer.alpha / 255}
                    offsetX={animProps.offsetX ? -animProps.offsetX : 0}
                    offsetY={animProps.offsetY ? -animProps.offsetY : 0}
                    scaleX={animProps.scaleX ?? 1}
                    scaleY={animProps.scaleY ?? 1}
                    draggable={!layer.locked && canEdit}
                    dragBoundFunc={dragBound}
                    onClick={(e) => handleLayerClick(layer.id, e)}
                    onTap={(e) => handleLayerClick(layer.id, e)}
                    onDragEnd={(e) => handleDragEnd(layer.id, e)}
                    onTransformEnd={(e) => handleTransformEnd(layer.id, e)}
                  />
                );
              }

              return (
                <React.Fragment key={layer.id}>
                  <Rect
                    id={`layer-${layer.id}`}
                    x={layer.x}
                    y={layer.y}
                    width={layer.w}
                    height={layer.h}
                    rotation={animProps.rotation ?? layer.rotation}
                    opacity={animProps.opacity ?? layer.alpha / 255}
                    offsetX={animProps.offsetX ? -animProps.offsetX : 0}
                    offsetY={animProps.offsetY ? -animProps.offsetY : 0}
                    scaleX={animProps.scaleX ?? 1}
                    scaleY={animProps.scaleY ?? 1}
                    fill="rgba(99, 102, 241, 0.15)"
                    stroke="rgba(99, 102, 241, 0.5)"
                    strokeWidth={2}
                    dash={[6, 4]}
                    draggable={!layer.locked && canEdit}
                    dragBoundFunc={dragBound}
                    onClick={(e) => handleLayerClick(layer.id, e)}
                    onTap={(e) => handleLayerClick(layer.id, e)}
                    onDragEnd={(e) => handleDragEnd(layer.id, e)}
                    onTransformEnd={(e) => handleTransformEnd(layer.id, e)}
                  />
                  <KonvaText
                    x={layer.x + 4}
                    y={layer.y + 4}
                    text={`${layer.name}\n(无图片)`}
                    fontSize={14}
                    fill="rgba(99, 102, 241, 0.7)"
                    listening={false}
                  />
                </React.Fragment>
              );
            })}
            {canEdit && (
              <Transformer
                ref={transformerRef}
                rotateEnabled={true}
                enabledAnchors={[
                  'top-left',
                  'top-right',
                  'bottom-left',
                  'bottom-right',
                  'middle-left',
                  'middle-right',
                  'top-center',
                  'bottom-center',
                ]}
                borderStroke="#6366f1"
                borderStrokeWidth={2}
                anchorStroke="#6366f1"
                anchorFill="#1e1e2e"
                anchorSize={8}
                anchorCornerRadius={2}
                rotateAnchorOffset={20}
                boundBoxFunc={(oldBox, newBox) => ({
                  ...oldBox,
                  ...newBox,
                  x: newBox.x,
                  y: newBox.y,
                  width: Math.max(1, newBox.width),
                  height: Math.max(1, newBox.height),
                })}
              />
            )}
          </KonvaLayer>
        </Stage>
      </div>
      {layers.length === 0 && (
        <div className="text-[10px] text-[var(--text-secondary)]">
          上传 PSD 后预览
        </div>
      )}

      {/* Add animation for selected layer */}
      {selectedLayer && layers.length > 0 && (
        <div className="w-full border-t border-[var(--border)] pt-2 mt-1">
          <div className="text-[10px] text-[var(--text-secondary)] mb-1.5">为选中层添加动画</div>
          <div className="flex flex-wrap gap-1">
            {ANIMATION_TYPES.map(({ type, label, icon: Icon }) => {
              const exists = layerAnimations.some((a) => a.type === type);
              return (
                <button
                  key={type}
                  type="button"
                  onClick={() => handleAddAnimation(type)}
                  disabled={exists}
                  className={`flex items-center gap-1 px-2 py-1 rounded text-[10px] transition-colors
                    ${exists
                      ? 'bg-[var(--accent)]/15 text-[var(--accent)] cursor-default'
                      : 'bg-[var(--bg-card)] text-[var(--text-secondary)] hover:bg-[var(--accent)]/10 hover:text-[var(--accent)] border border-[var(--border)]'
                    }`}
                >
                  <Icon className="w-3 h-3" />
                  {label}
                  {exists && <span className="opacity-70">✓</span>}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
