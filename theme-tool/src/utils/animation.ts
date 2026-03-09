import type { Animation, KeyFrame, EaseType } from '../types';

// ============================================
// Easing Functions (matching MAML easeTypes)
// ============================================

const PI = Math.PI;
const HALF_PI = PI / 2;

const easingFunctions: Record<string, (t: number) => number> = {
  Linear: (t) => t,

  SineEaseIn: (t) => 1 - Math.cos(t * HALF_PI),
  SineEaseOut: (t) => Math.sin(t * HALF_PI),
  SineEaseInOut: (t) => -(Math.cos(PI * t) - 1) / 2,

  QuadEaseIn: (t) => t * t,
  QuadEaseOut: (t) => 1 - (1 - t) * (1 - t),
  QuadEaseInOut: (t) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2),

  CubicEaseIn: (t) => t * t * t,
  CubicEaseOut: (t) => 1 - Math.pow(1 - t, 3),
  CubicEaseInOut: (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2),

  QuartEaseIn: (t) => t * t * t * t,
  QuartEaseOut: (t) => 1 - Math.pow(1 - t, 4),
  QuartEaseInOut: (t) => (t < 0.5 ? 8 * t * t * t * t : 1 - Math.pow(-2 * t + 2, 4) / 2),

  QuintEaseIn: (t) => t * t * t * t * t,
  QuintEaseOut: (t) => 1 - Math.pow(1 - t, 5),
  QuintEaseInOut: (t) => (t < 0.5 ? 16 * t * t * t * t * t : 1 - Math.pow(-2 * t + 2, 5) / 2),

  ExpoEaseIn: (t) => (t === 0 ? 0 : Math.pow(2, 10 * t - 10)),
  ExpoEaseOut: (t) => (t === 1 ? 1 : 1 - Math.pow(2, -10 * t)),
  ExpoEaseInOut: (t) =>
    t === 0 ? 0 : t === 1 ? 1 : t < 0.5 ? Math.pow(2, 20 * t - 10) / 2 : (2 - Math.pow(2, -20 * t + 10)) / 2,

  CircEaseIn: (t) => 1 - Math.sqrt(1 - Math.pow(t, 2)),
  CircEaseOut: (t) => Math.sqrt(1 - Math.pow(t - 1, 2)),
  CircEaseInOut: (t) =>
    t < 0.5 ? (1 - Math.sqrt(1 - Math.pow(2 * t, 2))) / 2 : (Math.sqrt(1 - Math.pow(-2 * t + 2, 2)) + 1) / 2,

  BackEaseIn: (t) => {
    const c1 = 1.70158;
    const c3 = c1 + 1;
    return c3 * t * t * t - c1 * t * t;
  },
  BackEaseOut: (t) => {
    const c1 = 1.70158;
    const c3 = c1 + 1;
    return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
  },
  BackEaseInOut: (t) => {
    const c1 = 1.70158;
    const c2 = c1 * 1.525;
    return t < 0.5
      ? (Math.pow(2 * t, 2) * ((c2 + 1) * 2 * t - c2)) / 2
      : (Math.pow(2 * t - 2, 2) * ((c2 + 1) * (t * 2 - 2) + c2) + 2) / 2;
  },

  ElasticEaseIn: (t) => {
    const c4 = (2 * PI) / 3;
    return t === 0 ? 0 : t === 1 ? 1 : -Math.pow(2, 10 * t - 10) * Math.sin((t * 10 - 10.75) * c4);
  },
  ElasticEaseOut: (t) => {
    const c4 = (2 * PI) / 3;
    return t === 0 ? 0 : t === 1 ? 1 : Math.pow(2, -10 * t) * Math.sin((t * 10 - 0.75) * c4) + 1;
  },
  ElasticEaseInOut: (t) => {
    const c5 = (2 * PI) / 4.5;
    return t === 0
      ? 0
      : t === 1
        ? 1
        : t < 0.5
          ? -(Math.pow(2, 20 * t - 10) * Math.sin((20 * t - 11.125) * c5)) / 2
          : (Math.pow(2, -20 * t + 10) * Math.sin((20 * t - 11.125) * c5)) / 2 + 1;
  },

  BounceEaseIn: (t) => 1 - bounceOut(1 - t),
  BounceEaseOut: bounceOut,
  BounceEaseInOut: (t) =>
    t < 0.5 ? (1 - bounceOut(1 - 2 * t)) / 2 : (1 + bounceOut(2 * t - 1)) / 2,
};

function bounceOut(t: number): number {
  const n1 = 7.5625;
  const d1 = 2.75;
  if (t < 1 / d1) return n1 * t * t;
  if (t < 2 / d1) return n1 * (t -= 1.5 / d1) * t + 0.75;
  if (t < 2.5 / d1) return n1 * (t -= 2.25 / d1) * t + 0.9375;
  return n1 * (t -= 2.625 / d1) * t + 0.984375;
}

export function getEasingFunction(easeType?: EaseType): (t: number) => number {
  if (!easeType || !easingFunctions[easeType]) return easingFunctions.Linear;
  return easingFunctions[easeType];
}

/**
 * Interpolate between two keyframes at a given time
 */
function interpolate(kf1: KeyFrame, kf2: KeyFrame, time: number): number {
  if (kf1.time === kf2.time) return kf1.value ?? 0;
  const t = (time - kf1.time) / (kf2.time - kf1.time);
  const eased = getEasingFunction(kf1.easeType)(Math.max(0, Math.min(1, t)));
  const v1 = kf1.value ?? 0;
  const v2 = kf2.value ?? 0;
  return v1 + (v2 - v1) * eased;
}

/**
 * Evaluate an animation at a given time, returning the current property values
 */
export function evaluateAnimation(
  animation: Animation,
  time: number
): { value?: number; x?: number; y?: number; w?: number; h?: number } {
  const { keyframes, loop } = animation;
  if (keyframes.length === 0) return {};

  const sorted = [...keyframes].sort((a, b) => a.time - b.time);
  const totalDuration = sorted[sorted.length - 1].time;

  if (totalDuration <= 0) {
    return {
      value: sorted[0].value,
      x: sorted[0].x,
      y: sorted[0].y,
      w: sorted[0].w,
      h: sorted[0].h,
    };
  }

  // Handle looping
  let currentTime = time;
  if (loop) {
    currentTime = time % totalDuration;
  } else {
    currentTime = Math.min(time, totalDuration);
  }

  // Find the two keyframes around the current time
  let kfBefore = sorted[0];
  let kfAfter = sorted[sorted.length - 1];

  for (let i = 0; i < sorted.length - 1; i++) {
    if (currentTime >= sorted[i].time && currentTime <= sorted[i + 1].time) {
      kfBefore = sorted[i];
      kfAfter = sorted[i + 1];
      break;
    }
  }

  if (animation.type === 'PositionAnimation') {
    const t =
      kfAfter.time === kfBefore.time
        ? 0
        : (currentTime - kfBefore.time) / (kfAfter.time - kfBefore.time);
    const eased = getEasingFunction(kfBefore.easeType)(Math.max(0, Math.min(1, t)));
    return {
      x: (kfBefore.x ?? 0) + ((kfAfter.x ?? 0) - (kfBefore.x ?? 0)) * eased,
      y: (kfBefore.y ?? 0) + ((kfAfter.y ?? 0) - (kfBefore.y ?? 0)) * eased,
    };
  }

  if (animation.type === 'SizeAnimation') {
    const t =
      kfAfter.time === kfBefore.time
        ? 0
        : (currentTime - kfBefore.time) / (kfAfter.time - kfBefore.time);
    const eased = getEasingFunction(kfBefore.easeType)(Math.max(0, Math.min(1, t)));
    return {
      w: (kfBefore.w ?? 0) + ((kfAfter.w ?? 0) - (kfBefore.w ?? 0)) * eased,
      h: (kfBefore.h ?? 0) + ((kfAfter.h ?? 0) - (kfBefore.h ?? 0)) * eased,
    };
  }

  return { value: interpolate(kfBefore, kfAfter, currentTime) };
}

/** List of all available ease types for UI */
export const EASE_TYPES: EaseType[] = [
  'Linear',
  'SineEaseIn', 'SineEaseOut', 'SineEaseInOut',
  'QuadEaseIn', 'QuadEaseOut', 'QuadEaseInOut',
  'CubicEaseIn', 'CubicEaseOut', 'CubicEaseInOut',
  'QuartEaseIn', 'QuartEaseOut', 'QuartEaseInOut',
  'QuintEaseIn', 'QuintEaseOut', 'QuintEaseInOut',
  'ExpoEaseIn', 'ExpoEaseOut', 'ExpoEaseInOut',
  'CircEaseIn', 'CircEaseOut', 'CircEaseInOut',
  'BackEaseIn', 'BackEaseOut', 'BackEaseInOut',
  'ElasticEaseIn', 'ElasticEaseOut', 'ElasticEaseInOut',
  'BounceEaseIn', 'BounceEaseOut', 'BounceEaseInOut',
];
