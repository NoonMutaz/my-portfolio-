import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import styled from "styled-components";
import { useAnimationFrame, useReducedMotion } from "framer-motion";
import { useJourney } from "./Journey";
import Ufo from "../common/Ufo";
import { fonts } from "../../data/Colors-data";
import { isArabic, t } from "../../i18n";

// Distances in px, times in seconds
const KEEP_AWAY = 185; // how close he dares to come to the pointer
const BORED_AFTER = 6; // without pointer movement, he goes back to the hero's planet
const PARK_AFTER = 1.4; // below the hero he flies off sooner, so the planets have the stage
const PANIC = { least: 0.22, most: 1.2 };
const FORESIGHT = 0.14; // he sees a fast hand coming this early
const RECOVER = 0.9;
const SWAP = 0.22; // the bubble closes this long before it says something else
const WELCOME = 6; // how long he greets those who made it to the galaxy
const TEXT_WIDTH = 520; // the widest line of the hero text

// What he says on each part of the way
const LINES = {
  start: [t("Psst… scroll down!", "بِسس… انزل تحت!"), t("The galaxy is waiting for you", "المجرة تستناك")],
  onward: [t("Keep scrolling!", "استمر في النزول!"), t("We're almost there", "قربنا نوصل")],
  landed: [t("You made it!", "لقد وصلت!"), t("Go explore the planets", "يلا استكشف الكواكب")],
};

// How he flies in each mood: pull towards the target, drag, and top speed in px/s
const FLIGHT = {
  arriving: { pull: 9, drag: 5, speed: 1500 },
  calm: { pull: 6, drag: 4.4, speed: 620 },
  scared: { pull: 60, drag: 12, speed: 2400 },
};

const Pilot = styled.div`
  position: fixed;
  left: 0;
  top: 0;
  /* Above the page, below an open planet */
  z-index: 900;
  width: clamp(84px, 9.5vw, 138px);
  /* Never in the way of the links underneath */
  pointer-events: none;
  opacity: 0;
  transition: opacity 0.25s ease;
  will-change: transform;
`;

/* Follows him without leaning along, so it stays easy to read */
const Speech = styled.div`
  position: fixed;
  left: 0;
  top: 0;
  z-index: 901;
  pointer-events: none;
`;

/* Straight out of a comic: thick ink, a hard shadow and a tail that points at him */
const Bubble = styled.div`
  --ink: #0a1430;
  position: relative;
  width: max-content;
  padding: 0.5rem 1rem 0.6rem;
  border: 3px solid var(--ink);
  border-radius: 24px;
  background: #fff;
  color: var(--ink);
  box-shadow: 4px 5px 0 rgba(10, 20, 48, 0.75), 0 0 0 1.5px rgba(255, 255, 255, 0.5);
  font-family: ${fonts.display};
  text-align: center;
  line-height: 1.35;
  opacity: 0;
  transform: scale(0) rotate(-12deg);
  transform-origin: var(--tail, 50%) calc(100% + 16px);
  transition: transform 0.18s ease-in, opacity 0.18s ease-in;

  [data-talking] > & {
    opacity: 1;
    transform: rotate(-3deg);
    transition: transform 0.45s cubic-bezier(0.3, 1.7, 0.5, 1), opacity 0.1s;
  }

  /* On a phone it has to fit between the two columns of planets */
  @media (max-width: 768px) and (max-aspect-ratio: 1/1) {
    &:not([data-line="start"]) {
      max-width: calc(56vw - min(104px, 27.9vw, 11.5svh) - 10px);
      padding: 0.4rem 0.35rem 0.45rem;
      border-radius: 18px;
      line-height: 1.25;

      strong {
        font-size: 0.88rem;
      }

      span {
        display: block;
        font-size: 0.75rem;
      }
    }
  }

  strong {
    display: block;
    font-size: clamp(1.05rem, 1.5vw, 1.3rem);
    font-weight: 800;
  }

  span {
    font-size: clamp(0.78rem, 1vw, 0.9rem);
    font-weight: 600;
  }

  svg {
    position: absolute;
    left: var(--tail, 50%);
    top: calc(100% - 3px);
    width: 26px;
    height: 20px;
    margin-left: -13px;
    overflow: visible;
  }
`;

const clamp = (value, low, high) => Math.max(low, Math.min(high, value));
const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

/** Shortest distance from `point` to the straight way between `from` and `to`. */
function clearance(point, from, to) {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const t = clamp(((point.x - from.x) * dx + (point.y - from.y) * dy) / (dx * dx + dy * dy || 1), 0, 1);
  return distance(point, { x: from.x + dx * t, y: from.y + dy * t });
}

/** A hiding place far from the pointer that can be reached without flying past it. */
function findEscape(from, pointer, area) {
  let best = from;
  let bestScore = -Infinity;
  for (let i = 0; i < 40; i++) {
    const spot = {
      x: area.left + Math.random() * (area.right - area.left),
      y: area.top + Math.random() * (area.bottom - area.top),
    };
    const score = Math.min(distance(spot, pointer), 520) + Math.min(clearance(pointer, from, spot), 150) * 3;
    if (score > bestScore) {
      best = spot;
      bestScore = score;
    }
  }
  return best;
}

/**
 * The alien. He flies in to the hero's planet, follows the pointer around the page at a safe
 * distance, and bolts when someone tries to touch him. He stays outside while a planet is open.
 * All positions are in window coordinates.
 */
export default function CuriousUfo({ sectionRef, planetRef, textRef, behindIntro }) {
  const { flying, pass, arrival } = useJourney();
  const [line, setLine] = useState("start");
  const speechRef = useRef(null);
  const speech = useRef({ line: "start", swap: 0, welcomed: 0 });
  const pilotRef = useRef(null);
  const reducedMotion = useReducedMotion();
  const pointer = useRef(null); // { x, y, vx, vy, at }
  const ship = useRef({ mood: "waiting", x: 0, y: 0, vx: 0, vy: 0, since: 0, escape: null, tilt: 0 });

  useEffect(() => {
    if (reducedMotion) return undefined;
    const notice = (e) => {
      const at = performance.now();
      const last = pointer.current;
      const gap = last ? (at - last.at) / 1000 : 1;
      const moving = e.type === "pointermove" && gap < 0.12;
      const blend = (speed, before) => before * 0.5 + (moving ? speed / Math.max(gap, 0.004) : 0) * 0.5;
      pointer.current = {
        x: e.clientX,
        y: e.clientY,
        vx: blend(e.clientX - (last?.x ?? 0), last?.vx ?? 0),
        vy: blend(e.clientY - (last?.y ?? 0), last?.vy ?? 0),
        at,
      };
    };
    // Lifting a finger also counts as leaving, but the tapped spot stays interesting
    const forget = (e) => {
      if (e.pointerType !== "touch") pointer.current = null;
    };
    window.addEventListener("pointermove", notice, { passive: true });
    window.addEventListener("pointerdown", notice, { passive: true });
    document.documentElement.addEventListener("pointerleave", forget);
    return () => {
      window.removeEventListener("pointermove", notice);
      window.removeEventListener("pointerdown", notice);
      document.documentElement.removeEventListener("pointerleave", forget);
    };
  }, [reducedMotion]);

  useAnimationFrame((time, delta) => {
    const pilot = pilotRef.current;
    if (!pilot || !planetRef.current) return;

    // An open planet makes the page behind it inert, and so does the intro, but he may fly in under that
    const planetOpen = document.getElementById("root").inert && !behindIntro;
    const s = ship.current;
    pilot.style.opacity = planetOpen || s.mood === "waiting" ? 0 : 1;
    if (planetOpen) {
      speechRef.current?.removeAttribute("data-talking");
      pointer.current = null;
      // Whoever opens one has found out already
      speech.current.welcomed = WELCOME;
      return;
    }

    const dt = Math.min(delta, 34) / 1000;
    const { innerWidth, innerHeight } = window;
    const width = pilot.offsetWidth;
    const heroBottom = sectionRef.current.getBoundingClientRect().bottom;
    const inHero = heroBottom > innerHeight * 0.5 && pass.get() < 0.3;
    const says = speech.current;
    const halfway = flying && pass.get() > 0.04 && arrival.get() < 0.93;
    if (arrival.get() < 0.5) says.welcomed = 0;
    const greeting = flying && arrival.get() >= 0.93 && says.welcomed < WELCOME;
    const area = {
      left: width * 0.6,
      right: innerWidth - width * 0.6,
      top: 70 + width * 0.45,
      bottom: innerHeight - width * 0.45,
    };
    s.since += dt;
    const become = (mood) => {
      s.mood = mood;
      s.since = 0;
      pilot.dataset.mood = mood;
    };

    if (s.mood === "waiting") {
      if (s.since < 0.1) return;
      s.x = isArabic ? innerWidth + width : -width;
      s.y = area.top + 40;
      become("arriving");
    }

    const seen = pointer.current;
    const mouse = seen;
    const patience = inHero || halfway ? BORED_AFTER : PARK_AFTER;
    const interested = mouse && performance.now() - seen.at < patience * 1000;

    // Someone is reaching for him (or he is still being chased)
    if (interested && s.since > (s.mood === "scared" ? PANIC.least : 0.1)) {
      const stillMoving = performance.now() - seen.at < 80 ? FORESIGHT : 0;
      const soon = { x: mouse.x + seen.vx * stillMoving, y: mouse.y + seen.vy * stillMoving };
      if (clearance(s, mouse, soon) < width * 0.72) {
        s.escape = findEscape(s, mouse, area);
        const way = distance(s, s.escape) || 1;
        s.vx = ((s.escape.x - s.x) / way) * 1500;
        s.vy = ((s.escape.y - s.y) / way) * 1500;
        become("scared");
      }
    }

    // Where he rests: at the planet, or further down just outside the window
    let target;
    if (inHero) {
      const planet = planetRef.current.getBoundingClientRect();
      target = { x: planet.left + planet.width * 0.66, y: planet.top + planet.height * 0.62 };
    } else if (halfway || greeting) {
      // He flies ahead below the galaxy while it is far away, and ends up in the middle of it, where no
      // planet is, with his bubble above him
      const map = document.querySelector("[data-map]").getBoundingClientRect();
      const bubble = speechRef.current?.offsetHeight ?? 0;
      const middle = map.top + map.height * 0.46 + bubble / 2 + 20 + width * 0.42;
      const near = clamp((arrival.get() - 0.5) / 0.4, 0, 1);
      target = { x: map.left + map.width / 2, y: innerHeight * 0.76 * (1 - near) + middle * near };
    } else {
      const aside = -width;
      target = { x: s.x < innerWidth / 2 ? aside : innerWidth - aside, y: clamp(s.y, area.top, innerHeight * 0.7) };
      if (!interested) {
        area.left = target.x;
        area.right = target.x;
      }
    }
    const restX = target.x;
    if (s.mood === "scared") {
      target = s.escape;
      if (s.since > PANIC.most || (s.since > PANIC.least && distance(s, target) < 30)) become("wary");
    } else if (s.mood === "wary") {
      target = s.escape;
      if (s.since > RECOVER) become("calm");
    } else if (s.mood === "arriving") {
      if (s.since > 2 || distance(s, target) < width * 0.5) become("calm");
    } else if (interested && !greeting) {
      const gap = distance(s, mouse);
      // Close enough: stay and look. Otherwise come closer, from whichever side he is on.
      const reach = gap > KEEP_AWAY ? KEEP_AWAY / gap : 1;
      target = { x: mouse.x + (s.x - mouse.x) * reach, y: mouse.y + (s.y - mouse.y) * reach };
    }
    // He may flee across the hero's text, but never lingers on top of it
    const free = { ...area };
    if (inHero && s.mood !== "scared") {
      const text = textRef.current.getBoundingClientRect();
      if (innerWidth > 992 && isArabic) free.right = Math.max(text.right - TEXT_WIDTH - width * 0.6, restX);
      else if (innerWidth > 992) free.left = Math.min(text.left + TEXT_WIDTH + width * 0.6, restX);
      else free.bottom = Math.max(area.top, text.top - width * 0.35);
    }
    const to = { x: clamp(target.x, free.left, free.right), y: clamp(target.y, free.top, free.bottom) };

    const { pull, drag, speed } = FLIGHT[s.mood] ?? FLIGHT.calm;
    s.vx += ((to.x - s.x) * pull - s.vx * drag) * dt;
    s.vy += ((to.y - s.y) * pull - s.vy * drag) * dt;
    const fast = Math.hypot(s.vx, s.vy) / speed;
    if (fast > 1) {
      s.vx /= fast;
      s.vy /= fast;
    }
    s.x += s.vx * dt;
    s.y += s.vy * dt;

    // Lean into the flight, and hover a little when standing still
    s.tilt += (clamp(s.vx * 0.035, -26, 26) - s.tilt) * Math.min(1, dt * 9);
    const bob = Math.sin(time / 620) * 5;
    const shiver = s.mood === "wary" ? Math.sin(time / 18) * 1.6 : 0;
    pilot.style.transform = `translate(${s.x + shiver}px, ${s.y + bob}px) translate(-50%, -50%) rotate(${s.tilt + Math.sin(time / 900) * 2}deg)`;

    // He talks all the way to the galaxy. Nobody chats while running away.
    const box = speechRef.current;
    if (box) {
      const next = greeting ? "landed" : halfway ? "onward" : inHero ? "start" : says.line;
      says.swap = next === says.line ? 0 : says.swap + dt;
      if (says.swap > SWAP) {
        says.line = next;
        setLine(next);
      }
      const inView = s.x > width * 0.5 && s.x < innerWidth - width * 0.5;
      const talking = s.mood === "calm" && inView && next === says.line && (inHero || halfway || greeting);
      if (greeting && talking) says.welcomed += dt;
      box.toggleAttribute("data-talking", talking);
      const half = box.offsetWidth / 2;
      const middle = clamp(s.x + (inHero ? width * 0.2 : 0), half + 12, innerWidth - half - 12);
      const above = Math.max(76, s.y + bob - width * 0.42 - 20 - box.offsetHeight);
      box.style.transform = `translate(${middle - half}px, ${above}px)`;
      box.style.setProperty("--tail", `${clamp(s.x - middle + half, 34, half * 2 - 34)}px`);
    }

    // His head turns to whatever he is interested in
    const look = interested ? mouse : { x: s.x + s.vx, y: s.y };
    pilot.style.setProperty("--look-x", `${clamp((look.x - s.x) / 60, -4, 4).toFixed(2)}px`);
    pilot.style.setProperty("--look-y", `${clamp((look.y - s.y) / 90, -2, 3).toFixed(2)}px`);
  });

  if (reducedMotion) return null;
  return createPortal(
    <>
      <Pilot ref={pilotRef} aria-hidden="true">
        <Ufo />
      </Pilot>
      {/* The line at the bottom of the hero says the same to screen readers */}
      {flying && (
        <Speech ref={speechRef} aria-hidden="true">
          <Bubble data-line={line}>
            <strong>{LINES[line][0]}</strong>
            <span>{LINES[line][1]}</span>
            <svg viewBox="0 0 26 20">
              <path d="M3 0 Q9 10 6 19 Q17 13 22 0" fill="#fff" stroke="#0a1430" strokeWidth="3" strokeLinejoin="round" />
              <path d="M3.5 -2 H21.5 V1 H3.5Z" fill="#fff" />
            </svg>
          </Bubble>
        </Speech>
      )}
    </>,
    document.body
  );
}
