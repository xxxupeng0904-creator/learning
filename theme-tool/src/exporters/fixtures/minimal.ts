import type { Animation, Layer, LockscreenConfig } from '../../types';

export const minimalLayers: Layer[] = [
  {
    id: 'bg',
    name: 'lock_bg',
    type: 'image',
    x: 0,
    y: 0,
    w: 1080,
    h: 2400,
    rotation: 0,
    alpha: 255,
    visible: true,
    src: 'lock_bg.png',
    align: 'left',
    alignV: 'top',
    locked: false,
    zIndex: 0,
  },
  {
    id: 'time',
    name: 'time_text',
    type: 'datetime',
    x: 540,
    y: 420,
    w: 200,
    h: 80,
    rotation: 0,
    alpha: 255,
    visible: true,
    format: 'HH:mm',
    fontSize: 72,
    color: '#FFFFFFFF',
    align: 'center',
    alignV: 'top',
    locked: false,
    zIndex: 1,
  },
];

export const minimalAnimations: Animation[] = [];

export const minimalConfig: LockscreenConfig = {
  version: 1,
  frameRate: 60,
  screenWidth: 1080,
  useHardwareCanvas: true,
};
