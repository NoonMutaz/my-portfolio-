import { useEffect, useRef } from "react";
import PropTypes from "prop-types";
import styled from "styled-components";
import { useReducedMotion } from "framer-motion";
import { isShown } from "./quality";

const FRAME_MS = 1000 / 24;
const TINTS = ["255, 255, 255", "224, 242, 254", "165, 216, 255", "255, 232, 190"];

const Host = styled.span`
  position: relative;
  display: inline-block;

  canvas {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    pointer-events: none;
  }
`;

/** Draws the element's words on a sheet of the same size, exactly where the browser put them. */
function drawLetters(letters, box, ratio = 1) {
  const sheet = document.createElement("canvas");
  sheet.width = Math.max(1, Math.ceil(box.width * ratio));
  sheet.height = Math.max(1, Math.ceil(box.height * ratio));
  const ctx = sheet.getContext("2d", { willReadFrequently: true });
  ctx.scale(ratio, ratio);
  const style = getComputedStyle(letters);
  ctx.font = `${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
  if ("letterSpacing" in ctx && style.letterSpacing !== "normal") ctx.letterSpacing = style.letterSpacing;

  ctx.textAlign = "left";
  ctx.direction = style.direction;

  const node = letters.firstChild;
  const range = document.createRange();
  for (const { 0: word, index } of node.data.matchAll(/\S+/g)) {
    range.setStart(node, index);
    range.setEnd(node, index + word.length);
    const rect = range.getBoundingClientRect();
    const size = ctx.measureText(word);
    const content = size.fontBoundingBoxAscent + size.fontBoundingBoxDescent;
    ctx.save();
    ctx.translate(rect.left - box.left, rect.top - box.top + (rect.height - content) / 2 + size.fontBoundingBoxAscent);
    ctx.scale(size.width ? rect.width / size.width : 1, 1);
    ctx.fillText(word, 0, 0);
    ctx.restore();
  }
  return sheet;
}

/** Returns a function that tells how much of a letter covers a point. */
function traceLetters(letters, box) {
  const sheet = drawLetters(letters, box);
  const w = sheet.width;
  const { data } = sheet.getContext("2d").getImageData(0, 0, w, sheet.height);
  return (x, y) => data[(Math.floor(y) * w + Math.floor(x)) * 4 + 3] ?? 0;
}

/**
 * Text written in star dust: the letters stay underneath as normal, readable text.
 * `gap` is the distance between stars in px, `size` the radius of the smallest ones.
 */
export default function StarText({ children, className, gap = 2, size = 0.6, glints = 5 }) {
  const hostRef = useRef(null);
  const lettersRef = useRef(null);
  const canvasRef = useRef(null);
  const reducedMotion = useReducedMotion();

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas.getContext("2d");
    const dust = document.createElement("canvas");
    let stars = [];
    let sparks = [];
    let box;
    let ratio;
    let frame;
    let drawn = 0;
    let alive = true;

    const light = () => ({ star: stars[Math.floor(Math.random() * stars.length)], born: performance.now() + Math.random() * 2600 });

    const draw = (now) => {
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      if (!dust.width || !stars.length) return;
      ctx.drawImage(dust, 0, 0);
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      // A few stars at a time light up and fade again
      sparks.forEach((spark, i) => {
        const age = (now - spark.born) / 1500;
        if (age < 0) return;
        if (age > 1) {
          sparks[i] = light();
          return;
        }
        const glow = Math.sin(age * Math.PI);
        const { x, y } = spark.star;
        const arm = (1.6 + size * 4.5) * glow;
        ctx.fillStyle = `rgba(255, 255, 255, ${0.9 * glow})`;
        ctx.beginPath();
        ctx.moveTo(x, y - arm);
        ctx.quadraticCurveTo(x, y, x + arm, y);
        ctx.quadraticCurveTo(x, y, x, y + arm);
        ctx.quadraticCurveTo(x, y, x - arm, y);
        ctx.quadraticCurveTo(x, y, x, y - arm);
        ctx.fill();
      });
    };

    const build = () => {
      box = hostRef.current.getBoundingClientRect();
      if (!alive || !box.width) return;
      ratio = Math.min(Math.max(window.devicePixelRatio, 1), 2);
      canvas.width = dust.width = Math.round(box.width * ratio);
      canvas.height = dust.height = Math.round(box.height * ratio);
      const inside = traceLetters(lettersRef.current, box);
      stars = [];
      for (let y = 0; y < box.height; y += gap) {
        for (let x = 0; x < box.width; x += gap) {
          const px = x + Math.random() * gap;
          const py = y + Math.random() * gap;
          if (px < box.width && py < box.height && inside(px, py) > 150) stars.push({ x: px, y: py });
        }
      }
      const paint = dust.getContext("2d");
      paint.setTransform(ratio, 0, 0, ratio, 0, 0);
      stars.forEach(({ x, y }) => {
        const r = size * (0.7 + Math.random() ** 6 * 1.5);
        paint.fillStyle = `rgba(${TINTS[Math.floor(Math.random() ** 1.4 * TINTS.length)]}, ${0.45 + Math.random() * 0.55})`;
        paint.beginPath();
        paint.arc(x, y, r, 0, Math.PI * 2);
        paint.fill();
      });
      sparks = stars.length && !reducedMotion ? Array.from({ length: glints }, light) : [];
      draw(performance.now());
    };

    const step = (now) => {
      frame = requestAnimationFrame(step);
      if (now - drawn < FRAME_MS - 4 || !isShown(canvas)) return;
      drawn = now;
      draw(now);
    };

    build();
    document.fonts.ready.then(build);
    document.fonts.addEventListener("loadingdone", build);
    const resizes = new ResizeObserver(([{ contentRect }]) => {
      if (Math.abs(contentRect.width - (box?.width ?? 0)) > 0.5 || Math.abs(contentRect.height - (box?.height ?? 0)) > 0.5) build();
    });
    resizes.observe(hostRef.current);
    const visibility = new IntersectionObserver(([{ isIntersecting }]) => {
      cancelAnimationFrame(frame);
      if (isIntersecting && !reducedMotion) frame = requestAnimationFrame(step);
    });
    visibility.observe(canvas);

    return () => {
      alive = false;
      cancelAnimationFrame(frame);
      document.fonts.removeEventListener("loadingdone", build);
      resizes.disconnect();
      visibility.disconnect();
    };
  }, [children, gap, size, glints, reducedMotion]);

  return (
    <Host ref={hostRef} className={className}>
      <span ref={lettersRef} data-letters>
        {children}
      </span>
      <canvas ref={canvasRef} aria-hidden="true" />
    </Host>
  );
}

StarText.propTypes = {
  children: PropTypes.string.isRequired,
  className: PropTypes.string,
  gap: PropTypes.number,
  size: PropTypes.number,
  glints: PropTypes.number,
};
