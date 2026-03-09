/**
 * Shared canvas logic for EditorCanvas and EditablePhonePreview.
 * Snap, drag/transform write-back, and animated props for Konva.
 */
import type Konva from 'konva';
import type { Layer, Animation } from '../types';
import { evaluateAnimation } from './animation';

export const CANVAS_WIDTH = 1080;
export const CANVAS_HEIGHT = 2160;
export const SNAP_THRESHOLD = 6;

export function snapValue(value: number, targets: number[]): number {
  for (const target of targets) {
    if (Math.abs(value - target) <= SNAP_THRESHOLD) {
      return target;
    }
  }
  return value;
}

export function getDragBound(
  canvasWidth: number,
  canvasHeight: number,
  layer: Layer
): (pos: { x: number; y: number }) => { x: number; y: number } {
  return (pos) => ({
    x: snapValue(pos.x, [
      0,
      Math.round((canvasWidth - layer.w) / 2),
      canvasWidth - layer.w,
    ]),
    y: snapValue(pos.y, [
      0,
      Math.round((canvasHeight - layer.h) / 2),
      canvasHeight - layer.h,
    ]),
  });
}

export interface AnimatedProps {
  opacity?: number;
  offsetX?: number;
  offsetY?: number;
  rotation?: number;
  scaleX?: number;
  scaleY?: number;
}

export function getAnimatedProps(
  layer: Layer,
  animations: Animation[],
  isPlaying: boolean,
  playbackTime: number
): AnimatedProps {
  if (!isPlaying) return {};

  const layerAnims = animations.filter((a) => a.layerId === layer.id);
  const props: AnimatedProps = {};

  for (const anim of layerAnims) {
    const result = evaluateAnimation(anim, playbackTime);
    if (anim.type === 'AlphaAnimation' && result.value !== undefined) {
      props.opacity = result.value / 255;
    }
    if (anim.type === 'PositionAnimation') {
      if (result.x !== undefined) props.offsetX = -(result.x);
      if (result.y !== undefined) props.offsetY = -(result.y);
    }
    if (anim.type === 'RotationAnimation' && result.value !== undefined) {
      props.rotation = result.value;
    }
    if (anim.type === 'ScaleAnimation' && result.value !== undefined) {
      props.scaleX = result.value;
      props.scaleY = result.value;
    }
  }

  return props;
}

export function applyDragEnd(
  layerId: string,
  node: Konva.Node,
  updateLayer: (id: string, updates: Partial<Layer>) => void,
  pushHistory: (description: string) => void
): void {
  const x = Math.round(node.x());
  const y = Math.round(node.y());
  node.position({ x, y });
  updateLayer(layerId, { x, y });
  pushHistory('Move layer');
}

export function applyTransformEnd(
  layerId: string,
  node: Konva.Node,
  layer: Layer,
  updateLayer: (id: string, updates: Partial<Layer>) => void,
  pushHistory: (description: string) => void
): void {
  const scaleX = node.scaleX();
  const scaleY = node.scaleY();
  const newW = Math.max(1, Math.round(layer.w * scaleX));
  const newH = Math.max(1, Math.round(layer.h * scaleY));

  updateLayer(layerId, {
    x: Math.round(node.x()),
    y: Math.round(node.y()),
    w: newW,
    h: newH,
    rotation: Math.round(node.rotation()),
  });

  node.scaleX(1);
  node.scaleY(1);
  pushHistory('Transform layer');
}
