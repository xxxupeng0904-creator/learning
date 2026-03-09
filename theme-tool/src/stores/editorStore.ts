import { create } from 'zustand';
import type {
  Layer,
  Animation,
  LockscreenConfig,
  ViewState,
  HistoryEntry,
  EditorState,
  KeyFrame,
  AnimationType,
  EaseType,
} from '../types';

function generateId(): string {
  return Math.random().toString(36).substring(2, 10);
}

const defaultConfig: LockscreenConfig = {
  version: 1,
  frameRate: 30,
  screenWidth: 1080,
  useHardwareCanvas: true,
};

const MAX_HISTORY = 50;

interface EditorActions {
  // Layer CRUD
  setLayers(layers: Layer[]): void;
  addLayer(layer: Layer): void;
  updateLayer(id: string, updates: Partial<Layer>): void;
  removeLayer(id: string): void;
  reorderLayers(fromIndex: number, toIndex: number): void;

  // Selection
  selectLayer(id: string, multi?: boolean): void;
  deselectAll(): void;

  // Animations
  addAnimation(layerId: string, type: AnimationType): void;
  updateAnimation(id: string, updates: Partial<Animation>): void;
  removeAnimation(id: string): void;
  addKeyframe(animationId: string, keyframe: Omit<KeyFrame, 'id'>): void;
  updateKeyframe(animationId: string, keyframeId: string, updates: Partial<KeyFrame>): void;
  removeKeyframe(animationId: string, keyframeId: string): void;

  // View
  setZoom(zoom: number): void;
  setPan(x: number, y: number): void;
  setMode(mode: 'select' | 'pan'): void;

  // Config
  setConfig(config: Partial<LockscreenConfig>): void;

  // Project
  loadProject(layers: Layer[]): void;
  reset(): void;

  // History
  pushHistory(description: string): void;
  undo(): void;
  redo(): void;

  // XML
  setGeneratedXml(xml: string): void;

  // Playback
  setIsPlaying(playing: boolean): void;
  setPlaybackTime(time: number): void;

  // Export
  setExportVendor(vendor: EditorState['exportVendor']): void;
  setOutputDirectory(path?: string): void;
}

type EditorStore = EditorState & EditorActions;

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function normalizeLayerState(layer: Layer): Layer {
  return {
    ...layer,
    w: Math.max(1, Math.round(layer.w)),
    h: Math.max(1, Math.round(layer.h)),
    alpha: clamp(Math.round(layer.alpha), 0, 255),
    rotation: Number.isFinite(layer.rotation) ? layer.rotation : 0,
  };
}

export const useEditorStore = create<EditorStore>((set, get) => ({
  // Initial state
  layers: [],
  animations: [],
  config: defaultConfig,
  selectedLayerIds: [],
  view: { zoom: 0.3, panX: 0, panY: 0 },
  mode: 'select',
  isLoaded: false,
  history: [],
  historyIndex: -1,
  generatedXml: '',
  isPlaying: false,
  playbackTime: 0,
  exportVendor: 'xiaomi',
  outputDirectory: undefined,

  // Layer operations
  setLayers(layers) {
    set({ layers });
  },

  addLayer(layer) {
    set((s) => ({ layers: [...s.layers, normalizeLayerState(layer)] }));
  },

  updateLayer(id, updates) {
    set((s) => ({
      layers: s.layers.map((l) => (l.id === id ? normalizeLayerState({ ...l, ...updates }) : l)),
    }));
  },

  removeLayer(id) {
    set((s) => ({
      layers: s.layers.filter((l) => l.id !== id),
      animations: s.animations.filter((a) => a.layerId !== id),
      selectedLayerIds: s.selectedLayerIds.filter((sid) => sid !== id),
    }));
  },

  reorderLayers(fromIndex, toIndex) {
    set((s) => {
      const layers = [...s.layers];
      const [moved] = layers.splice(fromIndex, 1);
      layers.splice(toIndex, 0, moved);
      return {
        layers: layers.map((l, i) => ({ ...l, zIndex: i })),
      };
    });
  },

  // Selection
  selectLayer(id, multi = false) {
    set((s) => {
      if (multi) {
        const isSelected = s.selectedLayerIds.includes(id);
        return {
          selectedLayerIds: isSelected
            ? s.selectedLayerIds.filter((sid) => sid !== id)
            : [...s.selectedLayerIds, id],
        };
      }
      return { selectedLayerIds: [id] };
    });
  },

  deselectAll() {
    set({ selectedLayerIds: [] });
  },

  // Animation operations
  addAnimation(layerId, type) {
    const newAnim: Animation = {
      id: generateId(),
      type,
      layerId,
      keyframes: [
        { id: generateId(), time: 0, value: type === 'AlphaAnimation' ? 255 : 0 },
        { id: generateId(), time: 1000, value: type === 'AlphaAnimation' ? 128 : type === 'RotationAnimation' ? 360 : 100 },
      ],
      loop: true,
      initPause: false,
    };
    set((s) => ({ animations: [...s.animations, newAnim] }));
  },

  updateAnimation(id, updates) {
    set((s) => ({
      animations: s.animations.map((a) => (a.id === id ? { ...a, ...updates } : a)),
    }));
  },

  removeAnimation(id) {
    set((s) => ({
      animations: s.animations.filter((a) => a.id !== id),
    }));
  },

  addKeyframe(animationId, keyframe) {
    const kf: KeyFrame = { ...keyframe, id: generateId() };
    set((s) => ({
      animations: s.animations.map((a) =>
        a.id === animationId
          ? { ...a, keyframes: [...a.keyframes, kf].sort((a, b) => a.time - b.time) }
          : a
      ),
    }));
  },

  updateKeyframe(animationId, keyframeId, updates) {
    set((s) => ({
      animations: s.animations.map((a) =>
        a.id === animationId
          ? {
              ...a,
              keyframes: a.keyframes
                .map((kf) => (kf.id === keyframeId ? { ...kf, ...updates } : kf))
                .sort((a, b) => a.time - b.time),
            }
          : a
      ),
    }));
  },

  removeKeyframe(animationId, keyframeId) {
    set((s) => ({
      animations: s.animations.map((a) =>
        a.id === animationId
          ? { ...a, keyframes: a.keyframes.filter((kf) => kf.id !== keyframeId) }
          : a
      ),
    }));
  },

  // View
  setZoom(zoom) {
    set({ view: { ...get().view, zoom: Math.max(0.1, Math.min(2, zoom)) } });
  },

  setPan(x, y) {
    set({ view: { ...get().view, panX: x, panY: y } });
  },

  setMode(mode) {
    set({ mode });
  },

  // Config
  setConfig(config) {
    set((s) => ({ config: { ...s.config, ...config } }));
  },

  // Project
  loadProject(layers) {
    set({
      layers,
      animations: [],
      selectedLayerIds: [],
      isLoaded: true,
      history: [],
      historyIndex: -1,
    });
    get().pushHistory('Load PSD');
  },

  reset() {
    set({
      layers: [],
      animations: [],
      selectedLayerIds: [],
      isLoaded: false,
      history: [],
      historyIndex: -1,
      generatedXml: '',
      isPlaying: false,
      playbackTime: 0,
    });
  },

  // History
  pushHistory(description) {
    const { layers, animations, history, historyIndex } = get();
    const entry: HistoryEntry = {
      layers: layers.map((l) => ({ ...l })),
      animations: animations.map((a) => ({ ...a, keyframes: a.keyframes.map((k) => ({ ...k })) })),
      description,
    };
    const newHistory = history.slice(0, historyIndex + 1);
    newHistory.push(entry);
    if (newHistory.length > MAX_HISTORY) newHistory.shift();
    set({ history: newHistory, historyIndex: newHistory.length - 1 });
  },

  undo() {
    const { historyIndex, history } = get();
    if (historyIndex <= 0) return;
    const prev = history[historyIndex - 1];
    set({
      layers: prev.layers,
      animations: prev.animations,
      historyIndex: historyIndex - 1,
    });
  },

  redo() {
    const { historyIndex, history } = get();
    if (historyIndex >= history.length - 1) return;
    const next = history[historyIndex + 1];
    set({
      layers: next.layers,
      animations: next.animations,
      historyIndex: historyIndex + 1,
    });
  },

  // XML
  setGeneratedXml(xml) {
    set({ generatedXml: xml });
  },

  // Playback
  setIsPlaying(playing) {
    set({ isPlaying: playing });
  },

  setPlaybackTime(time) {
    set({ playbackTime: time });
  },

  setExportVendor(vendor) {
    set({ exportVendor: vendor });
  },

  setOutputDirectory(path) {
    set({ outputDirectory: path });
  },
}));
