import { t } from "../../i18n";
import { fonts } from "../../data/Colors-data";
import { useId } from "react";
import styled from "styled-components";
import body from "../../assets/astronaut-body.webp";
import wavingArm from "../../assets/astronaut-arm.webp";

const AstronautSvg = styled.svg`
  display: block;
  overflow: visible;

  .flag {
    transform-origin: 65px 0;
    animation: flag-wave 3.4s ease-in-out infinite alternate;
  }
  .arm {
    transform-origin: 23px 42px;
    animation: astronaut-wave 1.5s ease-in-out infinite alternate;
  }

  @keyframes flag-wave {
    from { transform: skewY(-3deg) scaleX(0.95); }
    to { transform: skewY(4deg) scaleX(1); }
  }
  @keyframes astronaut-wave {
    from { transform: rotate(-8deg); }
    to { transform: rotate(16deg); }
  }
`;

/**
 * Astronaut waving next to a planted flag. The feet stand on the bottom edge.
 * The figure is a rendered 3D model; its waving arm is a separate picture so it can move.
 */
export function Astronaut({ size = 74 }) {
  const id = `astronaut${useId().replace(/:/g, "")}`;

  return (
    <AstronautSvg width={size} height={size * 0.9} viewBox="0 0 100 90" aria-hidden="true">
      <defs>
        <linearGradient id={`${id}-pole`}>
          <stop offset="0" stopColor="#f8fafc" />
          <stop offset="0.45" stopColor="#b6c4d4" />
          <stop offset="1" stopColor="#475569" />
        </linearGradient>
        {/* Light and shade along the folds of the cloth */}
        <linearGradient id={`${id}-cloth`}>
          <stop offset="0" stopColor="#0369a1" />
          <stop offset="0.22" stopColor="#38bdf8" />
          <stop offset="0.48" stopColor="#0284c7" />
          <stop offset="0.74" stopColor="#4cc9fb" />
          <stop offset="1" stopColor="#0273b0" />
        </linearGradient>
      </defs>
      <rect x="63.7" y="5" width="2.6" height="85" rx="1.3" fill={`url(#${id}-pole)`} />
      <g className="flag">
        <path d="M66 7 Q74 4 82 7 T98 7 L92 17 L98 27 Q90 30 82 27 T66 27 Z" fill={`url(#${id}-cloth)`} />
        <text x="78" y="22" fontSize="14" fontWeight="800" fill="#fff" textAnchor="middle" fontFamily={fonts.display}>
          {t("N", "ن")}
        </text>
      </g>
      <image className="arm" href={wavingArm} width="100" height="90" />
      <image href={body} width="100" height="90" />
    </AstronautSvg>
  );
}
