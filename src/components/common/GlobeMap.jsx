import { useCallback, useEffect, useId, useRef, useState } from "react";
import styled from "styled-components";
import { useReducedMotion } from "framer-motion";
import { isArabic } from "../../i18n";
import Pager from "./Pager";
import { planetPalettes } from "./PlanetSurface";
import { createGlobeRenderer, GLOBE_CANVAS } from "./globeRenderer";
import { paintWorld } from "./worldEngine";
import { isReduced, pixelRatio } from "./quality";

// The globe is measured in map units, like the flat maps: the frame is 360 wide and the globe nearly fills it.
const FRAME = 360;
const RADIUS = 176;
// Angle between two neighbouring continents. The far side is never seen, so there can be more than
// three of them: the picture around the globe is simply longer than one real turn.
const STEP = (Math.PI * 2) / 3;
const SLOT = STEP * RADIUS;
const WORLD_HEIGHT = Math.PI * RADIUS;
// Arabic reads the other way, so the next continent comes from the left
const FORWARD = isArabic ? -1 : 1;
// The planet flies in and the panel settles before the globe takes over from it
const ENTRANCE_MS = 850;

// Room for a bigger globe with the buttons on either side of it
const WIDE = "(min-width: 900px)";

const Wrap = styled.div`
  /* Leaves out most of the panel's bottom padding, so everything fits in one screen */
  margin: -0.75rem 0 -2.5rem;

  @media ${WIDE} {
    display: grid;
    grid-template-columns: 1fr auto 1fr;
    align-items: center;
    column-gap: clamp(1rem, 3vw, 3rem);
  }
`;

const Frame = styled.div`
  position: relative;
  width: min(100%, 440px, max(312px, calc(100dvh - 430px)));
  aspect-ratio: 1;
  margin: 0 auto 1rem;

  @media ${WIDE} {
    grid-area: 1 / 2;
    width: clamp(312px, calc(100dvh - 308px), 680px);
    margin-bottom: 0.5rem;
  }
  container-type: inline-size;
  user-select: none;
  -webkit-user-select: none;
  cursor: grab;
  opacity: ${({ $ready }) => ($ready ? 1 : 0)};
  transition: opacity 0.5s ease;

  &:active {
    cursor: grabbing;
  }

  canvas {
    position: absolute;
    left: 50%;
    top: 50%;
    width: ${((RADIUS * 2) / FRAME) * GLOBE_CANVAS * 100}%;
    height: ${((RADIUS * 2) / FRAME) * GLOBE_CANVAS * 100}%;
    transform: translate(-50%, -50%);
    pointer-events: none;
  }

  a,
  img {
    -webkit-user-drag: none;
  }
`;

/* On a wide screen its parts take their own places around the globe */
const Turner = styled(Pager)`
  @media ${WIDE} {
    display: contents;

    > button {
      grid-row: 1;
      flex: none;
      width: min(100%, 230px);
      justify-content: space-between;
    }

    > button:first-child {
      grid-column: 1;
      justify-self: end;
    }

    > button:last-child {
      grid-column: 3;
      justify-self: start;
    }

    > span {
      grid-area: 2 / 2;
      justify-self: center;
    }

    [data-previous] {
      display: flex;
      flex: 1;
    }
  }
`;

const Side = styled.section`
  ul,
  ol {
    margin: 0;
    padding: 0;
    list-style: none;
  }
`;

const Spot = styled.div`
  position: absolute;
  left: 50%;
  top: 50%;
  width: 0;
  height: 0;
  will-change: transform, opacity;

  /* Without this, right-to-left pages hang the content on the other side of the spot */
  > * {
    left: 0;
    top: 0;
  }
`;

/** Something standing on the globe, `x` and `y` map units from the middle of its continent. `flat` is for blocks of text. */
export function Pin({ x, y, flat, ...props }) {
  return <Spot data-x={x} data-y={y} data-flat={flat ? "" : undefined} {...props} />;
}

const wrap = (i, count) => ((i % count) + count) % count;

/**
 * A world to turn by hand, one continent facing the visitor at a time.
 * `sides` are `{ id, name, radius, core?, cities: [{ x, y }] }` with places relative to the continent's middle,
 * and `children(side, index)` returns the pins on one of them. Drag, scroll or use the buttons to turn it.
 */
export default function GlobeMap({ sides, palette, ground, tones, routes, labels, children }) {
  const id = useId();
  const frameRef = useRef(null);
  const canvasRef = useRef(null);
  const globe = useRef(null);
  const reducedMotion = useReducedMotion();
  const [ready, setReady] = useState(false);
  const [facing, setFacing] = useState(0);
  // `at` counts continents and keeps growing past the last one, so the globe never winds back
  const spin = useRef({ at: 0, target: 0, frame: 0, last: 0, held: false });
  const count = sides.length;

  const place = useCallback(() => {
    const { at } = spin.current;
    globe.current?.draw(FORWARD * at * STEP);
    const unit = frameRef.current.clientWidth / FRAME;
    frameRef.current.querySelectorAll("section").forEach((section, i) => {
      const away = wrap(i - at + count / 2, count) - count / 2;
      const hidden = Math.abs(away) > 0.75;
      section.style.visibility = hidden ? "hidden" : "visible";
      if (hidden) return;
      section.querySelectorAll("[data-x]").forEach((pin) => {
        const longitude = pin.dataset.x / RADIUS + FORWARD * away * STEP;
        const latitude = pin.dataset.y / RADIUS;
        const front = Math.max(0, Math.cos(longitude));
        const x = Math.sin(longitude) * Math.cos(latitude) * RADIUS * unit;
        const y = Math.sin(latitude) * RADIUS * unit;
        const size = "flat" in pin.dataset ? `scaleX(${front.toFixed(3)})` : `scale(${(0.6 + 0.4 * front).toFixed(3)})`;
        pin.style.transform = `translate(${x.toFixed(2)}px, ${y.toFixed(2)}px) ${size}`;
        pin.style.opacity = Math.min(1, Math.max(0, (front - 0.4) / 0.35)).toFixed(3);
      });
    });
  }, [count]);

  const run = useCallback(() => {
    const state = spin.current;
    if (state.frame) return;
    state.last = performance.now();
    const step = (now) => {
      const seconds = Math.min(0.05, (now - state.last) / 1000);
      state.last = now;
      const left = state.target - state.at;
      if (!state.held) state.at = Math.abs(left) < 0.0008 ? state.target : state.at + left * (1 - Math.exp(-7 * seconds));
      place();
      state.frame = state.held || state.at !== state.target ? requestAnimationFrame(step) : 0;
    };
    state.frame = requestAnimationFrame(step);
  }, [place]);

  const goTo = useCallback(
    (target) => {
      spin.current.target = target;
      if (reducedMotion) spin.current.at = target;
      setFacing(wrap(target, count));
      run();
    },
    [count, reducedMotion, run]
  );

  // Paint the world, wrap it around the globe, then let it spin into view
  useEffect(() => {
    const frame = frameRef.current;
    const canvas = canvasRef.current;
    const state = spin.current;
    const world = document.createElement("canvas");
    const slotOf = (i) => (isArabic ? count - 1 - i : i);
    const map = { width: Math.round(count * SLOT), height: Math.round(WORLD_HEIGHT), ground, tones, routes, density: window.matchMedia(WIDE).matches && !isReduced() ? 2.4 : 1.6 };
    const regions = sides.map(({ radius, core, cities }, i) => {
      const at = [(slotOf(i) + 0.5) * SLOT, WORLD_HEIGHT / 2];
      return { at, radius, core, cities: cities.map(({ x, y }) => ({ x: at[0] + x, y: at[1] + y })) };
    });
    const began = performance.now();
    let timer;
    let observer;

    const stopPainting = paintWorld(world, map, regions, () => {
      globe.current = createGlobeRenderer(canvas, world, {
        stops: planetPalettes[palette],
        around: count * STEP,
        start: (slotOf(0) + 0.5) / count,
      });
      const fit = () => {
        globe.current?.resize(Math.round(canvas.clientWidth * pixelRatio(2)));
        place();
      };
      observer = new ResizeObserver(fit);
      observer.observe(frame);
      timer = setTimeout(
        () => {
          if (!reducedMotion) state.at = state.target - 0.7;
          setReady(true);
          run();
        },
        Math.max(0, ENTRANCE_MS - (performance.now() - began))
      );
    });

    return () => {
      stopPainting();
      clearTimeout(timer);
      observer?.disconnect();
      cancelAnimationFrame(state.frame);
      state.frame = 0;
      globe.current?.dispose();
      globe.current = null;
    };
  }, [sides, palette, ground, tones, routes, count, place, run, reducedMotion]);

  // Only what faces the visitor can be reached with the keyboard or a screen reader
  useEffect(() => {
    frameRef.current.querySelectorAll("section").forEach((section, i) => section.toggleAttribute("inert", i !== facing));
  }, [facing]);

  useEffect(() => {
    const frame = frameRef.current;
    const scroller = frame.closest("[data-scroller]");
    const state = spin.current;
    const fits = () => !scroller || scroller.scrollHeight <= scroller.clientHeight + 2;
    // Where the page itself has to scroll, moving up and down is left to it
    const allowTouch = () => {
      frame.style.touchAction = fits() ? "none" : "pan-y";
    };
    let drag = null;
    let wheelTimer = 0;
    let pushed = 0;
    let turned = false;

    const down = (e) => {
      if (e.button > 0 || !e.isPrimary) return;
      drag = { id: e.pointerId, x: e.clientX, y: e.clientY, from: state.at, home: Math.round(state.target), moved: false, trail: [] };
    };
    const move = (e) => {
      if (!drag || e.pointerId !== drag.id) return;
      const across = (drag.x - e.clientX) * FORWARD;
      const up = drag.y - e.clientY;
      if (!drag.moved) {
        if (Math.hypot(across, up) < 8) return;
        drag.moved = true;
        drag.vertical = Math.abs(up) > Math.abs(across);
        state.held = true;
        frame.setPointerCapture(drag.id);
        run();
      }
      const distance = (drag.vertical ? up : across) / (frame.clientWidth * 0.75);
      state.at = drag.from + Math.max(-1.1, Math.min(1.1, distance));
      drag.trail = [...drag.trail.slice(-4), { at: state.at, time: e.timeStamp }];
    };
    const end = (e) => {
      if (!drag || e.pointerId !== drag.id) return;
      const { moved, home, trail } = drag;
      drag = null;
      if (!moved) return;
      state.held = false;
      const first = trail[0];
      const last = trail.at(-1);
      const speed = first && last.time > first.time && e.timeStamp - last.time < 80 ? (last.at - first.at) / (last.time - first.time) : 0;
      const landing = state.at + speed * 220 - home;
      goTo(home + (landing > 0.3 ? 1 : landing < -0.3 ? -1 : 0));
      // The click that follows a drag is not meant for the city under the finger
      const swallow = (click) => {
        click.preventDefault();
        click.stopPropagation();
      };
      frame.addEventListener("click", swallow, { capture: true, once: true });
      setTimeout(() => frame.removeEventListener("click", swallow, { capture: true }), 50);
    };
    const wheel = (e) => {
      if (e.ctrlKey) return;
      const sideways = Math.abs(e.deltaX) > Math.abs(e.deltaY);
      if (!sideways && !fits()) return;
      e.preventDefault();
      // One turn per push, however long a trackpad keeps gliding
      clearTimeout(wheelTimer);
      wheelTimer = setTimeout(() => {
        pushed = 0;
        turned = false;
      }, 140);
      pushed += sideways ? e.deltaX * FORWARD : e.deltaY;
      if (turned || Math.abs(pushed) < 40) return;
      turned = true;
      goTo(Math.round(state.target) + Math.sign(pushed));
    };

    allowTouch();
    // The panel is a little taller while it is still rising into place
    const settled = setTimeout(allowTouch, ENTRANCE_MS + 500);
    const observer = new ResizeObserver(allowTouch);
    observer.observe(scroller ?? frame);
    observer.observe(frame);
    const wheelArea = scroller ?? frame;
    frame.addEventListener("pointerdown", down);
    frame.addEventListener("pointermove", move);
    frame.addEventListener("pointerup", end);
    frame.addEventListener("pointercancel", end);
    wheelArea.addEventListener("wheel", wheel, { passive: false });
    return () => {
      observer.disconnect();
      clearTimeout(settled);
      clearTimeout(wheelTimer);
      frame.removeEventListener("pointerdown", down);
      frame.removeEventListener("pointermove", move);
      frame.removeEventListener("pointerup", end);
      frame.removeEventListener("pointercancel", end);
      wheelArea.removeEventListener("wheel", wheel);
    };
  }, [goTo, run]);

  return (
    <Wrap>
      <Frame ref={frameRef} id={id} $ready={ready} data-globe={(RADIUS * 2) / FRAME}>
        <canvas ref={canvasRef} aria-hidden="true" />
        {sides.map((side, i) => (
          <Side key={side.id} aria-label={side.name}>
            {children(side, i)}
          </Side>
        ))}
      </Frame>
      <Turner
        names={sides.map(({ name }) => name)}
        selected={facing}
        onTurn={(by) => goTo(Math.round(spin.current.target) + by)}
        controls={id}
        {...labels}
      />
    </Wrap>
  );
}
