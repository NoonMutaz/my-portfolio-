import { useId } from "react";
import styled from "styled-components";

const LIGHTS = [
  [17, 73],
  [38, 81],
  [63, 85.5],
  [97, 85.5],
  [122, 81],
  [143, 73],
];

const DOME = "M40 64 C40 -14 120 -14 120 64 A40 8 0 0 1 40 64 Z";

const UfoSvg = styled.svg`
  display: block;
  width: 100%;
  height: auto;
  overflow: visible;

  .light {
    animation: ufo-light 1.2s ease-in-out infinite;
  }
  .hand {
    transform-origin: 101px 62px;
    animation: ufo-wave 0.45s ease-in-out infinite alternate;
  }
  .eyes {
    transform-origin: 80px 35px;
    animation: ufo-blink 2.6s linear infinite;
  }

  /* The head follows --look-x / --look-y, which the pilot's owner may set */
  .head {
    transform: translate(var(--look-x, 0), var(--look-y, 0));
  }
  .gasp {
    opacity: 0;
  }
  [data-mood="scared"] &,
  [data-mood="wary"] & {
    .eyes {
      animation: none;
      transform: scale(1.22);
    }
    .hand {
      animation-duration: 0.12s;
    }
    .smile {
      opacity: 0;
    }
    .gasp {
      opacity: 1;
    }
  }

  @keyframes ufo-light {
    0%, 100% { opacity: 1; }
    50% { opacity: 0.25; }
  }
  @keyframes ufo-wave {
    from { transform: rotate(-12deg); }
    to { transform: rotate(16deg); }
  }
  @keyframes ufo-blink {
    0%, 92%, 100% { transform: scaleY(1); }
    96% { transform: scaleY(0.08); }
  }
`;

/** Oval flying saucer with a waving green alien under a glass dome. */
export default function Ufo() {
  const id = `ufo${useId().replace(/:/g, "")}`;

  return (
    <UfoSvg viewBox="0 0 160 120" aria-hidden="true">
      <defs>
        <clipPath id={`${id}-dome`}>
          <path d={DOME} />
        </clipPath>
        <linearGradient id={`${id}-hull`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#f1f5f9" />
          <stop offset="0.45" stopColor="#a9b8ca" />
          <stop offset="1" stopColor="#475569" />
        </linearGradient>
        <radialGradient id={`${id}-skin`} cx="0.38" cy="0.28" r="0.85">
          <stop offset="0" stopColor="#bbf7a0" />
          <stop offset="0.5" stopColor="#5fd35a" />
          <stop offset="1" stopColor="#1f8a3f" />
        </radialGradient>
        <radialGradient id={`${id}-glass`} cx="0.35" cy="0.25" r="0.9">
          <stop offset="0" stopColor="#e0f2fe" stopOpacity="0.32" />
          <stop offset="0.6" stopColor="#7dd3fc" stopOpacity="0.12" />
          <stop offset="1" stopColor="#38bdf8" stopOpacity="0.4" />
        </radialGradient>
        <radialGradient id={`${id}-thrust`}>
          <stop offset="0" stopColor="#86efac" stopOpacity="0.75" />
          <stop offset="1" stopColor="#4ade80" stopOpacity="0" />
        </radialGradient>
      </defs>

      <ellipse cx="80" cy="96" rx="46" ry="15" fill={`url(#${id}-thrust)`} />

      {/* Hull, with the cockpit opening the dome sits in */}
      <ellipse cx="80" cy="80" rx="42" ry="17" fill="#334155" />
      <ellipse cx="80" cy="70" rx="78" ry="19" fill={`url(#${id}-hull)`} />
      <ellipse cx="80" cy="64.5" rx="45" ry="10.5" fill="#64748b" />
      {LIGHTS.map(([x, y], i) => (
        <circle
          key={x}
          className="light"
          cx={x}
          cy={y}
          r="3.3"
          fill={i % 2 ? "#fde047" : "#4ade80"}
          style={{ animationDelay: `${i * -0.2}s` }}
        />
      ))}

      {/* Inside of the dome */}
      <path d={DOME} fill="#0b2a52" opacity="0.55" />

      {/* Alien */}
      <g clipPath={`url(#${id}-dome)`}>
        <path d="M60 76 Q61 54 80 54 Q99 54 100 76 Z" fill="#2f9e4b" />
        <g className="hand">
          <path d="M95 64 L108 47" stroke="#5fd35a" strokeWidth="5" strokeLinecap="round" />
          <path d="M108 47 L105 41 M108 47 L110.5 40.5 M108 47 L114 44" stroke="#8be77a" strokeWidth="2.6" strokeLinecap="round" />
        </g>
        <g className="head">
        <path d="M72 20 Q69 11 65 9 M88 20 Q91 11 95 9" stroke="#5fd35a" strokeWidth="2" strokeLinecap="round" fill="none" />
        <circle cx="65" cy="9" r="2.6" fill="#d9f99d" />
        <circle cx="95" cy="9" r="2.6" fill="#d9f99d" />
        <path d="M80 57 C68 57 58 41 59 31 C60 20 69 15.5 80 15.5 C91 15.5 100 20 101 31 C102 41 92 57 80 57 Z" fill={`url(#${id}-skin)`} />
        <g className="eyes">
          <ellipse cx="70.5" cy="35" rx="6.2" ry="9" transform="rotate(-24 70.5 35)" fill="#06120c" />
          <ellipse cx="89.5" cy="35" rx="6.2" ry="9" transform="rotate(24 89.5 35)" fill="#06120c" />
          <circle cx="69" cy="30.5" r="2.1" fill="#fff" />
          <circle cx="87.5" cy="30.5" r="2.1" fill="#fff" />
        </g>
        <path className="smile" d="M75 48.5 Q80 52.5 85 48.5" stroke="#0f5a2a" strokeWidth="1.8" strokeLinecap="round" fill="none" />
        <ellipse className="gasp" cx="80" cy="49.5" rx="3.2" ry="3.8" fill="#0f3d20" />
        </g>
      </g>

      {/* Glass */}
      <path d={DOME} fill={`url(#${id}-glass)`} stroke="#bae6fd" strokeOpacity="0.75" strokeWidth="1.4" />
      <path d="M49 44 Q51 21 66 11.5" stroke="#fff" strokeOpacity="0.8" strokeWidth="3.4" strokeLinecap="round" fill="none" />
    </UfoSvg>
  );
}
