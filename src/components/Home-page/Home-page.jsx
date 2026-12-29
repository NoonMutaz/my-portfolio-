import { lazy, Suspense, useEffect, useState } from "react";
import styled from "styled-components";
import { Container } from "react-bootstrap";
import { motion, useTransform } from "framer-motion";
import Navbar from "./Navbar";
import Hero from "./Hero";
import Galaxy from "./Galaxy";
import Journey, { useJourney } from "./Journey";
import Footer from "../common/Footer";
import BackToTop from "../common/BackToTop";
import { colors, fonts } from "../../data/Colors-data";
import { t } from "../../i18n";

// The cursor trail brings a whole 3D library along, so it is fetched once the opening shot is over
const GhostCursor = lazy(() => import("../common/GhostCursor"));
const TRAIL_AFTER_MS = 5000;

const PageShell = styled.div`
  position: relative;
  z-index: 1;
`;

const Section = styled.section`
  padding: clamp(2.5rem, 5vh, 3.5rem) 0;
  position: relative;
  scroll-margin-top: 67px;

  &::before {
    content: "";
    position: absolute;
    top: 0;
    left: 50%;
    transform: translateX(-50%);
    width: min(90%, 1100px);
    height: 1px;
    background: linear-gradient(
      to right,
      transparent,
      ${colors.border},
      transparent
    );
  }
`;

/* While flying, the galaxy has the window to itself, below the navbar */
const FlightSection = styled(Section)`
  overflow: clip;

  [data-flying] & {
    /* The part of the scene that is in view while flying is its bottom end */
    align-self: end;
    display: flex;
    flex-direction: column;
    justify-content: center;
    min-height: calc(100vh - 72px);
    min-height: calc(100svh - 72px);
    padding: 0.75rem 0 0;
    pointer-events: none;

    &::before {
      display: none;
    }
  }
`;

const Heading = styled(motion.div)`
  text-align: center;

  h2 {
    margin: 0;
    font-family: ${fonts.display};
    font-size: clamp(1.75rem, 4vw, 2.4rem);
    font-weight: 700;
    letter-spacing: -0.03em;
    line-height: 1.15;
    color: ${colors.white};
  }

  p {
    margin: 0.4rem 0 0;
    color: ${colors.muted};
  }

  /* In a low window the planets need the room more */
  @media (max-height: 600px) {
    [data-flying] & h2 {
      font-size: 1.45rem;
    }

    [data-flying] & p {
      display: none;
    }
  }
`;

function GalaxySection() {
  const { flying, arrival } = useJourney();
  // The heading comes up when the planets are close, so they are alone in the dark at first
  const opacity = useTransform(arrival, [0.6, 0.85], [0, 1]);
  const scale = useTransform(arrival, [0.6, 1], [0.8, 1]);

  return (
    <FlightSection id="galaxy">
      <Container>
        <Heading style={flying ? { opacity, scale } : undefined}>
          <h2>{t("Explore my galaxy", "استكشف مجرتي")}</h2>
          <p>{t("Pick a planet or a spacecraft to see what's inside.", "اختر كوكبًا أو مركبة لترى ما بداخلها.")}</p>
        </Heading>
      </Container>
      <Galaxy />
    </FlightSection>
  );
}

function HomePage() {
  const [trail, setTrail] = useState(false);
  useEffect(() => {
    // It follows a mouse, so touch screens do without it
    if (!window.matchMedia("(hover: hover)").matches) return undefined;
    const timer = setTimeout(() => setTrail(true), TRAIL_AFTER_MS);
    return () => clearTimeout(timer);
  }, []);

  return (
    <PageShell>
<PageShell>
  {trail && <Suspense fallback={null}><GhostCursor
    color="#3B82F6"
    brightness={2}
    edgeIntensity={0}
    trailLength={40}
    inertia={0.19}
    grainIntensity={0.05}
    bloomStrength={0.3}
    bloomRadius={1}
    bloomThreshold={0.025}
    fadeDelayMs={1000}
    fadeDurationMs={1500}
    style={{
      position: "fixed",
      inset: 0,
      width: "100vw",
      height: "100vh",
      pointerEvents: "none",
      zIndex: -1,
    }}
  /></Suspense>}

  <Navbar />
  <BackToTop />
  <Journey>
    <Hero />
    <GalaxySection />
  </Journey>
</PageShell>
      <Footer />
    </PageShell>
  );
}

export default HomePage;
