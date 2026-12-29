import { createContext, useCallback, useContext, useLayoutEffect, useMemo, useRef } from "react";
import styled from "styled-components";
import { useMotionValue, useScroll, useSpring, useTransform } from "framer-motion";
import useMediaQuery from "../../hooks/useMediaQuery";

// Every phone and laptop flies, a phone on its side too. Only people who avoid motion, and windows too low
// to hold the six planets, get an ordinary page.
const CAN_FLY = "(min-height: 300px) and (prefers-reduced-motion: no-preference)";
// Screens of scrolling the flight takes
const LENGTH = 2.3;
// Shares of the flight: the hero is behind the visitor, the galaxy appears, the galaxy is reached
const PASSED = 0.32;
const SIGHTED = 0.1;
const REACHED = 0.9;

const Track = styled.div`
  position: relative;

  /* The road ahead. Not padding: a sticky scene would not travel along that. */
  &[data-flying]::after {
    content: "";
    display: block;
    height: ${LENGTH * 100}vh;
    height: ${LENGTH * 100}svh;
  }
`;

const Scene = styled.div`
  [data-flying] > & {
    position: sticky;
    top: 0;
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    min-height: 100vh;
    min-height: 100svh;
    overflow: clip;
  }

  /* Both scenes share the window: one is passed while the other comes closer */
  [data-flying] > & > * {
    grid-area: 1 / 1;
  }
`;

const JourneyContext = createContext(null);
export const useJourney = () => useContext(JourneyContext);

const share = (from, to) => (v) => Math.min(1, Math.max(0, (v - from) / (to - from)));

/**
 * Holds the page still while scrolling flies the visitor forward through it.
 * `pass` runs from 0 to 1 while the hero goes by, `arrival` while the galaxy comes from far away.
 */
export default function Journey({ children }) {
  const flying = useMediaQuery(CAN_FLY);
  const trackRef = useRef(null);
  const sceneRef = useRef(null);
  const route = useRef({ from: 0, length: 1 });
  const { scrollY } = useScroll();
  const flown = useMotionValue(0);

  useLayoutEffect(() => {
    if (!flying) return undefined;
    const scene = sceneRef.current;
    const update = () => flown.set(Math.min(1, Math.max(0, (window.scrollY - route.current.from) / route.current.length)));
    const measure = () => {
      // A scene taller than the window is scrolled to its end first
      const hidden = Math.max(0, scene.offsetHeight - window.innerHeight);
      scene.style.top = `${-hidden}px`;
      route.current = { from: hidden, length: Math.max(1, trackRef.current.offsetHeight - scene.offsetHeight) };
      update();
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(scene);
    observer.observe(trackRef.current);
    window.addEventListener("resize", measure);
    const stop = scrollY.on("change", update);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", measure);
      stop();
      scene.style.top = "";
    };
  }, [flying, flown, scrollY]);

  const smooth = useSpring(flown, { stiffness: 120, damping: 20, mass: 0.6 });
  const pass = useTransform(smooth, share(0, PASSED));
  const arrival = useTransform(smooth, share(SIGHTED, REACHED));
  const flyToGalaxy = useCallback(() => {
    const { from, length } = route.current;
    window.scrollTo({ top: from + length * (REACHED + 0.03), behavior: "smooth" });
  }, []);

  const journey = useMemo(() => ({ flying, pass, arrival, flyToGalaxy }), [flying, pass, arrival, flyToGalaxy]);

  return (
    <JourneyContext.Provider value={journey}>
      {/* The hero stays put while flying, so links to the top need something that does not */}
      <Track ref={trackRef} id="home" data-flying={flying || undefined}>
        <Scene ref={sceneRef}>{children}</Scene>
      </Track>
    </JourneyContext.Provider>
  );
}
