import { useEffect, useLayoutEffect, useReducer, useRef, useState } from "react";
import { createPortal } from "react-dom";
import styled from "styled-components";
import { Container } from "react-bootstrap";
import {
  AnimatePresence,
  MotionConfig,
  motion,
  useIsPresent,
  useTransform,
} from "framer-motion";
import { FaArrowLeft, FaArrowRight } from "react-icons/fa";
import { colors, fonts } from "../../data/Colors-data";
import PlanetSurface, { planetPalettes } from "../common/PlanetSurface";
import { Astronaut } from "../common/SpaceTravellers";
import Rocket from "../common/Rocket";
import Satellite from "../common/Satellite";
import { cover } from "../common/quality";
import About from "./About";
import Experience from "./Experience";
import Certificates from "./Certificates";
import TechCities from "./TechCities";
import Projects from "./Projects";
import Contact from "./Contact";
import FlagScene, { flagLayout } from "./FlagScene";
import { useJourney } from "./Journey";
import { isArabic, t } from "../../i18n";

// Everything circles the galaxy's core on one oval, in % of the map: wide on desktop, tall on a phone.
// `square` below 1 widens the ends of the oval, which gives a phone two tidy columns.
const ORBIT = { center: 50, middle: 46, rx: 34, ry: 35, square: 1 };
const ORBIT_MOBILE = { center: 50, middle: 46, rx: 28, ry: 40, square: 0.4 };

// Where the tall oval is used. A phone on its side is wide, so it gets the other one.
const TALL = "(max-width: 768px) and (max-aspect-ratio: 1/1)";

const onOrbit = ({ center, middle, rx, ry, square }, degrees) => {
  const rad = (degrees * Math.PI) / 180;
  // The Arabic page is a mirror image, so the first planet is on the right
  const across = Math.sign(Math.cos(rad)) * Math.abs(Math.cos(rad)) ** square;
  return [center + rx * across * (isArabic ? -1 : 1), middle + ry * Math.sin(rad)];
};

const orbitPath = (orbit) =>
  `M${Array.from({ length: 90 }, (_, i) => onOrbit(orbit, i * 4).map((v) => v.toFixed(2)).join(" ")).join("L")}Z`;

// `angle`: place on the orbit in degrees, clockwise from the right. The id doubles as the URL hash,
// so navbar links such as #experience open the planet directly.
// `day`: seconds per turn around its own axis. A `craft` is a picture of a
// vehicle instead of a planet: its content unfolds from the `hatch`, which is given as a share of the
// picture's size from its center, after zooming to `zoom` times the window.
const PLANETS = [
  {
    id: "experience",
    label: t("Experience", "الخبرات"),
    hint: t("Where I've worked", "أين عملت"),
    title: t("Work Experience", "الخبرات العملية"),
    palette: "sky",
    seed: 11,
    day: 44,
    size: 145,
    angle: 235,
    Content: Experience,
  },
  {
    id: "about",
    label: t("About Me", "عني"),
    hint: t("Who I am", "تعرّف عليّ"),
    title: t("About Me", "عني"),
    subtitle: t(
      "Engineering background, craft, and how I approach building software.",
      "خلفيتي الهندسية وطريقتي في بناء البرمجيات."
    ),
    palette: "violet",
    seed: 4,
    day: 52,
    inhabited: true,
    size: 145,
    angle: 180,
    Content: About,
  },
  {
    id: "certifications",
    label: t("Certifications", "الشهادات"),
    hint: t("What I've earned", "ما حصلت عليه"),
    title: t("Certifications", "الشهادات"),
    subtitle: t(
      "Continuous learning across engineering, testing, and architecture.",
      "تعلّم مستمر في الهندسة والاختبار وبنية البرمجيات."
    ),
    palette: "teal",
    seed: 25,
    day: 38,
    size: 145,
    angle: 125,
    Content: Certificates,
  },
  {
    id: "technologies",
    label: t("Technologies", "التقنيات"),
    hint: t("What I build with", "ما أبني به"),
    title: t("Technologies", "التقنيات"),
    subtitle: t("Every city is a tool I build with.", "كل مدينة هنا أداة أبني بها."),
    palette: "indigo",
    seed: 40,
    day: 32,
    size: 145,
    angle: 0,
    Content: TechCities,
  },
  {
    id: "projects",
    label: t("Projects", "المشاريع"),
    hint: t("What I've shipped", "ما أطلقته"),
    title: t("Projects", "المشاريع"),
    subtitle: t(
      "A sample of products I've designed and shipped end to end.",
      "نماذج من منتجات صممتها وأطلقتها من البداية إلى النهاية."
    ),
    craft: { Picture: Satellite, hatch: { x: 0.108, y: 0.092 }, zoom: 1.3 },
    size: 180,
    angle: 305,
    Content: Projects,
  },
  {
    id: "contact",
    label: t("Contact me", "تواصل معي"),
    hint: t("Send me a message", "أرسل لي رسالة"),
    title: t("Contact me", "تواصل معي"),
    subtitle: t("Have a role or a project in mind? The line is open.", "لديك وظيفة أو مشروع؟ الخط مفتوح."),
    craft: { Picture: Rocket, hatch: { x: 0.032, y: -0.135 }, zoom: 1.9 },
    size: 180,
    angle: 55,
    Content: Contact,
  },
];

const BackIcon = t(FaArrowLeft, FaArrowRight);

// Size the planet is drawn at in the close-up, before it is scaled to fill the view
const CLOSEUP = 900;
// Seconds until the night around an open planet is complete
const NIGHTFALL = 0.8;
const FLIGHT = { duration: 0.8, ease: [0.65, 0, 0.2, 1] };

const SkyMap = styled.div`
  position: relative;
  /* Together with its heading it fits in one screen */
  height: clamp(540px, calc(100vh - 235px), 760px);

  @media ${TALL} {
    height: 760px;
  }

  /* While flying, the navbar, the heading and the map share one window */
  [data-flying] & {
    height: clamp(420px, calc(100vh - 185px), 760px);
    height: clamp(420px, calc(100svh - 185px), 760px);

    /* The heading is a single line here */
    @media (max-height: 600px) {
      height: calc(100vh - 124px);
      height: calc(100svh - 124px);
    }
  }
`;

const Tilt = styled.div`
  position: absolute;
  left: 50%;
  top: 50%;
  width: min(1500px, 200vw);
  aspect-ratio: 1;
  transform: translate(-50%, -50%) rotate(-14deg) rotateX(64deg);
  pointer-events: none;
`;

const Approach = styled(motion.div)`
  width: 100%;
  height: 100%;
`;

const Spiral = styled.canvas`
  width: 100%;
  height: 100%;
  animation: galaxy-spin 260s linear infinite;

  @keyframes galaxy-spin {
    to { transform: rotate(360deg); }
  }
`;

/* The path everything travels on */
const OrbitLine = styled(motion.svg)`
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  pointer-events: none;

  path {
    display: ${({ $mobile }) => ($mobile ? "none" : "inline")};
    fill: none;
    stroke: rgba(125, 211, 252, 0.26);
    stroke-width: 1.2;
    stroke-dasharray: 2 9;
    stroke-linecap: round;
    vector-effect: non-scaling-stroke;
  }

  @media ${TALL} {
    path { display: ${({ $mobile }) => ($mobile ? "inline" : "none")}; }
  }
`;

/* Feet on the planet's upper edge */
const Inhabitant = styled.span`
  position: absolute;
  left: 50%;
  bottom: 97%;
  width: 46%;
  transform: translateX(-42%);

  svg {
    width: 100%;
    height: auto;
  }
`;

const Drift = styled.span`
  display: block;
  width: 100%;
  height: 100%;
  filter: drop-shadow(0 0 16px rgba(56, 189, 248, 0.35));
`;

const PlanetButton = styled.button`
  --size: min(${({ $size }) => `${$size}px, ${($size / 11).toFixed(1)}vw`});
  position: absolute;
  left: ${({ $at }) => $at[0]}%;
  top: ${({ $at }) => $at[1]}%;
  transform: translate(-50%, calc(var(--size) / -2));
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 0;
  border: 0;
  background: none;
  color: ${colors.white};
  border-radius: 16px;

  /* Low laptop windows */
  [data-flying] & {
    --size: min(${({ $size }) => `${$size}px, ${($size / 11).toFixed(1)}vw, ${($size / 8.6).toFixed(1)}svh`});
  }
  /* Only the planet itself reacts, not the empty spot it is still flying to */
  pointer-events: none;

  @media ${TALL} {
    --size: min(${({ $size }) => `${Math.round($size * 0.72)}px, ${($size / 5.2).toFixed(1)}vw`});
    left: ${({ $atMobile }) => $atMobile[0]}%;
    top: ${({ $atMobile }) => $atMobile[1]}%;

    [data-flying] & {
      --size: min(${({ $size }) => `${Math.round($size * 0.72)}px, ${($size / 5.2).toFixed(1)}vw, ${($size / 12.6).toFixed(1)}svh`});
    }
  }
`;

const Rise = styled(motion.span)`
  display: flex;
  flex-direction: column;
  align-items: center;
  pointer-events: auto;
  /* Grows around the middle of the planet, not of the planet with its label */
  transform-origin: 50% calc(var(--size) / 2);
  will-change: transform;
`;

const Ball = styled.span`
  position: relative;
  display: block;
  width: var(--size);
  height: var(--size);
  border-radius: 50%;
  box-shadow: ${({ $glow }) => ($glow ? `-4px -4px 18px ${$glow}66, -10px -10px 60px ${$glow}33` : "none")};
  transition:
    transform 0.5s cubic-bezier(0.16, 0.84, 0.3, 1),
    box-shadow 0.5s ease;

  ${PlanetButton}:hover &,
  ${PlanetButton}:focus-visible & {
    transform: scale(1.09);
    box-shadow: ${({ $glow }) => ($glow ? `-4px -4px 26px ${$glow}b3, 0 0 90px ${$glow}59` : "none")};
  }
`;

const Caption = styled(motion.span)`
  display: flex;
  flex-direction: column;
  align-items: center;
`;

const Label = styled.span`
  margin-top: 0.9rem;
  font-family: ${fonts.display};
  font-size: 1.15rem;
  font-weight: 700;
  letter-spacing: -0.01em;
  text-shadow: 0 2px 12px #000;

  /* Keeps the text readable on the bright parts of the galaxy */
  text-shadow: 0 0 6px #01040d, 0 0 14px #01040d, 0 1px 3px #01040d;

  @media (max-height: 600px) {
    [data-flying] & {
      margin-top: 0.4rem;
      font-size: 1rem;
    }
  }

  white-space: nowrap;

  @media (max-width: 340px) {
    [data-flying] & {
      font-size: 0.88rem;
    }
  }
`;

const Hint = styled.span`
  font-size: 0.82rem;
  color: ${colors.accentLight};
  text-shadow: 0 2px 10px #000;

  text-shadow: 0 0 5px #01040d, 0 0 10px #01040d, 0 1px 3px #01040d;

  /* Three planets above each other leave no room for it on a short phone */
  @media (max-height: 480px), ${TALL} and (max-height: 740px) {
    [data-flying] & {
      display: none;
    }
  }
`;

const Overlay = styled(motion.div)`
  position: fixed;
  inset: 0;
  z-index: 2000;
  overflow: hidden;
  background: rgb(1, 5, 16);
`;

const CloseUp = styled(motion.div)`
  position: absolute;
  left: 0;
  top: 0;
  width: ${CLOSEUP}px;
  height: ${CLOSEUP}px;
  border-radius: 50%;
  box-shadow: ${({ $glow }) => ($glow ? `0 0 70px ${$glow}73` : "none")};

  /* The little flag folds away just before the big one unfurls */
  .flag {
    animation: ${({ $leaving }) =>
      $leaving ? "flag-unfold 0.4s 0.2s ease-out both" : "flag-fold 0.3s 0.8s ease-in forwards"};
  }

  @keyframes flag-unfold {
    from { transform: scaleX(0); }
    to { transform: scaleX(1); }
  }

  @keyframes flag-fold {
    to { transform: scaleX(0); }
  }
`;

/* Night falls over the surface so the content stays the brightest thing on screen */
const Dusk = styled(motion.div)`
  position: absolute;
  inset: 0;
  background: linear-gradient(to bottom, rgba(2, 8, 24, 0.1), rgba(2, 8, 24, 0.62) 40%, rgba(2, 8, 24, 0.9));

  /* A craft is full of hard edges, so it needs more shade behind the text */
  ${({ $deep }) => $deep && "background: linear-gradient(rgba(1, 5, 16, 0.86), rgba(1, 5, 16, 0.72) 45%, rgba(1, 5, 16, 0.86));"}
`;

const Scroller = styled.div`
  position: absolute;
  inset: 0;
  overflow-y: auto;
  overscroll-behavior: contain;
  perspective: 1200px;
  padding: clamp(1.25rem, 4vh, 2.5rem) 0 4rem;
`;

const Corner = styled(motion.div)`
  position: absolute;
  top: clamp(1rem, 3vh, 2rem);
  inset-inline-start: max(1rem, calc((100vw - 1240px) / 2 + 1rem));
`;

const BackButton = styled.button`
  display: inline-flex;
  align-items: center;
  gap: 0.55rem;
  padding: 0.6rem 1.1rem;
  border-radius: 6px;
  border: 1px solid ${colors.borderHover};
  background: rgba(2, 8, 24, 0.75);
  color: ${colors.white};
  font-size: 0.88rem;
  font-weight: 600;
`;

const PanelTitle = styled.h2`
  margin: clamp(1.5rem, 6vh, 3.5rem) 0 0.4rem;
  font-family: ${fonts.display};
  font-size: clamp(2rem, 5vw, 3.2rem);
  font-weight: 800;
  letter-spacing: -0.03em;
  color: ${colors.white};
  text-shadow: 0 4px 24px rgba(0, 0, 0, 0.8);
`;

const PanelSubtitle = styled.p`
  margin: 0;
  color: #c9dbea;
  text-shadow: 0 2px 12px rgba(0, 0, 0, 0.9);
`;

const PanelBody = styled.div`
  margin-top: clamp(1.5rem, 4vh, 2.5rem);

  /* Lift the cards off the planet's surface */
  article {
    background: linear-gradient(160deg, rgba(16, 36, 76, 0.94), rgba(3, 10, 28, 0.96));
    box-shadow:
      0 24px 50px rgba(0, 0, 0, 0.55),
      inset 0 1px 0 rgba(255, 255, 255, 0.12);
  }
`;

// Transform that places the close-up planet exactly over its ball on the map
function onMap(ball) {
  const rect = ball?.getBoundingClientRect();
  const visible = rect && rect.bottom > 0 && rect.top < window.innerHeight;
  const cx = visible ? rect.left + rect.width / 2 : window.innerWidth / 2;
  const cy = visible ? rect.top + rect.height / 2 : window.innerHeight / 2;
  return {
    x: cx - CLOSEUP / 2,
    y: cy - CLOSEUP / 2,
    scale: visible ? rect.width / CLOSEUP : 0.04,
    rotate: 0,
  };
}

// Hovering low over the planet: its horizon curves across the upper part of the view
function inOrbit() {
  const { innerWidth: w, innerHeight: h } = window;
  const diameter = Math.max(w * 1.25, h * 1.5);
  return {
    x: w / 2 - CLOSEUP / 2,
    y: h * 0.17 + diameter / 2 - CLOSEUP / 2,
    scale: diameter / CLOSEUP,
    rotate: 16,
  };
}

// The planet itself becomes the globe in the panel, so it lands exactly there.
// Measured without the panel's entrance animation, which is still running.
function atGlobe(globe) {
  let x = globe.offsetWidth / 2;
  let y = globe.offsetHeight / 2;
  for (let el = globe; el && !("scroller" in el.dataset); el = el.offsetParent) {
    x += el.offsetLeft;
    y += el.offsetTop;
  }
  return {
    x: x - CLOSEUP / 2,
    y: y - CLOSEUP / 2,
    scale: (globe.offsetWidth * Number(globe.dataset.globe)) / CLOSEUP,
    rotate: 0,
  };
}

// Right in front of the craft's hatch, which sits in the middle of the window
function atHatch({ hatch, zoom }) {
  const { innerWidth: w, innerHeight: h } = window;
  const size = Math.max(w, h) * zoom;
  return {
    x: w / 2 - hatch.x * size - CLOSEUP / 2,
    y: h * 0.5 - hatch.y * size - CLOSEUP / 2,
    scale: size / CLOSEUP,
    rotate: 0,
  };
}

// How the content arrives: rising from the surface, or unfolding out of the craft's hatch
const RISING = {
  hidden: { opacity: 0, y: 90, scale: 0.86, rotateX: 16 },
  shown: {
    opacity: 1,
    y: 0,
    scale: 1,
    rotateX: 0,
    transition: { delay: 0.4, duration: 0.6, ease: [0.16, 0.84, 0.3, 1] },
  },
  gone: { opacity: 0, scale: 0.94, transition: { duration: 0.25 } },
};
const UNFOLDING = {
  hidden: { opacity: 0, scaleX: 0.16, scaleY: 0.02 },
  shown: {
    opacity: 1,
    scaleX: 1,
    scaleY: 1,
    transition: {
      delay: 0.66,
      duration: 0.4,
      ease: [0.16, 0.84, 0.3, 1],
      opacity: { delay: 0.66, duration: 0.12 },
      scaleY: { delay: 0.82, duration: 0.5, ease: [0.16, 0.84, 0.3, 1] },
    },
  },
  gone: { opacity: 0, scaleX: 0.16, scaleY: 0.05, transition: { duration: 0.3 } },
};

// Standing in front of the astronaut, close enough to read the flag
function atFlag({ planet }) {
  return {
    x: planet.x + (planet.diameter - CLOSEUP) / 2,
    y: planet.y + (planet.diameter - CLOSEUP) / 2,
    scale: planet.diameter / CLOSEUP,
    rotate: 0,
  };
}

function PlanetView({ planet, getBall, onClose }) {
  const backRef = useRef(null);
  const scrollerRef = useRef(null);
  const closeUpRef = useRef(null);
  const [globe, setGlobe] = useState(null);
  const [, redraw] = useReducer((n) => n + 1, 0);
  // Re-renders on close, so the planet flies back to where its spot on the map is now
  const isPresent = useIsPresent();
  const { Content } = planet;
  const flag = planet.inhabited ? flagLayout() : null;

  // Not every panel has a globe, and where it is depends on the size of the window
  useLayoutEffect(() => {
    const measure = () => {
      const el = scrollerRef.current?.querySelector("[data-globe]");
      setGlobe(el ? atGlobe(el) : null);
    };
    measure();
    if (!scrollerRef.current) return undefined;
    const observer = new ResizeObserver(measure);
    observer.observe(scrollerRef.current);
    observer.observe(scrollerRef.current.firstElementChild);
    return () => observer.disconnect();
  }, []);

  // The planet behind the globe follows when the panel scrolls
  const followScroll = (e) => {
    if (globe) closeUpRef.current.style.marginTop = `${-e.currentTarget.scrollTop}px`;
  };

  // Once it is dark, nothing behind the panel has to be painted
  useEffect(() => {
    if (!isPresent) return undefined;
    let uncover;
    const timer = setTimeout(() => {
      uncover = cover();
    }, NIGHTFALL * 1000 + 100);
    return () => {
      clearTimeout(timer);
      uncover?.();
    };
  }, [isPresent]);

  // The camera position depends on the window size
  useEffect(() => {
    window.addEventListener("resize", redraw);
    return () => window.removeEventListener("resize", redraw);
  }, []);

  useEffect(() => {
    const root = document.getElementById("root");
    const html = document.documentElement;
    const previousFocus = document.activeElement;
    const onKeyDown = (e) => e.key === "Escape" && onClose();

    // Keep keyboard and screen reader users inside the open planet
    root.setAttribute("inert", "");
    html.style.overflow = "hidden";
    backRef.current?.focus({ preventScroll: true });
    window.addEventListener("keydown", onKeyDown);

    return () => {
      root.removeAttribute("inert");
      html.style.overflow = "";
      window.removeEventListener("keydown", onKeyDown);
      previousFocus?.focus?.({ preventScroll: true });
    };
  }, [onClose]);

  const backButton = (
    <BackButton ref={backRef} type="button" onClick={onClose}>
      <BackIcon size={12} /> {t("Back to galaxy", "العودة إلى المجرة")}
    </BackButton>
  );

  return (
    <Overlay
      role="dialog"
      aria-modal="true"
      aria-labelledby="planet-title"
      initial={{ backgroundColor: "rgba(1, 5, 16, 0)" }}
      animate={{ backgroundColor: "rgba(1, 5, 16, 1)" }}
      exit={{ backgroundColor: "rgba(1, 5, 16, 0)" }}
      transition={{ duration: NIGHTFALL }}
    >
      <CloseUp
        ref={closeUpRef}
        $glow={planetPalettes[planet.palette]?.[0]}
        $leaving={!isPresent}
        initial={onMap(getBall())}
        animate={flag ? atFlag(flag) : planet.craft ? atHatch(planet.craft) : globe ?? inOrbit()}
        exit={{ ...onMap(getBall()), transition: { ...FLIGHT, duration: 0.65 } }}
        transition={FLIGHT}
      >
        {planet.craft ? (
          <Drift>
            <planet.craft.Picture still />
          </Drift>
        ) : (
          <PlanetSurface palette={planet.palette} seed={planet.seed} still />
        )}
        {flag && (
          <Inhabitant>
            <Astronaut />
          </Inhabitant>
        )}
      </CloseUp>

      {flag ? (
        <>
          <FlagScene layout={flag} title={planet.title} subtitle={planet.subtitle}>
            <Content />
          </FlagScene>
          <Corner
            initial={{ opacity: 0 }}
            animate={{ opacity: 1, transition: { delay: 0.45 } }}
            exit={{ opacity: 0, transition: { duration: 0.25 } }}
          >
            {backButton}
          </Corner>
        </>
      ) : (
        <>
          {!globe && (
            <Dusk
              $deep={Boolean(planet.craft)}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1, transition: { delay: planet.craft ? 0.7 : 0.35, duration: 0.6 } }}
              exit={{ opacity: 0, transition: { duration: 0.3 } }}
            />
          )}
          <Scroller ref={scrollerRef} data-scroller onScroll={followScroll}>
            <Container
              as={motion.div}
              variants={planet.craft ? UNFOLDING : RISING}
              initial="hidden"
              animate="shown"
              exit="gone"
              style={planet.craft ? { transformOrigin: "50% 46vh" } : undefined}
            >
              {backButton}
              <PanelTitle id="planet-title">{planet.title}</PanelTitle>
              {planet.subtitle && <PanelSubtitle>{planet.subtitle}</PanelSubtitle>}
              <PanelBody>
                <Content />
              </PanelBody>
            </Container>
          </Scroller>
        </>
      )}
    </Overlay>
  );
}

const planetFromHash = () =>
  PLANETS.find(({ id }) => `#${id}` === window.location.hash) ?? null;

const openPlanet = (id) => {
  window.location.hash = id;
};

const closePlanet = () => {
  window.history.replaceState(window.history.state, "", window.location.pathname);
  // replaceState is silent, so tell the galaxy the hash is gone
  window.dispatchEvent(new HashChangeEvent("hashchange"));
};

// How many times further away than its place on the map everything starts
const FAR = 11;
// Each planet arrives a little after the one before it
const LAG = 0.05;

/** Distance left to fly, from `far` down to 1. It slows down on the last stretch. */
const distance = (arrival, far) => 1 + (far - 1) * Math.max(0, 1 - arrival) ** 1.4;

/** A planet on the map. It flies in from the galaxy's core as the visitor scrolls, growing as it gets close. */
function Planet({ planet, order, hidden, spinning, ballRef }) {
  const buttonRef = useRef(null);
  const toCore = useRef({ x: 0, y: 0 });
  const { flying, arrival, flyToGalaxy } = useJourney();

  const near = useTransform(arrival, (v) => Math.min(1, Math.max(0, v * (1 + LAG * PLANETS.length) - LAG * order)));
  // Real perspective: size and distance from the core both shrink with how far away it is
  const scale = useTransform(near, (v) => 1 / distance(v, FAR));
  const x = useTransform(scale, (v) => toCore.current.x * (1 - v));
  const y = useTransform(scale, (v) => toCore.current.y * (1 - v));
  const opacity = useTransform(near, [0, 0.12], [0, 1]);
  const captionOpacity = useTransform(near, [0.55, 0.85], [0, 1]);
  const pointerEvents = useTransform(near, (v) => (v > 0.5 ? "auto" : "none"));

  useLayoutEffect(() => {
    const button = buttonRef.current;
    const map = button.offsetParent;
    const measure = () => {
      toCore.current = {
        x: (map.clientWidth * ORBIT.center) / 100 - button.offsetLeft,
        y: (map.clientHeight * ORBIT.middle) / 100 - button.offsetTop,
      };
      x.set(toCore.current.x * (1 - scale.get()));
      y.set(toCore.current.y * (1 - scale.get()));
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(map);
    return () => observer.disconnect();
  }, [scale, x, y]);

  // With the keyboard, go to where the planets are in place
  const bringCloser = () => {
    if (flying && arrival.get() < 0.95 && buttonRef.current.matches(":focus-visible")) flyToGalaxy();
  };

  return (
    <PlanetButton
      ref={buttonRef}
      type="button"
      aria-haspopup="dialog"
      $size={planet.size}
      $at={onOrbit(ORBIT, planet.angle)}
      $atMobile={onOrbit(ORBIT_MOBILE, planet.angle)}
      onClick={() => openPlanet(planet.id)}
      onFocus={bringCloser}
    >
      <Rise style={!flying ? undefined : { x, y, scale, opacity, pointerEvents }}>
        <Ball
          ref={ballRef}
          $glow={planetPalettes[planet.palette]?.[0]}
          style={{ visibility: hidden ? "hidden" : "visible" }}
        >
          {planet.craft ? (
            <Drift>
              <planet.craft.Picture />
            </Drift>
          ) : (
            <PlanetSurface palette={planet.palette} seed={planet.seed} day={planet.day} spinning={spinning} />
          )}
          {planet.inhabited && (
            <Inhabitant>
              <Astronaut />
            </Inhabitant>
          )}
        </Ball>
        <Caption style={!flying ? undefined : { opacity: captionOpacity }}>
          <Label style={planet.craft ? { marginTop: "-0.6rem" } : undefined}>{planet.label}</Label>
          <Hint>{planet.hint}</Hint>
        </Caption>
      </Rise>
    </PlanetButton>
  );
}

function drawSpiral(canvas) {
  const size = 1400;
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext("2d");
  const mid = size / 2;

  const core = ctx.createRadialGradient(mid, mid, 0, mid, mid, mid);
  core.addColorStop(0, "rgba(255, 240, 214, 0.72)");
  core.addColorStop(0.06, "rgba(250, 204, 140, 0.3)");
  core.addColorStop(0.16, "rgba(148, 130, 190, 0.17)");
  core.addColorStop(0.34, "rgba(37, 78, 190, 0.13)");
  core.addColorStop(1, "rgba(2, 8, 24, 0)");
  ctx.fillStyle = core;
  ctx.fillRect(0, 0, size, size);

  // Old golden stars near the core, young blue ones further out, with soft borders in between
  const warm = ["255, 236, 205", "253, 211, 150", "245, 190, 140"];
  const cool = ["224, 242, 254", "125, 211, 252", "120, 160, 252", "190, 180, 254"];
  const tintAt = (t) => {
    const tints = Math.random() > (t - 0.08) / 0.3 ? warm : cool;
    return tints[Math.floor(Math.random() * tints.length)];
  };
  const onArm = (i, t, looseness) => {
    const spread = (Math.random() + Math.random() + Math.random() - 1.5) * looseness;
    const angle = (i % 2) * Math.PI + t * 7.2 + spread;
    const radius = t * mid * 0.94 + (Math.random() - 0.5) * 70;
    return [mid + Math.cos(angle) * radius, mid + Math.sin(angle) * radius];
  };

  // Soft gas along the arms
  for (let i = 0; i < 420; i++) {
    const t = Math.random();
    const [x, y] = onArm(i, t, 0.35);
    const r = 40 + Math.random() * 70;
    const gas = ctx.createRadialGradient(x, y, 0, x, y, r);
    gas.addColorStop(0, `rgba(${tintAt(t)}, ${0.055 * (1 - t * 0.75)})`);
    gas.addColorStop(1, "rgba(2, 8, 24, 0)");
    ctx.fillStyle = gas;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }

  for (let i = 0; i < 15000; i++) {
    const t = Math.random() ** 0.8;
    const [x, y] = onArm(i, t, 0.75);
    ctx.fillStyle = `rgba(${tintAt(t)}, ${(0.12 + Math.random() * 0.6) * (1 - t * 0.7)})`;
    ctx.beginPath();
    ctx.arc(x, y, 0.4 + Math.random() ** 6 * 2.4, 0, Math.PI * 2);
    ctx.fill();
  }
}

export default function Galaxy() {
  const spiralRef = useRef(null);
  const { flying, arrival } = useJourney();
  // The galaxy is much bigger and further than the planets, so it grows less
  const spiralScale = useTransform(arrival, (v) => 1 / distance(v, 6));
  const spiralOpacity = useTransform(arrival, [0, 0.15], [0, 1]);
  const orbitOpacity = useTransform(arrival, [0.7, 1], [0, 1]);
  const balls = useRef({});
  const [open, setOpen] = useState(planetFromHash);
  // Planets currently shown by the close-up. Their spot on the map stays empty until they are back.
  const [away, setAway] = useState([]);

  useEffect(() => {
    if (open) setAway((ids) => (ids.includes(open.id) ? ids : [...ids, open.id]));
  }, [open]);

  useEffect(() => drawSpiral(spiralRef.current), []);

  useEffect(() => {
    const sync = () => setOpen(planetFromHash());
    window.addEventListener("hashchange", sync);
    return () => window.removeEventListener("hashchange", sync);
  }, []);

  return (
    <MotionConfig reducedMotion="user">
      <SkyMap data-map>
        <Tilt aria-hidden="true">
          <Approach style={flying ? { scale: spiralScale, opacity: spiralOpacity } : undefined}>
            <Spiral ref={spiralRef} />
          </Approach>
        </Tilt>
        {[ORBIT, ORBIT_MOBILE].map((orbit) => (
          <OrbitLine
            key={orbit.rx}
            $mobile={orbit === ORBIT_MOBILE}
            style={!flying ? undefined : { opacity: orbitOpacity }}
            viewBox="0 0 100 100"
            preserveAspectRatio="none"
            aria-hidden="true"
          >
            <path d={orbitPath(orbit)} />
          </OrbitLine>
        ))}
        {PLANETS.map((planet, order) => (
          <Planet
            key={planet.id}
            order={order}
            planet={planet}
            spinning={!open && away.length === 0}
            hidden={open?.id === planet.id || away.includes(planet.id)}
            ballRef={(el) => {
              balls.current[planet.id] = el;
            }}
          />
        ))}
      </SkyMap>

      {createPortal(
        <AnimatePresence onExitComplete={() => setAway(open ? [open.id] : [])}>
          {open && (
            <PlanetView
              key={open.id}
              planet={open}
              getBall={() => balls.current[open.id]}
              onClose={closePlanet}
            />
          )}
        </AnimatePresence>,
        document.body
      )}
    </MotionConfig>
  );
}
