import { useId } from "react";
import styled from "styled-components";
import rocket from "../../assets/rocket.webp";

const RocketSvg = styled.svg`
  display: block;
  width: 100%;
  height: 100%;
  overflow: visible;

  .flame {
    animation: rocket-flame 0.34s ease-in-out infinite alternate;
  }

  .flame + .flame {
    animation-duration: 0.23s;
  }

  @keyframes rocket-flame {
    from { transform: scale(0.88, 0.76); }
    to { transform: scale(1, 1.08); }
  }

  @media (prefers-reduced-motion: reduce) {
    .flame { animation: none; }
  }
`;

/** Rocket climbing to the upper right (a rendered 3D model). `still` freezes its flame. */
export default function Rocket({ still = false }) {
  const id = `rocket${useId().replace(/:/g, "")}`;
  const pause = still ? { animation: "none" } : undefined;

  return (
    <RocketSvg viewBox="0 0 100 100" aria-hidden="true">
      <defs>
        <linearGradient id={`${id}-outer`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fb923c" />
          <stop offset="0.45" stopColor="#f97316" stopOpacity="0.75" />
          <stop offset="1" stopColor="#ef4444" stopOpacity="0" />
        </linearGradient>
        <linearGradient id={`${id}-inner`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffffff" />
          <stop offset="0.4" stopColor="#fde68a" />
          <stop offset="1" stopColor="#fbbf24" stopOpacity="0" />
        </linearGradient>
      </defs>
      {/* Origin at the nozzle, pointing away from the nose */}
      <g transform="translate(36.6 69.2) rotate(35.6)">
        <path className="flame" style={pause} d="M-7 0 C-9.5 9 -4 17 0 29 C4 17 9.5 9 7 0 Z" fill={`url(#${id}-outer)`} />
        <path className="flame" style={pause} d="M-4.4 0 C-5.6 6 -2.2 11 0 18 C2.2 11 5.6 6 4.4 0 Z" fill={`url(#${id}-inner)`} />
      </g>
      <image href={rocket} width="100" height="100" />
    </RocketSvg>
  );
}
