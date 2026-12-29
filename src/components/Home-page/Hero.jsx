import { useCallback, useRef, useState } from "react";
import styled from "styled-components";
import { Container } from "react-bootstrap";
import { motion, useTransform } from "framer-motion";
import { useJourney } from "./Journey";
import { FaPhone, FaEnvelope, FaLinkedin, FaGithub, FaArrowLeft, FaArrowRight, FaChevronDown } from "react-icons/fa";
import { colors, fonts, gradients, ease } from "../../data/Colors-data";
import StarText from "../common/StarText";
import HeroScene from "./HeroScene";
import CuriousUfo from "./CuriousUfo";
import Intro from "./Intro";
import { shouldPlayIntro } from "../../hooks/shouldPlayIntro";
import { t } from "../../i18n";

const HeroSection = styled.section`
  min-height: calc(100vh - 30px);
  display: flex;
  align-items: center;
  padding: clamp(2rem, 5vw, 4rem) 0;
  position: relative;
  /* The orbits may reach past the sides, and the glow past the bottom */
  overflow-x: clip;

  /* Room for the line that invites to take off */
  [data-flying] & {
    padding-bottom: 5.25rem;
  }
`;

/* The hero fills the window, so this says there is more ahead. It goes as soon as the flight begins. */
const TakeOff = styled(motion.button)`
  position: absolute;
  inset-inline: 0;
  bottom: 0.9rem;
  z-index: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.35rem;
  width: fit-content;
  margin-inline: auto;
  padding: 0.4rem 1rem;
  border: 0;
  border-radius: 8px;
  background: none;
  color: #d5ecff;
  font-size: ${t("0.88rem", "0.95rem")};
  font-weight: 600;
  text-shadow: 0 0 10px #010510, 0 1px 4px #010510;

  svg {
    color: ${colors.accentLight};
    animation: take-off 2.2s ease-in-out infinite;
  }

  @keyframes take-off {
    0%, 100% { transform: translateY(-2px); opacity: 0.6; }
    50% { transform: translateY(4px); opacity: 1; }
  }
`;

/* Everything here grows and drifts apart as the visitor flies past it */
const Passing = styled(motion.div)`
  width: 100%;

  /* Flying past stretches one picture of the hero, instead of drawing its text and shadows again at every size */
  html:not([data-quality="0"]) & {
    will-change: transform;
  }
`;

const Grid = styled.div`
  display: grid;
  grid-template-columns: 1.1fr 0.9fr;
  gap: clamp(2rem, 5vw, 4rem);
  align-items: center;
  width: 100%;

  @media (max-width: 992px) {
    grid-template-columns: 1fr;
  }
`;

const Content = styled(motion.div)``;

const Eyebrow = styled.div`
  display: inline-flex;
  align-items: center;
  gap: 0.6rem;
  font-family: ${fonts.mono};
  font-size: ${t("0.72rem", "0.88rem")};
  letter-spacing: 0.14em;
  text-transform: uppercase;
  color: ${colors.accentLight};
  margin-bottom: 1.5rem;
`;

const StatusDot = styled.span`
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: ${colors.neon};
  box-shadow: 0 0 10px ${colors.neon};
  animation: pulse 2.4s ease-in-out infinite;

  @keyframes pulse {
    0%, 100% { opacity: 1; transform: scale(1); }
    50% { opacity: 0.5; transform: scale(0.85); }
  }
`;

const HeroTitle = styled.h1`
  font-family: ${fonts.display};
  font-size: clamp(2.8rem, 7vw, 4.8rem);
  font-weight: 800;
  line-height: ${t(1.02, 1.3)};
  letter-spacing: -0.04em;
  margin: 0 0 1rem;

  /* Gives the letters an edge and lifts them off the background */
  filter: drop-shadow(0 1px 0 #1b6fb0) drop-shadow(0 2px 0 #0d4377) drop-shadow(0 14px 18px rgba(0, 0, 0, 0.65));

  [data-letters] {
    display: block;
    width: fit-content;
    padding-inline-end: 0.06em;
    background: ${gradients.text};
    -webkit-background-clip: text;
    -webkit-text-fill-color: transparent;
    background-clip: text;
  }
`;

/* Each line of the name rises out of an invisible edge */
const NameLine = styled.span`
  display: block;
  overflow: clip;
  overflow-clip-margin: 0.12em;

  > span {
    display: block;
  }
`;

const HeroLine = styled.p`
  font-size: clamp(1rem, 2vw, 1.2rem);
  /* Bright enough to read on its own; the stars only add sparkle */
  color: #a9c0dc;
  text-shadow: 0 0 12px rgba(125, 190, 255, 0.35);
  line-height: 1.7;
  max-width: 520px;
  margin: 0 0 2rem;
`;

const Actions = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 0.75rem;
  margin-bottom: 2rem;
`;

const PrimaryBtn = styled(motion.a)`
  display: inline-flex;
  align-items: center;
  gap: 0.55rem;
  padding: 0.8rem 1.6rem;
  border-radius: 6px;
  background: linear-gradient(135deg, #0ea5e9, #38bdf8);
  color: #021018;
  font-weight: 700;
  font-size: 0.92rem;
  text-decoration: none;
  box-shadow: 0 4px 24px rgba(14, 165, 233, 0.35);
  transition: transform 0.2s ease, box-shadow 0.2s ease;

  &:hover {
    color: #021018;
    box-shadow: 0 8px 32px rgba(56, 189, 248, 0.45);
  }
`;

const SocialRow = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
`;

const SocialLink = styled(motion.a)`
  display: inline-flex;
  align-items: center;
  gap: 0.4rem;
  padding: 0.5rem 0.85rem;
  border-radius: 6px;
  border: 1px solid ${colors.border};
  background: ${colors.accentSoft};
  color: ${colors.white};
  font-size: 0.82rem;
  font-weight: 500;
  text-decoration: none;
  transition: border-color 0.2s ease, background 0.2s ease;

  svg {
    color: ${colors.accentLight};
    font-size: 0.85rem;
  }

  &:hover {
    border-color: ${colors.borderHover};
    background: rgba(56, 189, 248, 0.16);
    color: ${colors.white};
  }
`;

const Visual = styled.div`
  display: flex;
  align-items: center;
  justify-content: center;

  @media (max-width: 992px) {
    order: -1;
    padding: 4rem 0 0.25rem;
  }
`;

const NAME = t(["Noon", "Almutaz"], ["نون", "المعتز"]);
const BIO = t(
  "Building precise, performant web experiences — from interface craft to full-stack delivery across React, Next.js, and .NET.",
  "أبني تجارب ويب دقيقة وسريعة، من تصميم الواجهات إلى تطوير الأنظمة كاملة باستخدام React و\u200E.NET وNext.js."
);
const ForwardIcon = t(FaArrowRight, FaArrowLeft);

const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.12, delayChildren: 0.15 },
  },
};

const itemVariants = {
  hidden: { opacity: 0, y: 24 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.7, ease } },
};

const nameVariants = {
  hidden: { y: "115%" },
  visible: { y: 0, transition: { duration: 0.9, ease: [0.16, 0.84, 0.3, 1] } },
};

// The intro writes the name in stars while the page appears; the letters then take their place
const writtenVariants = {
  hidden: { opacity: 0 },
  visible: { opacity: 1, transition: { duration: 0.55 } },
};

export default function Hero() {
  const titleRef = useRef(null);
  const [playIntro] = useState(shouldPlayIntro);
  const [introOnScreen, setIntroOnScreen] = useState(playIntro);
  const [started, setStarted] = useState(!playIntro);
  const start = useCallback(() => setStarted(true), []);
  const [written, setWritten] = useState(!playIntro);
  const finishName = useCallback(() => setWritten(true), []);
  const endIntro = useCallback(() => setIntroOnScreen(false), []);
  const sectionRef = useRef(null);
  const planetRef = useRef(null);
  const textRef = useRef(null);

  const { flying, pass, flyToGalaxy } = useJourney();
  const hintOpacity = useTransform(pass, [0, 0.12], [1, 0]);
  const hintVisibility = useTransform(pass, (v) => (v < 0.12 ? "visible" : "hidden"));
  const scale = useTransform(pass, (v) => 1 / (1 - 0.74 * v));
  const opacity = useTransform(pass, [0.3, 0.95], [1, 0]);
  const visibility = useTransform(pass, (v) => (v < 0.98 ? "visible" : "hidden"));

  return (
    <HeroSection ref={sectionRef}>
      <Passing style={flying ? { scale, opacity, visibility } : undefined}>
      <Container>
        <Grid>
          <Content
            ref={textRef}
            variants={containerVariants}
            initial="hidden"
            animate={started ? "visible" : "hidden"}
          >
            <motion.div variants={itemVariants}>
              <Eyebrow>
                <StatusDot />
                {t("Software Engineer · Open to opportunities", "هندسة برمجيات · أرحّب بالفرص الجديدة")}
              </Eyebrow>
            </motion.div>

            <HeroTitle ref={titleRef}>
              {NAME.map((name) => (
                <NameLine key={name}>
                  <motion.span
                    variants={playIntro ? writtenVariants : nameVariants}
                    initial={playIntro ? "hidden" : undefined}
                    animate={playIntro ? (written ? "visible" : "hidden") : undefined}
                  >
                    <span data-letters>{name}</span>{" "}
                  </motion.span>
                </NameLine>
              ))}
            </HeroTitle>

            <motion.div variants={itemVariants}>
              <HeroLine>
                <StarText gap={1.9} size={0.42} glints={6}>
                  {BIO}
                </StarText>
              </HeroLine>
            </motion.div>

            <motion.div variants={itemVariants}>
              <Actions>
                <PrimaryBtn
                  href="#projects"
                  whileHover={{ scale: 1.03, y: -2 }}
                  whileTap={{ scale: 0.98 }}
                >
                  {t("View Projects", "شاهد مشاريعي")} <ForwardIcon size={12} />
                </PrimaryBtn>
              </Actions>
            </motion.div>

            <motion.div variants={itemVariants}>
              <SocialRow>
                {/* <SocialLink href="tel:+966581019574" whileHover={{ y: -2 }}>
                  <FaPhone /> 
                </SocialLink> */}
                <SocialLink href="mailto:noonalmutaz002@gmail.com" whileHover={{ y: -2 }}>
                  <FaEnvelope /> {t("Email", "البريد")}
                </SocialLink>
                <SocialLink
                  href="https://www.linkedin.com/in/noon-almutaz-059a61267"
                  target="_blank"
                  rel="noreferrer"
                  whileHover={{ y: -2 }}
                >
                  <FaLinkedin /> LinkedIn
                </SocialLink>
                <SocialLink
                  href="https://github.com/NoonMutaz"
                  target="_blank"
                  rel="noreferrer"
                  whileHover={{ y: -2 }}
                >
                  <FaGithub /> GitHub
                </SocialLink>
              </SocialRow>
            </motion.div>
          </Content>

          <Visual>
            <HeroScene stageRef={planetRef} started={started} />
          </Visual>
        </Grid>
      </Container>
      </Passing>
      {flying && started && (
        <motion.div style={{ opacity: hintOpacity, visibility: hintVisibility }}>
          <TakeOff
            type="button"
            onClick={flyToGalaxy}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.8, delay: playIntro ? 2 : 1 }}
          >
            {t("Scroll to fly through space", "انزل وانطلق في الفضاء")}
            <FaChevronDown size={14} aria-hidden="true" />
          </TakeOff>
        </motion.div>
      )}
      {started && <CuriousUfo sectionRef={sectionRef} planetRef={planetRef} textRef={textRef} behindIntro={introOnScreen} />}
      {introOnScreen && <Intro titleRef={titleRef} onReveal={start} onWritten={finishName} onEnd={endIntro} />}
    </HeroSection>
  );
}
