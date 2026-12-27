import styled from "styled-components";
import { Container } from "react-bootstrap";
import Navbar from "./Navbar";
import Hero from "./Hero";
import Galaxy from "./Galaxy";
import Footer from "../common/Footer";
import BackToTop from "../common/BackToTop";
import GhostCursor from '../common/GhostCursor'

import { colors, fonts } from "../../data/Colors-data";
import { t } from "../../i18n";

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

const Heading = styled.div`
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
`;

function HomePage() {
  return (
    <PageShell>
<PageShell>
  <GhostCursor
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
  />

  <Navbar />
  <BackToTop />
  <Hero />

      <Section id="galaxy" style={{ overflow: "clip" }}>
        <Container>
          <Heading>
            <h2>{t("Explore my galaxy", "استكشف مجرتي")}</h2>
            <p>{t("Pick a planet or a spacecraft to see what's inside.", "اختر كوكبًا أو مركبة لترى ما بداخلها.")}</p>
          </Heading>
        </Container>
        <Galaxy />
      </Section>
</PageShell>
      <Footer />
    </PageShell>
  );
}

export default HomePage;
