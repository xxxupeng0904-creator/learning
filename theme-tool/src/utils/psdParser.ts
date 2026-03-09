import { readPsd } from 'ag-psd';
import type { Layer, ParsedLayer } from '../types';

function generateId(): string {
  return Math.random().toString(36).substring(2, 10);
}

function clamp(num: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, num));
}

function normalizeLayerOpacity(rawOpacity: unknown): number {
  if (typeof rawOpacity !== 'number' || !Number.isFinite(rawOpacity)) {
    return 1;
  }
  // ag-psd normally gives 0~1. Guard fallback for 0~255 sources.
  return rawOpacity > 1 ? clamp(rawOpacity / 255, 0, 1) : clamp(rawOpacity, 0, 1);
}

/**
 * Parse a PSD ArrayBuffer into structured layer data
 */
export function parsePsdBuffer(buffer: ArrayBuffer): {
  width: number;
  height: number;
  layers: ParsedLayer[];
  warnings: string[];
} {
  console.log('[PSD] Starting parse...');
  const psd = readPsd(buffer, {
    skipCompositeImageData: false,
    skipLayerImageData: false,
    skipThumbnail: true,
  });

  const width = psd.width;
  const height = psd.height;
  const warnings: string[] = [];
  console.log(`[PSD] Dimensions: ${width}x${height}`);
  if (width !== 1080 || height !== 2160) {
    warnings.push(`PSD 尺寸为 ${width}x${height}，建议使用 1080x2160`);
  }

  const layers: ParsedLayer[] = [];

  if (psd.children) {
    console.log(`[PSD] Top-level children: ${psd.children.length}`);
    for (const child of psd.children) {
      const parsed = parseLayer(child);
      if (parsed) {
        layers.push(parsed);
      }
    }
  } else {
    console.warn('[PSD] No children found in PSD');
    warnings.push('PSD 中未找到图层');
  }

  console.log(`[PSD] Parsed ${layers.length} top-level layers`);
  return { width, height, layers, warnings };
}

function parseLayer(layer: any): ParsedLayer | null {
  // Skip hidden layers
  if (layer.hidden) {
    console.log(`[PSD]   Skipping hidden layer: "${layer.name}"`);
    return null;
  }

  const name = layer.name || 'Unnamed';
  const left = layer.left || 0;
  const top = layer.top || 0;
  const right = layer.right || left;
  const bottom = layer.bottom || top;
  const w = right - left;
  const h = bottom - top;
  const opacity = normalizeLayerOpacity(layer.opacity);

  // Group layer
  if (layer.children && layer.children.length > 0) {
    const children: ParsedLayer[] = [];
    for (const child of layer.children) {
      const parsed = parseLayer(child);
      if (parsed) children.push(parsed);
    }
    console.log(`[PSD]   Group "${name}": ${children.length} children, hasCanvas=${!!layer.canvas}`);
    return {
      name,
      x: left,
      y: top,
      w,
      h,
      opacity,
      canvas: layer.canvas || null,
      children,
      visible: !layer.hidden,
    };
  }

  // Skip empty layers (no canvas data)
  if (!layer.canvas || w <= 0 || h <= 0) {
    console.log(`[PSD]   Skipping empty layer: "${name}" (canvas=${!!layer.canvas}, ${w}x${h})`);
    return null;
  }

  console.log(`[PSD]   Layer "${name}": ${w}x${h} at (${left},${top}), opacity=${opacity.toFixed(2)}`);
  return {
    name,
    x: left,
    y: top,
    w,
    h,
    opacity,
    canvas: layer.canvas,
    visible: !layer.hidden,
  };
}

/**
 * Convert parsed PSD layers into editor Layer objects.
 * Flattens the tree and directly uses the ag-psd canvas elements
 * for Konva rendering (no blob conversion needed for display).
 */
export function convertToEditorLayers(parsedLayers: ParsedLayer[]): Layer[] {
  const layers: Layer[] = [];
  let zIndex = 0;
  const nameCounters: Record<string, number> = {};

  /**
   * Ensure unique layer names by appending _2, _3, etc. on collision.
   */
  function uniqueName(base: string): string {
    const sanitized = sanitizeFilename(base);
    if (nameCounters[sanitized] === undefined) {
      nameCounters[sanitized] = 1;
      return sanitized;
    }
    nameCounters[sanitized]++;
    return `${sanitized}_${nameCounters[sanitized]}`;
  }

  /**
   * Recursively flatten and create editor layers.
   * Uses the canvas element directly from ag-psd (no async blob conversion).
   */
  function flattenAndCreate(items: ParsedLayer[]): void {
    for (const item of items) {
      if (item.children && item.children.length > 0) {
        // If group has its own canvas, add it as a layer
        if (item.canvas && item.canvas.width > 0 && item.canvas.height > 0) {
          const layer = createEditorLayer(item, zIndex++);
          if (layer) layers.push(layer);
        }
        // Recurse into children
        flattenAndCreate(item.children);
      } else if (item.canvas && item.canvas.width > 0 && item.canvas.height > 0) {
        const layer = createEditorLayer(item, zIndex++);
        if (layer) layers.push(layer);
      }
    }
  }

  /**
   * Create an editor Layer from a ParsedLayer.
   * Directly uses the HTMLCanvasElement from ag-psd as the image source.
   * Konva's Image component accepts both HTMLImageElement and HTMLCanvasElement.
   */
  function createEditorLayer(parsed: ParsedLayer, z: number): Layer | null {
    const name = uniqueName(parsed.name);
    const src = name + '.png';
    const canvas = parsed.canvas!;

    console.log(`[PSD] Layer "${name}": canvas ${canvas.width}x${canvas.height}, position (${parsed.x},${parsed.y}), size ${parsed.w}x${parsed.h}, opacity=${parsed.opacity.toFixed(2)}`);

    return {
      id: generateId(),
      name,
      type: 'image',
      x: parsed.x,
      y: parsed.y,
      w: parsed.w,
      h: parsed.h,
      originalW: parsed.w,
      originalH: parsed.h,
      rotation: 0,
      alpha: Math.round(clamp(parsed.opacity, 0, 1) * 255),
      visible: parsed.visible,
      src,
      // Pass the canvas element directly — Konva accepts HTMLCanvasElement as image prop
      imageElement: canvas,
      locked: false,
      zIndex: z,
    };
  }

  flattenAndCreate(parsedLayers);

  console.log(`[PSD] Final editor layers: ${layers.length}, with images: ${layers.filter(l => !!l.imageElement).length}`);
  return layers;
}

function sanitizeFilename(name: string): string {
  return name
    .replace(/[<>:"/\\|?*]/g, '_')
    .replace(/\s+/g, '_')
    .toLowerCase();
}

function canvasToBlob(canvas: HTMLCanvasElement): Promise<Blob> {
  return new Promise((resolve, reject) => {
    try {
      canvas.toBlob((blob) => {
        if (!blob || blob.size === 0) {
          console.warn('[PSD] canvas.toBlob returned null or empty blob, attempting fallback via toDataURL');
          // Fallback: use toDataURL to create a blob manually
          try {
            const dataUrl = canvas.toDataURL('image/png');
            const byteString = atob(dataUrl.split(',')[1]);
            const mimeString = dataUrl.split(',')[0].split(':')[1].split(';')[0];
            const ab = new ArrayBuffer(byteString.length);
            const ia = new Uint8Array(ab);
            for (let i = 0; i < byteString.length; i++) {
              ia[i] = byteString.charCodeAt(i);
            }
            resolve(new Blob([ab], { type: mimeString }));
          } catch (fallbackErr) {
            console.error('[PSD] toDataURL fallback also failed:', fallbackErr);
            resolve(new Blob()); // empty blob, will be caught upstream
          }
        } else {
          resolve(blob);
        }
      }, 'image/png');
    } catch (err) {
      console.error('[PSD] canvas.toBlob threw:', err);
      reject(err);
    }
  });
}

function loadImage(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = (err) => {
      console.error('[PSD] Image load failed for URL:', url, err);
      reject(new Error('Image load failed'));
    };
    img.src = url;
  });
}

/**
 * Get all canvas blobs for export (layer name -> blob)
 */
export async function getLayerBlobs(
  parsedLayers: ParsedLayer[]
): Promise<Map<string, Blob>> {
  const blobs = new Map<string, Blob>();
  const filenameCounters: Record<string, number> = {};

  function uniqueFilename(baseName: string): string {
    if (filenameCounters[baseName] === undefined) {
      filenameCounters[baseName] = 1;
      return baseName;
    }
    filenameCounters[baseName] += 1;
    return `${baseName}_${filenameCounters[baseName]}`;
  }

  async function collectBlobs(layers: ParsedLayer[]) {
    for (const layer of layers) {
      if (layer.canvas) {
        const filename = uniqueFilename(sanitizeFilename(layer.name)) + '.png';
        const blob = await canvasToBlob(layer.canvas);
        if (blob.size > 0) {
          blobs.set(filename, blob);
        }
      }
      if (layer.children) {
        await collectBlobs(layer.children);
      }
    }
  }

  await collectBlobs(parsedLayers);
  return blobs;
}
