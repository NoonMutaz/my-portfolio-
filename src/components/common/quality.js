// Keeps the site smooth on weaker devices. Everything that paints asks here how sharp it may be;
// when frames take too long, the whole sky steps down together.

// Share of the full sharpness at each level
const SHARPNESS = [1, 0.7, 0.5];
const LOWEST = SHARPNESS.length - 1;
const SAMPLE = 40; // frames
const SLOW_MS = 26;
const SETTLE_MS = 700; // after loading or stepping down
const CALM_FRAME_MS = 1000 / 30;
const KEY = "sky-quality";

const listeners = new Set();
const remembered = () => {
  try {
    return Number(sessionStorage.getItem(KEY)) || 0;
  } catch {
    return 0;
  }
};
// Tablets have a lot of pixels for the graphics chip they come with
const isTablet = window.matchMedia("(pointer: coarse) and (min-width: 600px) and (min-height: 600px)").matches;
let level = Math.min(LOWEST, Math.max(remembered(), isTablet ? 1 : 0));

const apply = () => {
  document.documentElement.dataset.quality = level;
};
apply();

export const isReduced = () => level > 0;

/** Canvas pixels per CSS pixel, at most `max` on the best screens. */
export const pixelRatio = (max) => {
  const full = Math.min(window.devicePixelRatio || 1, max);
  return Math.max(Math.min(full, 0.8), full * SHARPNESS[level]);
};

/** Calls `fn` when the level changes. Returns a function that stops it. */
export const onQuality = (fn) => {
  listeners.add(fn);
  return () => listeners.delete(fn);
};

/** Slow scenery does not need every frame on a weaker device. */
export const canSkip = (now, drawn) => level > 0 && now - drawn < CALM_FRAME_MS - 4;

// While something opaque fills the window, the page behind it rests
let covers = 0;
export const cover = () => {
  covers += 1;
  document.documentElement.dataset.covered = "";
  let lifted = false;
  return () => {
    if (lifted) return;
    lifted = true;
    covers -= 1;
    if (!covers) delete document.documentElement.dataset.covered;
  };
};

/** Whether painting this canvas would make any difference. */
export const isShown = (canvas) =>
  !covers && canvas.checkVisibility?.({ opacityProperty: true, visibilityProperty: true }) !== false;

const watch = () => {
  let last = 0;
  let resumeAt = performance.now() + SETTLE_MS;
  let times = [];
  const step = (now) => {
    if (level === LOWEST) return;
    requestAnimationFrame(step);
    const took = now - last;
    last = now;
    if (now < resumeAt) return;
    times.push(took);
    if (times.length < SAMPLE && now - resumeAt < 2500) return;
    // The middle one, so a single hiccup does not count
    const usual = times.sort((a, b) => a - b)[Math.floor(times.length / 2)];
    times = [];
    resumeAt = now;
    if (usual < SLOW_MS) return;
    level += 1;
    resumeAt = now + SETTLE_MS;
    apply();
    try {
      sessionStorage.setItem(KEY, level);
    } catch {
      // Private windows may refuse; it is measured again next time
    }
    listeners.forEach((fn) => fn());
  };
  requestAnimationFrame(step);
  document.addEventListener("visibilitychange", () => {
    times = [];
    resumeAt = performance.now() + SETTLE_MS;
  });
};
if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) watch();
