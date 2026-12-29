import { useEffect, useRef, useState } from "react";
import styled from "styled-components";
import {
  motion,
  useReducedMotion,
  useSpring,
  useTransform,
} from "framer-motion";
import { useJourney } from "./Journey";
import PlanetSurface from "../common/PlanetSurface";
import { canSkip, isShown, onQuality, pixelRatio } from "../common/quality";
import { CANVAS_SCALE, createPlanetRenderer } from "../common/planetRenderer";

const DAY = 150; // seconds per turn
const START = 0.12; // the side it shows first
const MAX_PIXELS = 1200;

const Stage = styled.div`
  position: relative;
  flex: none;
  width: min(68vh, 45vw, 680px);
  aspect-ratio: 1;

  @media (max-width: 992px) {
    width: min(57vw, 30vh, 340px);
  }
`;

const Layer = styled(motion.div)`
  position: absolute;
  inset: 0;
`;

const Planet = styled.div`
  width: 100%;
  height: 100%;
  border-radius: 50%;
  /* Light that the air scatters into the space around it */
  box-shadow: -34px -30px 150px -10px rgba(56, 189, 248, 0.3);
`;

const Globe = styled.canvas`
  position: absolute;
  left: 50%;
  top: 50%;
  width: ${CANVAS_SCALE * 100}%;
  height: ${CANVAS_SCALE * 100}%;
  max-width: none;
  transform: translate(-50%, -50%);
`;

/** The hero's planet. */
export default function HeroScene({ stageRef, started }) {
  const reducedMotion = useReducedMotion();

  // The planet gives way slightly to the pointer, which gives the scene depth
  const pointerX = useSpring(0, { stiffness: 50, damping: 18 });
  const pointerY = useSpring(0, { stiffness: 50, damping: 18 });
  const planetX = useTransform(pointerX, (v) => v * -22);
  const planetY = useTransform(pointerY, (v) => v * -16);

  const { pass } = useJourney();

  useEffect(() => {
    if (reducedMotion || !window.matchMedia("(hover: hover)").matches) return undefined;
    const follow = (e) => {
      pointerX.set((e.clientX / window.innerWidth) * 2 - 1);
      pointerY.set((e.clientY / window.innerHeight) * 2 - 1);
    };
    window.addEventListener("pointermove", follow);
    return () => window.removeEventListener("pointermove", follow);
  }, [reducedMotion, pointerX, pointerY]);

  const globeRef = useRef(null);
  const [simple, setSimple] = useState(false);

  useEffect(() => {
    const canvas = globeRef.current;
    const renderer = canvas && createPlanetRenderer(canvas);
    if (!renderer) {
      setSimple(true);
      return undefined;
    }

    let turn = START;
    let last = 0;
    let frame;
    // The sunlight shifts a little with the pointer, which brings out the relief
    const draw = () => renderer.draw(turn, [pointerX.get(), -pointerY.get()]);
    const step = (now) => {
      frame = requestAnimationFrame(step);
      if (canSkip(now, last)) return;
      turn += Math.min(100, last ? now - last : 0) / (DAY * 1000);
      last = now;
      // Nothing to see once the visitor has flown past it
      if (pass.get() < 0.98 && isShown(canvas)) draw();
    };
    const fit = () => {
      const size = Math.min(MAX_PIXELS, Math.round(canvas.clientWidth * pixelRatio(1.75)));
      if (!size || size === canvas.width) return;
      renderer.resize(size);
      draw();
    };
    fit();
    const resizes = new ResizeObserver(fit);
    resizes.observe(canvas);
    const stopQuality = onQuality(fit);
    // It rests while it is off screen
    const visibility = new IntersectionObserver(([{ isIntersecting }]) => {
      cancelAnimationFrame(frame);
      last = 0;
      if (isIntersecting && !reducedMotion) frame = requestAnimationFrame(step);
    });
    visibility.observe(canvas);
    const giveUp = () => setSimple(true);
    canvas.addEventListener("webglcontextlost", giveUp);

    return () => {
      cancelAnimationFrame(frame);
      resizes.disconnect();
      stopQuality();
      visibility.disconnect();
      canvas.removeEventListener("webglcontextlost", giveUp);
      renderer.dispose();
    };
  }, [reducedMotion, pointerX, pointerY, pass]);

  return (
    <Stage ref={stageRef} aria-hidden="true">
      <Layer
        style={{ x: planetX, y: planetY }}
        initial={reducedMotion ? false : { opacity: 0, scale: 0.55 }}
        animate={started ? { opacity: 1, scale: 1 } : undefined}
        transition={{ duration: 1.8, ease: [0.16, 0.84, 0.3, 1] }}
      >
        <Planet>
          {simple ? <PlanetSurface day={70} /> : <Globe ref={globeRef} />}
        </Planet>
      </Layer>
    </Stage>
  );
}
