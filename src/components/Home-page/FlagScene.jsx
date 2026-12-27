import styled from "styled-components";
import { motion } from "framer-motion";
import { fonts } from "../../data/Colors-data";

// Where things are on an inhabited planet, as a share of its diameter. The astronaut drawing
// is 100 units wide and 90 tall, with the flagpole at x = 65 (see SpaceTravellers).
const UNIT = 0.0046;
const POLE_X = 0.6058;
const GROUND_Y = 0.03;
const UNFURL = { delay: 0.95, duration: 0.75, ease: [0.16, 0.84, 0.3, 1] };

/** Camera position and flag placement, in px, for the current window size. */
export function flagLayout() {
  const { innerWidth: w, innerHeight: h } = window;
  const wide = w >= 992;
  const unit = wide ? Math.min(h * 0.5, w * 0.31) / 90 : Math.min(h * 0.2, 170) / 90;
  const diameter = unit / UNIT;
  const poleX = wide ? Math.max(24, (w - 1240) / 2) + 62 * unit : w * 0.62;
  const groundY = wide ? h * 0.88 : h - 64;
  const flagTop = wide ? Math.max(92, h * 0.13) : 88;

  return {
    wide,
    planet: { x: poleX - POLE_X * diameter, y: groundY - GROUND_Y * diameter, diameter },
    pole: { x: poleX, width: 2.4 * unit, top: flagTop - 14, height: groundY - flagTop + 14, startHeight: 84 * unit },
    flag: wide
      ? { left: poleX, top: flagTop, width: Math.min(840, w - poleX - 32), maxHeight: groundY - flagTop - 24 }
      : { left: 16, top: flagTop, width: w - 32, maxHeight: groundY - 92 * unit - flagTop - 6 },
  };
}

// Outline of the cloth at one moment of its wave; it moves more the further it is from the pole
function clothOutline(phase, wide) {
  const steps = 24;
  const edge = Array.from({ length: steps + 1 }, (_, i) => {
    const t = i / steps;
    const reach = wide ? t : 0.5;
    return [t * 100, 8 + Math.sin(t * 7 + phase) * 8 * reach];
  });
  const top = edge.map(([x, y]) => `${x.toFixed(1)}% ${y.toFixed(1)}px`);
  const bottom = edge.map(([x, y]) => `${x.toFixed(1)}% calc(100% - ${(16 - y).toFixed(1)}px)`).reverse();
  return `polygon(${[...(wide ? top : ["0% 0px", "100% 0px"]), ...bottom].join(", ")})`;
}

const waveFrames = (wide) =>
  [0, 25, 50, 75, 100]
    .map((at) => `${at}% { clip-path: ${clothOutline((-at / 100) * Math.PI * 2, wide)}; }`)
    .join("\n");

const Pole = styled(motion.span)`
  position: absolute;
  border-radius: 99px;
  background: linear-gradient(to right, #f1f5f9, #94a3b8);
  transform-origin: bottom;
`;

/* On small screens the flag hangs from a crossbar instead */
const Crossbar = styled(motion.span)`
  position: absolute;
  height: 6px;
  border-radius: 99px;
  background: linear-gradient(to bottom, #f1f5f9, #94a3b8);
`;

const Cloth = styled(motion.div)`
  position: absolute;
  display: flex;
  background:
    linear-gradient(to bottom, #7dd3fc 0 22px, transparent 22px),
    repeating-linear-gradient(97deg, rgba(255, 255, 255, 0.07) 0, rgba(0, 12, 34, 0.12) 110px, rgba(255, 255, 255, 0.07) 220px),
    linear-gradient(120deg, #0b5c98, #0a3d72 60%, #0b4a86);
  animation: ${({ $wide }) => ($wide ? "cloth-wide" : "cloth-hung")} 6s linear infinite;

  @keyframes cloth-wide {
    ${waveFrames(true)}
  }
  @keyframes cloth-hung {
    ${waveFrames(false)}
  }
`;

const Print = styled.div`
  flex: 1;
  min-width: 0;
  margin-top: 22px;
  overflow-y: auto;
  overscroll-behavior: contain;
  padding: ${({ $wide }) => ($wide ? "1.5rem 2.25rem 2.25rem 2rem" : "1rem 1.25rem 2.5rem")};
  /* Text fades out before it reaches the hem */
  mask-image: linear-gradient(to top, transparent 14px, #000 44px);

  &:focus-visible {
    outline: 2px solid #7dd3fc;
    outline-offset: -8px;
  }
`;

const Title = styled.h2`
  margin: 0 0 0.3rem;
  font-family: ${fonts.display};
  font-size: clamp(1.7rem, 3.4vw, 2.5rem);
  font-weight: 800;
  letter-spacing: -0.03em;
  color: #fff;
`;

const Subtitle = styled.p`
  margin: 0 0 1.1rem;
  color: #bfe6ff;
`;

/** The astronaut's flag, grown large enough to read. */
export default function FlagScene({ layout, title, subtitle, children }) {
  const { wide, pole, flag } = layout;
  const folded = wide ? { scaleX: 0 } : { scaleY: 0 };
  const open = wide ? { scaleX: 1 } : { scaleY: 1 };
  const leave = { duration: 0.25 };

  return (
    <>
      <Pole
        aria-hidden="true"
        style={{ left: pole.x - pole.width / 2, top: pole.top, width: pole.width, height: pole.height }}
        initial={{ opacity: 0, scaleY: pole.startHeight / pole.height }}
        animate={{ opacity: 1, scaleY: 1 }}
        exit={{ opacity: 0, transition: leave }}
        transition={{ ...UNFURL, delay: 0.85, duration: 0.5, opacity: { delay: 0.85, duration: 0.15 } }}
      />
      {!wide && (
        <Crossbar
          aria-hidden="true"
          style={{ left: flag.left - 5, width: flag.width + 10, top: flag.top - 3 }}
          initial={{ opacity: 0, scaleX: 0 }}
          animate={{ opacity: 1, scaleX: 1 }}
          exit={{ opacity: 0, transition: leave }}
          transition={{ ...UNFURL, duration: 0.4 }}
        />
      )}
      <Cloth
        $wide={wide}
        style={{ ...flag, transformOrigin: wide ? "left center" : "center top" }}
        initial={folded}
        animate={open}
        exit={{ ...folded, transition: leave }}
        transition={UNFURL}
      >
        <Print $wide={wide} tabIndex={0} role="region" aria-labelledby="planet-title">
          <Title id="planet-title">{title}</Title>
          {subtitle && <Subtitle>{subtitle}</Subtitle>}
          {children}
        </Print>
      </Cloth>
    </>
  );
}
