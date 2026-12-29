import { useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import styled from "styled-components";
import { useReducedMotion } from "framer-motion";
import { isShown } from "./quality";
import { createSpinner, drawStill, requestTexture } from "./planetTexture";

export const planetPalettes = {
  sky: ["#7dd3fc", "#2b9fe0", "#5cbcf2", "#1478bd", "#0b4f86"],
  indigo: ["#a5b4fc", "#5b6ee0", "#8394f5", "#3f4fb8", "#262f7d"],
  teal: ["#99f6e4", "#21a99b", "#5fd4c6", "#12776f", "#0a4a4a"],
  violet: ["#d8b4fe", "#8b5cd6", "#b48af0", "#6437a8", "#3a1f6e"],
  steel: ["#cbd5e1", "#6f8fb3", "#a3bad4", "#456382", "#263b55"],
};

const FRAME_MS = 1000 / 30;

// How far each planet has turned. Shared by every view of a planet, so its close-up
// shows the same side as the planet on the map.
const turns = new Map();
const turnOf = (key) => {
  if (!turns.has(key)) turns.set(key, { turn: 0, last: 0 });
  return turns.get(key);
};
const advance = (state, now, day) => {
  state.turn += Math.min(100, Math.max(0, now - state.last)) / (day * 1000);
  state.last = now;
  return state.turn;
};

const Globe = styled.span`
  position: relative;
  display: block;
  width: 100%;
  height: 100%;
  overflow: hidden;
  border-radius: 50%;
  background: linear-gradient(162deg, ${({ $stops }) => $stops.join(", ")});

  canvas,
  svg {
    position: absolute;
    inset: 0;
    display: block;
    width: 100%;
    height: 100%;
  }

  canvas {
    opacity: ${({ $ready }) => ($ready ? 1 : 0)};
    transition: opacity 0.6s ease;
  }
`;

/**
 * Round planet with cloud bands, turning on its own axis once every `day` seconds.
 * With `still` it is a large, sharp picture of the side currently facing the viewer.
 */
export default function PlanetSurface({ palette = "sky", seed = 11, day = 44, spinning = true, still = false }) {
  const id = `planet${useId().replace(/:/g, "")}`;
  const canvasRef = useRef(null);
  const reducedMotion = useReducedMotion();
  const [texture, setTexture] = useState(null);
  const stops = planetPalettes[palette];
  const key = `${palette}-${seed}`;

  useLayoutEffect(() => requestTexture(stops, seed, setTexture), [stops, seed]);

  useLayoutEffect(() => {
    if (texture && still) drawStill(canvasRef.current, texture, 560, turnOf(key).turn);
  }, [texture, still, key]);

  const drawRef = useRef(null);
  useLayoutEffect(() => {
    if (!texture || still) return undefined;
    const canvas = canvasRef.current;
    const fit = () => {
      // The clouds are soft, so very large planets do not need every pixel
      const size = Math.min(520, Math.round(canvas.clientWidth * Math.min(window.devicePixelRatio, 1.5)));
      if (!size || size === canvas.width) return;
      drawRef.current = createSpinner(canvas, texture, size);
      drawRef.current(turnOf(key).turn);
    };
    fit();
    const observer = new ResizeObserver(fit);
    observer.observe(canvas);
    return () => observer.disconnect();
  }, [texture, still, key]);

  useEffect(() => {
    if (!texture || still || !spinning || reducedMotion) return undefined;
    let frame;
    let drawn = 0;
    const step = (now) => {
      frame = requestAnimationFrame(step);
      if (now - drawn < FRAME_MS - 4 || !isShown(canvasRef.current)) return;
      drawn = now;
      drawRef.current?.(advance(turnOf(key), now, day));
    };
    // Planets that are off screen rest
    const observer = new IntersectionObserver(([{ isIntersecting }]) => {
      cancelAnimationFrame(frame);
      if (isIntersecting) frame = requestAnimationFrame(step);
    });
    observer.observe(canvasRef.current);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
    };
  }, [texture, still, spinning, reducedMotion, key, day]);

  return (
    <Globe $stops={stops} $ready={Boolean(texture)} aria-hidden="true">
      <canvas ref={canvasRef} />
      {/* Light and atmosphere stay put while the surface turns underneath */}
      <svg viewBox="0 0 200 200">
        <defs>
          <radialGradient id={`${id}-shade`} cx="0.3" cy="0.28" r="0.85">
            <stop offset="0" stopColor="#010510" stopOpacity="0" />
            <stop offset="0.4" stopColor="#010510" stopOpacity="0.12" />
            <stop offset="0.72" stopColor="#010510" stopOpacity="0.78" />
            <stop offset="1" stopColor="#010510" stopOpacity="0.97" />
          </radialGradient>
          <radialGradient id={`${id}-rim`} cx="0.54" cy="0.54" r="0.54">
            <stop offset="0.84" stopColor={stops[0]} stopOpacity="0" />
            <stop offset="1" stopColor={stops[0]} stopOpacity="0.75" />
          </radialGradient>
        </defs>
        <circle cx="100" cy="100" r="101" fill={`url(#${id}-shade)`} />
        <circle cx="100" cy="100" r="101" fill={`url(#${id}-rim)`} />
      </svg>
    </Globe>
  );
}
