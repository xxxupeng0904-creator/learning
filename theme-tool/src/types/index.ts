// ============================================
// Core Types for Lockscreen Theme Tool
// ============================================

/** Supported animation types matching MAML spec */
export type AnimationType =
  | 'AlphaAnimation'
  | 'PositionAnimation'
  | 'RotationAnimation'
  | 'ScaleAnimation'
  | 'SizeAnimation';

/** MAML easing function types */
export type EaseType =
  | 'SineEaseIn' | 'SineEaseOut' | 'SineEaseInOut'
  | 'QuadEaseIn' | 'QuadEaseOut' | 'QuadEaseInOut'
  | 'CubicEaseIn' | 'CubicEaseOut' | 'CubicEaseInOut'
  | 'QuartEaseIn' | 'QuartEaseOut' | 'QuartEaseInOut'
  | 'QuintEaseIn' | 'QuintEaseOut' | 'QuintEaseInOut'
  | 'ExpoEaseIn' | 'ExpoEaseOut' | 'ExpoEaseInOut'
  | 'CircEaseIn' | 'CircEaseOut' | 'CircEaseInOut'
  | 'BackEaseIn' | 'BackEaseOut' | 'BackEaseInOut'
  | 'ElasticEaseIn' | 'ElasticEaseOut' | 'ElasticEaseInOut'
  | 'BounceEaseIn' | 'BounceEaseOut' | 'BounceEaseInOut'
  | 'Linear';

/** A single keyframe in an animation */
export interface KeyFrame {
  id: string;
  time: number; // milliseconds
  /** For Alpha: value (0-255), Rotation: degrees, Scale: ratio */
  value?: number;
  /** For Position animation */
  x?: number;
  y?: number;
  /** For Size animation */
  w?: number;
  h?: number;
  /** Easing to the NEXT keyframe */
  easeType?: EaseType;
}

/** An animation attached to a layer */
export interface Animation {
  id: string;
  type: AnimationType;
  layerId: string;
  keyframes: KeyFrame[];
  loop: boolean;
  initPause: boolean;
}

/** Layer element type */
export type LayerType = 'image' | 'text' | 'datetime' | 'group' | 'unlocker';

/** Alignment options */
export type Align = 'left' | 'center' | 'right';
export type AlignV = 'top' | 'center' | 'bottom';

/** A layer in the editor (maps to an XML element) */
export interface Layer {
  id: string;
  name: string;
  type: LayerType;
  /** Position relative to screen top-left */
  x: number;
  y: number;
  /** Display dimensions */
  w: number;
  h: number;
  /** Original image dimensions (from PSD) */
  originalW?: number;
  originalH?: number;
  /** Rotation in degrees */
  rotation: number;
  /** Pivot point for rotation */
  pivotX?: number;
  pivotY?: number;
  /** Alpha (0-255 for MAML) */
  alpha: number;
  /** Visibility expression or boolean */
  visible: boolean;
  /** Image source filename */
  src?: string;
  /** Image blob URL for canvas rendering */
  imageUrl?: string;
  /** Image element for Konva rendering (can be HTMLImageElement or HTMLCanvasElement) */
  imageElement?: HTMLImageElement | HTMLCanvasElement;
  /** Alignment */
  align?: Align;
  alignV?: AlignV;
  /** Lock layer from editing */
  locked: boolean;
  /** Layer order (z-index, higher = on top) */
  zIndex: number;

  // Text-specific properties
  text?: string;
  textExp?: string;
  fontSize?: number;
  color?: string;
  fontFamily?: string;
  bold?: boolean;

  // DateTime-specific properties
  format?: string;
  formatExp?: string;
}

/** Platform exporter interface */
export interface PlatformExporter {
  id: string;
  name: string;
  generateXml(layers: Layer[], animations: Animation[], config: LockscreenConfig): string;
  getPackageStructure(): Record<string, string>;
  fileExtension: string;
}

/** Lockscreen root configuration */
export interface LockscreenConfig {
  version: number;
  frameRate: number;
  screenWidth: number;
  useVariableUpdater?: string;
  useHardwareCanvas?: boolean;
}

/** Editor view state */
export interface ViewState {
  zoom: number;
  panX: number;
  panY: number;
}

/** History entry for undo/redo */
export interface HistoryEntry {
  layers: Layer[];
  animations: Animation[];
  description: string;
}

/** The entire editor state shape */
export interface EditorState {
  // Data
  layers: Layer[];
  animations: Animation[];
  config: LockscreenConfig;

  // Selection
  selectedLayerIds: string[];

  // View
  view: ViewState;

  // Mode
  mode: 'select' | 'pan';

  // Project loaded
  isLoaded: boolean;

  // History
  history: HistoryEntry[];
  historyIndex: number;

  // XML
  generatedXml: string;

  // Animation playback
  isPlaying: boolean;
  playbackTime: number;

  // Export
  exportVendor: 'xiaomi' | 'huawei' | 'honor' | 'oppo' | 'vivo';
  outputDirectory?: string;
}

/** Result of parsing a PSD layer */
export interface ParsedLayer {
  name: string;
  x: number;
  y: number;
  w: number;
  h: number;
  opacity: number;
  canvas: HTMLCanvasElement | null;
  children?: ParsedLayer[];
  visible: boolean;
}
