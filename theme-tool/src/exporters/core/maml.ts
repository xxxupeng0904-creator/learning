import type { Layer, Animation, LockscreenConfig } from '../../types';
import type { ExportValidationIssue, ExportValidationResult } from '../types';

function escapeXml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function indent(level: number): string {
  return '    '.repeat(level);
}

const LOCKSCREEN_ATTRS = new Set([
  'version',
  'frameRate',
  'screenWidth',
  'useVariableUpdater',
  'useHardwareCanvas',
]);
const IMAGE_ATTRS = new Set([
  'name',
  'x',
  'y',
  'w',
  'h',
  'src',
  'align',
  'alignV',
  'alpha',
  'rotation',
  'pivotX',
  'pivotY',
  'visibility',
]);
const TEXT_ATTRS = new Set([
  'name',
  'x',
  'y',
  'align',
  'alignV',
  'color',
  'size',
  'text',
  'textExp',
  'fontFamily',
  'bold',
  'alpha',
  'visibility',
]);
const DATETIME_ATTRS = new Set([
  'name',
  'x',
  'y',
  'align',
  'alignV',
  'size',
  'color',
  'format',
  'formatExp',
  'fontFamily',
  'alpha',
  'visibility',
]);
const ANIMATION_ATTRS = new Set(['loop', 'initPause']);
const ITEM_ATTRS = new Set(['x', 'y', 'w', 'h', 'value', 'time', 'easeType']);

const ALIGN_VALUES = new Set(['left', 'center', 'right']);
const ALIGN_V_VALUES = new Set(['top', 'center', 'bottom']);
const ALLOWED_ANIMATION_TYPES = new Set([
  'AlphaAnimation',
  'PositionAnimation',
  'RotationAnimation',
  'ScaleAnimation',
  'SizeAnimation',
]);

function addAttr(
  attrs: string[],
  whitelist: Set<string>,
  key: string,
  value: string | number | undefined
) {
  if (value === undefined || !whitelist.has(key)) return;
  attrs.push(`${key}="${escapeXml(String(value))}"`);
}

function roundIfNumber(value: number | undefined): number | undefined {
  if (value === undefined) return undefined;
  return Math.round(value);
}

function normalizeLayerAlpha(layer: Layer): number {
  return Math.max(0, Math.min(255, Math.round(layer.alpha)));
}

export function validateMamlConfig(config: LockscreenConfig, issues: ExportValidationIssue[]) {
  if (config.version < 1) {
    issues.push({
      severity: 'error',
      code: 'CFG_VERSION_INVALID',
      message: `version 必须 >= 1，当前 ${config.version}`,
    });
  }
  if (![15, 30, 60, 120].includes(config.frameRate)) {
    issues.push({
      severity: 'warning',
      code: 'CFG_FRAMERATE_NONSTANDARD',
      message: `frameRate 建议使用 15/30/60/120，当前 ${config.frameRate}`,
    });
  }
  if (config.screenWidth <= 0) {
    issues.push({
      severity: 'error',
      code: 'CFG_SCREENWIDTH_INVALID',
      message: `screenWidth 必须大于 0，当前 ${config.screenWidth}`,
    });
  }
}

export function validateMamlLayer(layer: Layer, issues: ExportValidationIssue[]) {
  const layerInfo = {
    layerId: layer.id,
    layerName: layer.name,
  };
  if (!Number.isFinite(layer.x) || !Number.isFinite(layer.y)) {
    issues.push({
      severity: 'error',
      code: 'LAYER_POSITION_INVALID',
      message: `图层 ${layer.name} 的坐标非法`,
      ...layerInfo,
    });
  }
  if (layer.alpha < 0 || layer.alpha > 255) {
    issues.push({
      severity: 'warning',
      code: 'LAYER_ALPHA_OUT_OF_RANGE',
      message: `图层 ${layer.name} 的透明度超范围（将自动裁剪到 0-255）`,
      ...layerInfo,
    });
  }
  if (layer.align && !ALIGN_VALUES.has(layer.align)) {
    issues.push({
      severity: 'error',
      code: 'LAYER_ALIGN_INVALID',
      message: `图层 ${layer.name} 的 align 非法：${layer.align}`,
      ...layerInfo,
    });
  }
  if (layer.alignV && !ALIGN_V_VALUES.has(layer.alignV)) {
    issues.push({
      severity: 'error',
      code: 'LAYER_ALIGNV_INVALID',
      message: `图层 ${layer.name} 的 alignV 非法：${layer.alignV}`,
      ...layerInfo,
    });
  }

  if (layer.type === 'image') {
    if (!layer.src) {
      issues.push({
        severity: 'error',
        code: 'IMG_SRC_REQUIRED',
        message: `图片图层 ${layer.name} 缺少 src`,
        ...layerInfo,
      });
    }
    if (layer.w <= 0 || layer.h <= 0) {
      issues.push({
        severity: 'error',
        code: 'IMG_SIZE_INVALID',
        message: `图片图层 ${layer.name} 的尺寸必须大于 0`,
        ...layerInfo,
      });
    }
  }

  if (layer.type === 'text' && !layer.text && !layer.textExp) {
    issues.push({
      severity: 'error',
      code: 'TEXT_CONTENT_REQUIRED',
      message: `文字图层 ${layer.name} 需要 text 或 textExp`,
      ...layerInfo,
    });
  }

  if (layer.type === 'datetime' && !layer.format && !layer.formatExp) {
    issues.push({
      severity: 'error',
      code: 'DATETIME_FORMAT_REQUIRED',
      message: `时间图层 ${layer.name} 需要 format 或 formatExp`,
      ...layerInfo,
    });
  }
}

export function validateMamlAnimation(
  animation: Animation,
  layerMap: Map<string, Layer>,
  issues: ExportValidationIssue[]
) {
  if (!ALLOWED_ANIMATION_TYPES.has(animation.type)) {
    issues.push({
      severity: 'error',
      code: 'ANIM_TYPE_INVALID',
      message: `不支持的动画类型：${animation.type}`,
      layerId: animation.layerId,
      layerName: layerMap.get(animation.layerId)?.name,
    });
    return;
  }
  if (!layerMap.has(animation.layerId)) {
    issues.push({
      severity: 'error',
      code: 'ANIM_LAYER_NOT_FOUND',
      message: `动画绑定的图层不存在：${animation.layerId}`,
      layerId: animation.layerId,
    });
    return;
  }
  if (animation.keyframes.length < 2) {
    issues.push({
      severity: 'error',
      code: 'ANIM_KEYFRAMES_TOO_FEW',
      message: `${animation.type} 至少需要 2 个关键帧`,
      layerId: animation.layerId,
      layerName: layerMap.get(animation.layerId)?.name,
    });
  }

  let prev = -1;
  for (const kf of animation.keyframes) {
    if (kf.time < 0) {
      issues.push({
        severity: 'error',
        code: 'ANIM_TIME_NEGATIVE',
        message: `${animation.type} 存在小于 0 的时间`,
        layerId: animation.layerId,
        layerName: layerMap.get(animation.layerId)?.name,
      });
    }
    if (kf.time <= prev) {
      issues.push({
        severity: 'error',
        code: 'ANIM_TIME_NOT_ASC',
        message: `${animation.type} 关键帧时间必须严格递增`,
        layerId: animation.layerId,
        layerName: layerMap.get(animation.layerId)?.name,
      });
      break;
    }
    prev = kf.time;

    if (animation.type === 'PositionAnimation' && (kf.x === undefined || kf.y === undefined)) {
      issues.push({
        severity: 'error',
        code: 'ANIM_POSITION_ITEM_INVALID',
        message: 'PositionAnimation 的每个关键帧都需要 x 和 y',
        layerId: animation.layerId,
        layerName: layerMap.get(animation.layerId)?.name,
      });
    }
    if (animation.type === 'SizeAnimation' && (kf.w === undefined || kf.h === undefined)) {
      issues.push({
        severity: 'error',
        code: 'ANIM_SIZE_ITEM_INVALID',
        message: 'SizeAnimation 的每个关键帧都需要 w 和 h',
        layerId: animation.layerId,
        layerName: layerMap.get(animation.layerId)?.name,
      });
    }
    if (
      animation.type !== 'PositionAnimation' &&
      animation.type !== 'SizeAnimation' &&
      kf.value === undefined
    ) {
      issues.push({
        severity: 'error',
        code: 'ANIM_VALUE_REQUIRED',
        message: `${animation.type} 的关键帧缺少 value`,
        layerId: animation.layerId,
        layerName: layerMap.get(animation.layerId)?.name,
      });
    }
  }
}

function generateAnimationElement(animation: Animation, level: number): string {
  const lines: string[] = [];
  const animAttrs: string[] = [];
  addAttr(animAttrs, ANIMATION_ATTRS, 'loop', animation.loop ? undefined : 'false');
  addAttr(animAttrs, ANIMATION_ATTRS, 'initPause', animation.initPause ? 'true' : undefined);
  const animAttrStr = animAttrs.length > 0 ? ' ' + animAttrs.join(' ') : '';

  lines.push(`${indent(level)}<${animation.type}${animAttrStr}>`);
  for (const kf of animation.keyframes) {
    const itemAttrs: string[] = [];
    if (animation.type === 'PositionAnimation') {
      addAttr(itemAttrs, ITEM_ATTRS, 'x', roundIfNumber(kf.x));
      addAttr(itemAttrs, ITEM_ATTRS, 'y', roundIfNumber(kf.y));
    } else if (animation.type === 'SizeAnimation') {
      addAttr(itemAttrs, ITEM_ATTRS, 'w', roundIfNumber(kf.w));
      addAttr(itemAttrs, ITEM_ATTRS, 'h', roundIfNumber(kf.h));
    } else {
      addAttr(
        itemAttrs,
        ITEM_ATTRS,
        'value',
        kf.value === undefined
          ? undefined
          : animation.type === 'AlphaAnimation'
            ? roundIfNumber(kf.value)
            : kf.value
      );
    }
    addAttr(itemAttrs, ITEM_ATTRS, 'time', kf.time);
    addAttr(
      itemAttrs,
      ITEM_ATTRS,
      'easeType',
      kf.easeType && kf.easeType !== 'Linear' ? kf.easeType : undefined
    );
    lines.push(`${indent(level + 1)}<Item ${itemAttrs.join(' ')} />`);
  }
  lines.push(`${indent(level)}</${animation.type}>`);
  return lines.join('\n');
}

function generateImageElement(layer: Layer, animations: Animation[], level: number): string {
  const lines: string[] = [];
  const layerAnims = animations.filter((a) => a.layerId === layer.id);
  const attrs: string[] = [];

  addAttr(attrs, IMAGE_ATTRS, 'name', layer.name);
  addAttr(attrs, IMAGE_ATTRS, 'x', roundIfNumber(layer.x));
  addAttr(attrs, IMAGE_ATTRS, 'y', roundIfNumber(layer.y));
  addAttr(attrs, IMAGE_ATTRS, 'w', layer.w > 0 ? roundIfNumber(layer.w) : undefined);
  addAttr(attrs, IMAGE_ATTRS, 'h', layer.h > 0 ? roundIfNumber(layer.h) : undefined);
  addAttr(attrs, IMAGE_ATTRS, 'src', layer.src);
  addAttr(attrs, IMAGE_ATTRS, 'align', layer.align);
  addAttr(attrs, IMAGE_ATTRS, 'alignV', layer.alignV);
  addAttr(attrs, IMAGE_ATTRS, 'alpha', normalizeLayerAlpha(layer) < 255 ? normalizeLayerAlpha(layer) : undefined);
  addAttr(attrs, IMAGE_ATTRS, 'rotation', layer.rotation !== 0 ? layer.rotation : undefined);
  addAttr(attrs, IMAGE_ATTRS, 'pivotX', layer.pivotX !== undefined ? roundIfNumber(layer.pivotX) : undefined);
  addAttr(attrs, IMAGE_ATTRS, 'pivotY', layer.pivotY !== undefined ? roundIfNumber(layer.pivotY) : undefined);
  addAttr(attrs, IMAGE_ATTRS, 'visibility', !layer.visible ? '0' : undefined);

  const attrStr = attrs.join(' ');
  if (layerAnims.length === 0) {
    return `${indent(level)}<Image ${attrStr} />`;
  }
  lines.push(`${indent(level)}<Image ${attrStr}>`);
  for (const anim of layerAnims) {
    lines.push(generateAnimationElement(anim, level + 1));
  }
  lines.push(`${indent(level)}</Image>`);
  return lines.join('\n');
}

function generateTextElement(layer: Layer, level: number): string {
  const attrs: string[] = [];
  addAttr(attrs, TEXT_ATTRS, 'name', layer.name);
  addAttr(attrs, TEXT_ATTRS, 'x', roundIfNumber(layer.x));
  addAttr(attrs, TEXT_ATTRS, 'y', roundIfNumber(layer.y));
  addAttr(attrs, TEXT_ATTRS, 'align', layer.align);
  addAttr(attrs, TEXT_ATTRS, 'alignV', layer.alignV);
  addAttr(attrs, TEXT_ATTRS, 'color', layer.color);
  addAttr(attrs, TEXT_ATTRS, 'size', layer.fontSize);
  addAttr(attrs, TEXT_ATTRS, 'text', layer.text);
  addAttr(attrs, TEXT_ATTRS, 'textExp', layer.textExp);
  addAttr(attrs, TEXT_ATTRS, 'fontFamily', layer.fontFamily);
  addAttr(attrs, TEXT_ATTRS, 'bold', layer.bold ? 'true' : undefined);
  addAttr(attrs, TEXT_ATTRS, 'alpha', normalizeLayerAlpha(layer) < 255 ? normalizeLayerAlpha(layer) : undefined);
  addAttr(attrs, TEXT_ATTRS, 'visibility', !layer.visible ? '0' : undefined);
  return `${indent(level)}<Text ${attrs.join(' ')} />`;
}

function generateDateTimeElement(layer: Layer, level: number): string {
  const attrs: string[] = [];
  addAttr(attrs, DATETIME_ATTRS, 'name', layer.name);
  addAttr(attrs, DATETIME_ATTRS, 'x', roundIfNumber(layer.x));
  addAttr(attrs, DATETIME_ATTRS, 'y', roundIfNumber(layer.y));
  addAttr(attrs, DATETIME_ATTRS, 'align', layer.align);
  addAttr(attrs, DATETIME_ATTRS, 'alignV', layer.alignV);
  addAttr(attrs, DATETIME_ATTRS, 'size', layer.fontSize);
  addAttr(attrs, DATETIME_ATTRS, 'color', layer.color);
  addAttr(attrs, DATETIME_ATTRS, 'format', layer.format);
  addAttr(attrs, DATETIME_ATTRS, 'formatExp', layer.formatExp);
  addAttr(attrs, DATETIME_ATTRS, 'fontFamily', layer.fontFamily);
  addAttr(
    attrs,
    DATETIME_ATTRS,
    'alpha',
    normalizeLayerAlpha(layer) < 255 ? normalizeLayerAlpha(layer) : undefined
  );
  addAttr(attrs, DATETIME_ATTRS, 'visibility', !layer.visible ? '0' : undefined);
  return `${indent(level)}<DateTime ${attrs.join(' ')} />`;
}

export function createMamlXml(layers: Layer[], animations: Animation[], config: LockscreenConfig): string {
  const lines: string[] = [];
  lines.push('<?xml version="1.0" encoding="utf-8"?>');
  const rootAttrs: string[] = [];
  addAttr(rootAttrs, LOCKSCREEN_ATTRS, 'version', config.version);
  addAttr(rootAttrs, LOCKSCREEN_ATTRS, 'frameRate', config.frameRate);
  addAttr(rootAttrs, LOCKSCREEN_ATTRS, 'screenWidth', config.screenWidth);
  addAttr(rootAttrs, LOCKSCREEN_ATTRS, 'useVariableUpdater', config.useVariableUpdater);
  addAttr(rootAttrs, LOCKSCREEN_ATTRS, 'useHardwareCanvas', config.useHardwareCanvas ? 'true' : undefined);
  lines.push(`<Lockscreen ${rootAttrs.join(' ')}>`);

  const sortedLayers = [...layers].sort((a, b) => a.zIndex - b.zIndex);
  for (const layer of sortedLayers) {
    if (layer.type === 'image') {
      lines.push(generateImageElement(layer, animations, 1));
    } else if (layer.type === 'text') {
      lines.push(generateTextElement(layer, 1));
    } else if (layer.type === 'datetime') {
      lines.push(generateDateTimeElement(layer, 1));
    }
  }
  lines.push('</Lockscreen>');
  return lines.join('\n');
}

export function validateMamlExport(
  layers: Layer[],
  animations: Animation[],
  config: LockscreenConfig
): ExportValidationResult {
  const issues: ExportValidationIssue[] = [];
  validateMamlConfig(config, issues);
  for (const layer of layers) {
    validateMamlLayer(layer, issues);
  }
  const layerMap = new Map(layers.map((layer) => [layer.id, layer]));
  for (const animation of animations) {
    validateMamlAnimation(animation, layerMap, issues);
  }
  return {
    ok: issues.every((issue) => issue.severity !== 'error'),
    issues,
  };
}
