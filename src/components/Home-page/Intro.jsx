import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import styled from "styled-components";
import { colors } from "../../data/Colors-data";
import { isArabic } from "../../i18n";
import { cover, isReduced, onQuality, pixelRatio } from "../common/quality";

// Seconds from the start: a galaxy pulls the visitor into its whirl, then the page
// comes into view while stars write the name on it
const PULLED_IN = 2.5;
const WRITING = 2.15;
const WRITTEN = 3.75;
const REVEAL = 2.45;
const CLEAR = 1.1; // how long the dark takes to lift off the page
const FADE = 0.7;

const TWIST = 1.35; // how tightly the arms wind
const NEAREST = 2; // px from the middle where stars are born
const TINTS = ["224, 242, 254", "125, 211, 252", "147, 176, 253", "255, 226, 178"];

const Screen = styled.div`
  position: fixed;
  inset: 0;
  z-index: 3000;
  opacity: ${({ $leaving }) => ($leaving ? 0 : 1)};
  pointer-events: ${({ $leaving }) => ($leaving ? "none" : "auto")};
  transition: opacity ${FADE}s ease;

  /* The dark lifts on its own, so the stars stay bright over the page */
  &::before {
    content: "";
    position: absolute;
    inset: 0;
    background: ${colors.spaceDeep};
    opacity: ${({ $clear }) => ($clear ? 0 : 1)};
    transition: opacity ${CLEAR}s ease;
  }

  canvas {
    position: relative;
    display: block;
    width: 100%;
    height: 100%;
  }
`;

const clamp = (v) => Math.max(0, Math.min(1, v));
const smooth = (from, to, v) => {
  const t = clamp((v - from) / (to - from));
  return t * t * (3 - 2 * t);
};
const pickTint = () => TINTS[Math.floor(Math.random() ** 1.3 * TINTS.length)];

/** Points inside the letters of the hero's name, exactly where the page shows it. */
function traceName(title) {
  const { innerWidth: w, innerHeight: h } = window;
  const sheet = document.createElement("canvas");
  sheet.width = w;
  sheet.height = h;
  const ctx = sheet.getContext("2d", { willReadFrequently: true });
  const style = getComputedStyle(title);
  ctx.font = `${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
  if ("letterSpacing" in ctx) ctx.letterSpacing = style.letterSpacing;
  ctx.textAlign = "left";

  const lines = [...title.children].map((line) => {
    const letters = document.createRange();
    letters.selectNodeContents(line.querySelector("[data-letters]"));
    const { left, width } = letters.getBoundingClientRect();
    return { text: line.textContent.trim(), box: line.getBoundingClientRect(), left, width };
  });
  // On very small screens the name may start below the fold; then it is written in the middle
  const bottom = lines.at(-1).box.bottom;
  const lift = bottom > h - 20 ? bottom - h / 2 - 40 : 0;

  lines.forEach(({ text, box, left, width }) => {
    const size = ctx.measureText(text);
    const content = size.fontBoundingBoxAscent + size.fontBoundingBoxDescent;
    ctx.save();
    ctx.translate(left, box.top - lift + (box.height - content) / 2 + size.fontBoundingBoxAscent);
    ctx.scale(width && size.width ? Math.min(1.08, Math.max(0.92, width / size.width)) : 1, 1);
    ctx.fillText(text, 0, 0);
    ctx.restore();
  });

  const pixels = ctx.getImageData(0, 0, w, h).data;
  const gap = w < 600 ? 1.45 : 1.9;
  const points = [];
  const top = Math.max(0, lines[0].box.top - lift - 10);
  const end = Math.min(h, bottom - lift + 20);
  const right = Math.min(w, Math.max(...lines.map(({ left, width }) => left + width)) + 10);
  const start = Math.max(0, Math.min(...lines.map(({ left }) => left)) - 5);
  for (let y = top; y < end; y += gap) {
    for (let x = start; x < right; x += gap) {
      const px = x + (Math.random() - 0.5) * gap;
      const py = y + (Math.random() - 0.5) * gap;
      if (pixels[(Math.floor(py) * w + Math.floor(px)) * 4 + 3] > 120) points.push([px, py]);
    }
  }
  return { points, lifted: lift > 0 };
}

function createWriters(title) {
  const { innerWidth: w, innerHeight: h } = window;
  const { points, lifted } = traceName(title);
  if (!points.length) return { stars: [], lifted };
  const xs = points.map(([x]) => x);
  const left = Math.min(...xs);
  const span = Math.max(1, Math.max(...xs) - left);
  const stars = points.map(([x, y]) => {
    const angle = Math.random() * Math.PI * 2;
    const reach = (0.25 + Math.random() * 0.55) * Math.hypot(w, h);
    return {
      x,
      y,
      fromX: w / 2 + Math.cos(angle) * reach - x,
      fromY: h / 2 + Math.sin(angle) * reach - y,
      delay: (isArabic ? 1 - (x - left) / span : (x - left) / span) * 0.45 + Math.random() * 0.2,
      size: (w < 600 ? 0.42 : 0.55) + Math.random() ** 9 * 1.5,
      tint: pickTint(),
      phase: Math.random() * 6.28,
    };
  });
  return { stars, lifted };
}

function createWhirl(count) {
  return Array.from({ length: count }, (_, i) => ({
    along: Math.random(),
    // Most stars sit close to one of the two arms
    angle: (i % 2) * Math.PI + (Math.random() + Math.random() + Math.random() - 1.5) * (i % 5 ? 0.85 : 2.4),
    size: 0.35 + Math.random() ** 4 * 1.5,
    light: 0.3 + Math.random() * 0.7,
    tint: pickTint(),
  }));
}

function drawWhirl(ctx, stars, time, w, h) {
  const t = Math.min(time / PULLED_IN, 1.25);
  const reach = Math.hypot(w, h) * 0.6;
  const depth = Math.log(reach / NEAREST);
  const travel = (v) => 0.07 * v + 0.72 * v ** 3.2;
  const spin = (v) => -(0.55 * v + 2.9 * v ** 3);
  // From a tilted galaxy in the distance to a whirl all around the visitor
  const flat = 0.42 + 0.58 * smooth(0.12, 0.72, t);
  const roll = -0.3 * (1 - smooth(0.2, 0.8, t));
  const limit = Math.min(w, h) * 0.52 + reach * 1.2 * smooth(0.18, 0.85, t) ** 1.6;
  const fade = smooth(0, 0.16, t) * (1 - smooth(0.9, 1.22, t));
  if (fade <= 0) return;
  const [cosRoll, sinRoll] = [Math.cos(roll), Math.sin(roll)];
  const place = (star, at) => {
    const u = star.along + travel(at);
    const r = NEAREST * Math.exp((u % 1) * depth);
    const angle = star.angle + TWIST * Math.log(r) + spin(at);
    const x = Math.cos(angle) * r;
    const y = Math.sin(angle) * r * flat;
    return { r, lap: Math.floor(u), x: w / 2 + x * cosRoll - y * sinRoll, y: h / 2 + x * sinRoll + y * cosRoll };
  };

  // The heart of the galaxy; it swells slowly, without a flash
  const heart = Math.min(w, h) * (0.16 + 0.34 * smooth(0.35, 1, t));
  ctx.save();
  ctx.translate(w / 2, h / 2);
  ctx.rotate(roll);
  ctx.scale(1, flat);
  const glow = ctx.createRadialGradient(0, 0, 0, 0, 0, heart);
  glow.addColorStop(0, `rgba(255, 240, 214, ${0.6 * fade})`);
  glow.addColorStop(0.18, `rgba(250, 204, 140, ${0.26 * fade})`);
  glow.addColorStop(0.5, `rgba(56, 110, 230, ${0.12 * fade})`);
  glow.addColorStop(1, "rgba(1, 5, 16, 0)");
  ctx.fillStyle = glow;
  ctx.fillRect(-heart, -heart, heart * 2, heart * 2);
  ctx.restore();

  ctx.lineCap = "round";
  const tail = 0.012 + 0.02 * smooth(0.45, 1, t);
  stars.forEach((star) => {
    const now = place(star, t);
    if (now.r > limit) return;
    const before = place(star, Math.max(0, t - tail));
    const near = now.r / reach;
    const alpha = fade * star.light * smooth(limit, limit * 0.55, now.r) * smooth(NEAREST, NEAREST * 6, now.r);
    ctx.strokeStyle = `rgba(${star.tint}, ${alpha})`;
    ctx.lineWidth = star.size * (0.8 + near * 2.6);
    ctx.beginPath();
    // A star that has just been born again has no tail yet
    if (before.lap === now.lap) ctx.moveTo(before.x, before.y);
    else ctx.moveTo(now.x, now.y);
    ctx.lineTo(now.x + 0.01, now.y);
    ctx.stroke();
  });
}

function drawName(ctx, writers, time) {
  writers.forEach((star) => {
    const t = clamp((time - WRITING - star.delay) / (WRITTEN - WRITING - 0.65));
    if (t <= 0) return;
    const left = (1 - t) ** 3;
    const swing = left * 1.5;
    const [cos, sin] = [Math.cos(swing), Math.sin(swing)];
    const dx = star.fromX * left;
    const dy = star.fromY * left;
    const x = star.x + dx * cos - dy * sin;
    const y = star.y + dx * sin + dy * cos;
    const twinkle = 0.82 + 0.18 * Math.sin(time * 7 + star.phase);
    const size = star.size * (1 + left * 1.8);
    ctx.fillStyle = `rgba(${star.tint}, ${smooth(0, 0.25, t) * twinkle})`;
    // Squares are much faster, and at this size nobody can tell
    if (size < 1) {
      ctx.fillRect(x - size, y - size, size * 2, size * 2);
      return;
    }
    ctx.beginPath();
    ctx.arc(x, y, size, 0, Math.PI * 2);
    ctx.fill();
  });
}

/** Quiet stars far away, so space is never empty. */
function drawSky(ctx, sky, time, w, h) {
  const fade = 0.55 * smooth(0, 0.6, time);
  sky.forEach(({ x, y, size, phase }) => {
    ctx.fillStyle = `rgba(200, 225, 255, ${fade * (0.6 + 0.4 * Math.sin(time * 1.6 + phase))})`;
    ctx.fillRect(x * w, y * h, size, size);
  });
}

/**
 * Opening shot. `onReveal` is called when the page may start to appear, `onWritten` when the
 * stars have finished the name, `onEnd` when this can go.
 * It always plays to the end.
 */
export default function Intro({ titleRef, onReveal, onWritten, onEnd }) {
  const canvasRef = useRef(null);
  const [clear, setClear] = useState(false);
  const [leaving, setLeaving] = useState(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas.getContext("2d");
    const root = document.getElementById("root");
    const html = document.documentElement;
    let { innerWidth: w, innerHeight: h } = window;
    const stars = createWhirl(w < 600 ? 1500 : isReduced() ? 2000 : 3200);
    const sky = Array.from({ length: Math.round((w * h) / 5200) }, () => ({
      x: Math.random(),
      y: Math.random(),
      size: 0.6 + Math.random() ** 4 * 1.4,
      phase: Math.random() * 6.28,
    }));
    let writers = null;
    let fontReady = false;
    let time = 0;
    let last = 0;
    let frame;
    let endTimer;
    let revealed = false;
    let finished = false;

    // It ends on the hero, also after reloading further down
    window.scrollTo({ top: 0, behavior: "instant" });
    root.inert = true;
    const uncover = cover();
    html.style.overflow = "hidden";

    const reveal = () => {
      if (revealed) return;
      revealed = true;
      uncover();
      setClear(true);
      onReveal();
    };

    const finish = () => {
      if (finished) return;
      finished = true;
      reveal();
      root.inert = false;
      html.style.overflow = "";
      setLeaving(true);
      onWritten();
      endTimer = setTimeout(onEnd, FADE * 1000 + 60);
    };

    const fit = () => {
      ({ innerWidth: w, innerHeight: h } = window);
      const ratio = pixelRatio(1.75);
      canvas.width = Math.round(w * ratio);
      canvas.height = Math.round(h * ratio);
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      if (writers) writers = createWriters(titleRef.current);
    };
    fit();

    const style = getComputedStyle(titleRef.current);
    document.fonts
      .load(`${style.fontWeight} ${style.fontSize} ${style.fontFamily}`, titleRef.current.textContent)
      .catch(() => {})
      .then(() => {
        fontReady = true;
      });

    const step = (now) => {
      frame = requestAnimationFrame(step);
      time += last ? Math.min(50, now - last) / 1000 : 0;
      last = now;
      if (!writers && time > WRITING - 0.35 && (fontReady || time > WRITING - 0.05)) {
        window.scrollTo({ top: 0, behavior: "instant" });
        writers = createWriters(titleRef.current);
      }
      ctx.clearRect(0, 0, w, h);
      ctx.globalCompositeOperation = "lighter";
      drawSky(ctx, sky, time, w, h);
      drawWhirl(ctx, stars, time, w, h);
      if (writers) drawName(ctx, writers.stars, time);
      // A name written in the middle would cover the page, so there the page waits for it
      if (time > REVEAL && !writers?.lifted) reveal();
      if (time > WRITTEN) finish();
    };
    frame = requestAnimationFrame(step);

    // Never keeps anyone waiting, even if the animation cannot run
    const safety = setTimeout(finish, 9000);
    window.addEventListener("resize", fit);
    const stopQuality = onQuality(fit);

    return () => {
      cancelAnimationFrame(frame);
      clearTimeout(safety);
      clearTimeout(endTimer);
      window.removeEventListener("resize", fit);
      stopQuality();
      uncover();
      root.inert = false;
      html.style.overflow = "";
    };
  }, [titleRef, onReveal, onWritten, onEnd]);

  return createPortal(
    <Screen $clear={clear} $leaving={leaving}>
      <canvas ref={canvasRef} aria-hidden="true" />
    </Screen>,
    document.body
  );
}
