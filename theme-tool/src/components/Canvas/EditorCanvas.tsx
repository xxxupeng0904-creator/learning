import { useRef, useEffect, useCallback, useState } from 'react';
import { Stage, Layer as KonvaLayer, Image as KonvaImage, Rect, Transformer, Text as KonvaText } from 'react-konva';
import type Konva from 'konva';
import { useEditorStore } from '../../stores/editorStore';
import type { Layer } from '../../types';
import {
  CANVAS_WIDTH,
  CANVAS_HEIGHT,
  getDragBound,
  getAnimatedProps,
  applyDragEnd,
  applyTransformEnd,
} from '../../utils/canvasHelpers';

export function EditorCanvas() {
  const containerRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<Konva.Stage>(null);
  const transformerRef = useRef<Konva.Transformer>(null);
  const [containerSize, setContainerSize] = useState({ w: 800, h: 600 });

  const layers = useEditorStore((s) => s.layers);
  const animations = useEditorStore((s) => s.animations);
  const selectedLayerIds = useEditorStore((s) => s.selectedLayerIds);
  const view = useEditorStore((s) => s.view);
  const mode = useEditorStore((s) => s.mode);
  const isPlaying = useEditorStore((s) => s.isPlaying);
  const playbackTime = useEditorStore((s) => s.playbackTime);
  const selectLayer = useEditorStore((s) => s.selectLayer);
  const deselectAll = useEditorStore((s) => s.deselectAll);
  const updateLayer = useEditorStore((s) => s.updateLayer);
  const setZoom = useEditorStore((s) => s.setZoom);
  const setPan = useEditorStore((s) => s.setPan);
  const pushHistory = useEditorStore((s) => s.pushHistory);

  // Resize observer
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    const obs = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (entry) {
        setContainerSize({
          w: entry.contentRect.width,
          h: entry.contentRect.height,
        });
      }
    });
    obs.observe(container);
    return () => obs.disconnect();
  }, []);

  // Auto-fit zoom on initial load
  useEffect(() => {
    if (layers.length > 0 && containerSize.w > 0) {
      const zoomX = (containerSize.w - 40) / CANVAS_WIDTH;
      const zoomY = (containerSize.h - 40) / CANVAS_HEIGHT;
      const fitZoom = Math.min(zoomX, zoomY, 0.5);
      setZoom(fitZoom);
    }
  }, [layers.length, containerSize.w, containerSize.h, setZoom]);

  // Update Transformer selection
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

  // Calculate stage position to center the canvas
  const stageX = (containerSize.w - CANVAS_WIDTH * view.zoom) / 2;
  const stageY = (containerSize.h - CANVAS_HEIGHT * view.zoom) / 2;

  const handleWheel = useCallback(
    (e: Konva.KonvaEventObject<WheelEvent>) => {
      e.evt.preventDefault();
      const scaleBy = 1.05;
      const newZoom = e.evt.deltaY < 0 ? view.zoom * scaleBy : view.zoom / scaleBy;
      setZoom(newZoom);
    },
    [view.zoom, setZoom]
  );

  const handleStageClick = useCallback(
    (e: Konva.KonvaEventObject<MouseEvent | TouchEvent>) => {
      // Click on empty area
      if (e.target === e.target.getStage() || e.target.name() === 'canvas-bg') {
        deselectAll();
      }
    },
    [deselectAll]
  );

  const handleLayerClick = useCallback(
    (layerId: string, e: Konva.KonvaEventObject<MouseEvent | TouchEvent>) => {
      e.cancelBubble = true;
      if (mode === 'pan') return;
      const layer = layers.find((l) => l.id === layerId);
      if (layer?.locked) return;
      const isMultiSelect = 'shiftKey' in e.evt ? Boolean(e.evt.shiftKey) : false;
      selectLayer(layerId, isMultiSelect);
    },
    [mode, layers, selectLayer]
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

  const getLayerAnimatedProps = useCallback(
    (layer: Layer) =>
      getAnimatedProps(layer, animations, isPlaying, playbackTime),
    [animations, isPlaying, playbackTime]
  );

  const sortedLayers = [...layers].sort((a, b) => a.zIndex - b.zIndex);

  return (
    <div ref={containerRef} className="flex-1 overflow-hidden bg-[#0d1117] relative">
      <Stage
        ref={stageRef}
        width={containerSize.w}
        height={containerSize.h}
        scaleX={view.zoom}
        scaleY={view.zoom}
        x={stageX + view.panX}
        y={stageY + view.panY}
        draggable={mode === 'pan'}
        onDragEnd={(e) => {
          if (mode !== 'pan') return;
          setPan(Math.round(e.target.x() - stageX), Math.round(e.target.y() - stageY));
        }}
        onWheel={handleWheel}
        onClick={handleStageClick}
        onTap={handleStageClick}
      >
        <KonvaLayer>
          {/* Canvas background (phone screen) */}
          <Rect
            name="canvas-bg"
            x={0}
            y={0}
            width={CANVAS_WIDTH}
            height={CANVAS_HEIGHT}
            fill="#000000"
            cornerRadius={0}
          />

          {/* Checkerboard pattern hint */}
          <Rect
            name="canvas-bg"
            x={0}
            y={0}
            width={CANVAS_WIDTH}
            height={CANVAS_HEIGHT}
            fill="#111827"
            listening={true}
          />

          {/* Layer images */}
          {sortedLayers.map((layer) => {
            if (!layer.visible) return null;

            const animProps = getLayerAnimatedProps(layer);
            const isSelected = selectedLayerIds.includes(layer.id);
            const dragBound = getDragBound(CANVAS_WIDTH, CANVAS_HEIGHT, layer);

            // If layer has an image, render it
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
                  draggable={!layer.locked && !isPlaying && mode === 'select'}
                  dragBoundFunc={dragBound}
                  onClick={(e) => handleLayerClick(layer.id, e)}
                  onTap={(e) => handleLayerClick(layer.id, e)}
                  onDragEnd={(e) => handleDragEnd(layer.id, e)}
                  onTransformEnd={(e) => handleTransformEnd(layer.id, e)}
                />
              );
            }

            // Fallback: render a placeholder rectangle for layers without images
            return (
              <>
                <Rect
                  key={`${layer.id}-placeholder`}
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
                  draggable={!layer.locked && !isPlaying && mode === 'select'}
                  dragBoundFunc={dragBound}
                  onClick={(e) => handleLayerClick(layer.id, e)}
                  onTap={(e) => handleLayerClick(layer.id, e)}
                  onDragEnd={(e) => handleDragEnd(layer.id, e)}
                  onTransformEnd={(e) => handleTransformEnd(layer.id, e)}
                />
                <KonvaText
                  key={`${layer.id}-label`}
                  x={layer.x + 4}
                  y={layer.y + 4}
                  text={`${layer.name}\n(无图片)`}
                  fontSize={14}
                  fill="rgba(99, 102, 241, 0.7)"
                  listening={false}
                />
              </>
            );
          })}

          {/* Transformer for selected layers */}
          {!isPlaying && mode === 'select' && (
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
              boundBoxFunc={(oldBox, newBox) => {
                const clampedW = Math.max(1, newBox.width);
                const clampedH = Math.max(1, newBox.height);
                return {
                  ...oldBox,
                  ...newBox,
                  x: newBox.x,
                  y: newBox.y,
                  width: clampedW,
                  height: clampedH,
                };
              }}
            />
          )}
        </KonvaLayer>
      </Stage>

      {/* Zoom indicator */}
      <div className="absolute bottom-4 right-4 px-3 py-1.5 rounded-lg bg-black/60 text-xs text-[var(--text-secondary)]">
        {Math.round(view.zoom * 100)}%
      </div>
    </div>
  );
}
