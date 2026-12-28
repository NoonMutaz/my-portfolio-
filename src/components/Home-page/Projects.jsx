import { useRef, useState } from "react";
import styled from "styled-components";
import { motion, useReducedMotion } from "framer-motion";
import { FaChevronLeft, FaChevronRight, FaExternalLinkAlt, FaGithub } from "react-icons/fa";
import { colors, fonts } from "../../data/Colors-data";
import { projects } from "../../data/Projects-data";
import { t } from "../../i18n";

const Console = styled.div`
  position: relative;
  display: grid;
  grid-template-columns: minmax(0, 1fr) 290px;
  grid-template-areas:
    "screen missions"
    "info info";
  gap: 1.25rem;
  padding: clamp(0.9rem, 2vw, 1.5rem);
  border-radius: 34px 34px 22px 22px;
  border: 1px solid rgba(125, 211, 252, 0.22);
  background: linear-gradient(170deg, #16294a 0%, #0a1730 38%, #050d1f 100%);
  box-shadow:
    0 30px 70px rgba(0, 0, 0, 0.6),
    0 0 60px rgba(14, 165, 233, 0.1),
    inset 0 1px 0 rgba(255, 255, 255, 0.16),
    inset 0 -14px 30px rgba(0, 0, 0, 0.45);

  @media (max-width: 992px) {
    grid-template-columns: minmax(0, 1fr);
    grid-template-areas: "screen" "missions" "info";
    border-radius: 26px 26px 18px 18px;
  }
`;

const Screen = styled.div`
  grid-area: screen;
  position: relative;
  aspect-ratio: 2.1;
  overflow: hidden;
  border-radius: 40px 40px 26px 26px / 30px 30px 20px 20px;
  border: 6px solid #0b1a35;
  background: #010510;
  box-shadow:
    0 0 0 1px rgba(125, 211, 252, 0.3),
    0 0 34px rgba(56, 189, 248, 0.22);

  /* Glass: a soft reflection and faint scan lines */
  &::after {
    content: "";
    position: absolute;
    inset: 0;
    pointer-events: none;
    background:
      linear-gradient(118deg, rgba(255, 255, 255, 0.09) 0 16%, transparent 32%),
      repeating-linear-gradient(to bottom, rgba(1, 5, 16, 0.13) 0 1px, transparent 1px 4px);
    box-shadow: inset 0 0 50px rgba(1, 5, 16, 0.55);
  }

  @media (max-width: 576px) {
    border-width: 4px;
    border-radius: 24px 24px 16px 16px;
  }
`;

const Feed = styled(motion.div)`
  position: absolute;
  inset: 0;

  img,
  video {
    display: block;
    width: 100%;
    height: 100%;
    object-fit: ${({ $fit }) => $fit};
  }
`;

const Missions = styled.div`
  grid-area: missions;
  display: flex;
  flex-direction: column;
  gap: 0.7rem;

  @media (max-width: 992px) {
    display: grid;
    grid-template-columns: repeat(${projects.length}, minmax(0, 1fr));
  }

  /* No room for every name side by side: the pager takes over */
  @media (max-width: 720px) {
    display: none;
  }
`;

const MissionButton = styled.button`
  position: relative;
  flex: 1;
  display: flex;
  flex-direction: column;
  justify-content: center;
  gap: 0.2rem;
  padding-block: 0.75rem;
  padding-inline: 1.9rem 1rem;
  text-align: start;
  border-radius: 10px;
  border: 1px solid ${({ $active }) => ($active ? colors.borderHover : colors.border)};
  background: ${({ $active }) =>
    $active ? "linear-gradient(100deg, rgba(14, 165, 233, 0.32), rgba(14, 165, 233, 0.08))" : "rgba(1, 5, 16, 0.45)"};
  color: ${({ $active }) => ($active ? colors.white : "#a9c0d6")};
  transition: background 0.25s ease, border-color 0.25s ease, color 0.25s ease;

  /* Status lamp */
  &::before {
    content: "";
    position: absolute;
    inset-inline-start: 0.85rem;
    top: 50%;
    width: 7px;
    height: 7px;
    margin-top: -3.5px;
    border-radius: 50%;
    background: ${({ $active }) => ($active ? "#4ade80" : "#33475f")};
    box-shadow: ${({ $active }) => ($active ? "0 0 10px #4ade80" : "none")};
  }

  &:hover {
    border-color: ${colors.borderHover};
    color: ${colors.white};
  }
`;

const MissionCode = styled.span`
  font-family: ${fonts.mono};
  font-size: 0.68rem;
  letter-spacing: 0.14em;
  color: ${colors.accentLight};
`;

const MissionName = styled.span`
  font-family: ${fonts.display};
  font-size: 1rem;
  font-weight: 600;
  line-height: 1.25;
`;

/* On a phone: where you are, and buttons that name what comes next */
const Pager = styled.div`
  grid-area: missions;
  display: none;
  align-items: stretch;
  gap: 0.6rem;

  @media (max-width: 720px) {
    display: flex;
  }
`;

const PagerButton = styled.button`
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 0.75rem;
  min-width: 48px;
  /* Room for a name on two lines, so nothing jumps between projects */
  min-height: 74px;
  padding: 0.5rem 0.8rem;
  border-radius: 10px;
  border: 1px solid ${colors.borderHover};
  background: rgba(14, 165, 233, 0.12);
  color: ${colors.white};
  text-align: start;
  transition: background 0.2s ease;

  svg {
    flex: none;
    color: ${colors.accentLight};
  }

  &:active {
    background: rgba(14, 165, 233, 0.4);
  }
`;

const NextButton = styled(PagerButton)`
  flex: 1;
  min-width: 0;
  justify-content: space-between;
  background: linear-gradient(100deg, rgba(14, 165, 233, 0.4), rgba(14, 165, 233, 0.16));

  > span {
    display: flex;
    flex-direction: column;
    min-width: 0;
  }

  small {
    font-size: 0.76rem;
    color: ${colors.accentLight};
  }

  ${MissionName} {
    font-size: 0.92rem;
  }
`;

const Position = styled.span`
  align-self: center;
  flex: none;
  min-width: 3rem;
  text-align: center;
  font-family: ${fonts.display};
  font-weight: 700;
  color: ${colors.white};
  white-space: nowrap;
`;

const Info = styled(motion.div)`
  grid-area: info;
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  gap: 1rem 2.5rem;
  align-items: center;
  min-height: 172px;
  padding: 0.5rem 0.75rem 0.4rem;

  h3 {
    margin: 0 0 0.45rem;
    font-family: ${fonts.display};
    font-size: clamp(1.3rem, 2.6vw, 1.7rem);
    font-weight: 700;
    letter-spacing: -0.02em;
    color: ${colors.white};
  }

  p {
    margin: 0;
    max-width: 68ch;
    color: #b6cbdd;
    line-height: 1.65;
  }

  @media (max-width: 768px) {
    grid-template-columns: minmax(0, 1fr);
    justify-items: start;
  }
`;

const TechList = styled.ul`
  display: flex;
  flex-wrap: wrap;
  gap: 0.45rem;
  margin: 0.9rem 0 0;
  padding: 0;
  list-style: none;

  li {
    padding: 0.22rem 0.65rem;
    border-radius: 5px;
    border: 1px solid ${colors.border};
    background: ${colors.accentSoft};
    color: ${colors.accentLight};
    font-family: ${fonts.mono};
    font-size: 0.74rem;
  }
`;

const LaunchLink = styled.a`
  display: inline-flex;
  align-items: center;
  gap: 0.6rem;
  padding: 0.8rem 1.6rem;
  border-radius: 8px;
  background: linear-gradient(135deg, #0ea5e9, #38bdf8);
  color: #021018;
  font-weight: 700;
  text-decoration: none;
  white-space: nowrap;
  box-shadow: 0 4px 24px rgba(14, 165, 233, 0.35);
  transition: transform 0.2s ease, box-shadow 0.2s ease;

  &:hover {
    color: #021018;
    transform: translateY(-2px);
    box-shadow: 0 8px 30px rgba(56, 189, 248, 0.45);
  }
`;

const PreviousIcon = t(FaChevronLeft, FaChevronRight);
const NextIcon = t(FaChevronRight, FaChevronLeft);

const isVideo = (src) => /\.(mp4|webm|ogg)$/.test(src ?? "");
const missionCode = (index) => `${t("MISSION", "مهمة")} ${String(index + 1).padStart(2, "0")}`;

export default function Projects() {
  const [selected, setSelected] = useState(0);
  const preloaded = useRef(false);
  const reducedMotion = useReducedMotion();
  const project = projects[selected];
  // Goes round, so neither button ever runs out
  const previous = (selected + projects.length - 1) % projects.length;
  const next = (selected + 1) % projects.length;
  const isRepo = project.link.includes("github.com");

  // Fetch the other screenshots once the visitor shows interest, so switching is instant
  const preload = () => {
    if (preloaded.current) return;
    preloaded.current = true;
    projects.filter(({ image }) => !isVideo(image)).forEach(({ image }) => {
      new Image().src = image;
    });
  };

  return (
    <Console onPointerEnter={preload} onFocus={preload}>
      <Screen id="mission-screen">
        <Feed
          key={project.id}
          $fit={project.fit ?? "cover"}
          initial={{ clipPath: "inset(49% 0% 49% 0%)", filter: "brightness(2.6)" }}
          animate={{ clipPath: "inset(0% 0% 0% 0%)", filter: "brightness(1)" }}
          transition={{ duration: reducedMotion ? 0 : 0.5, ease: [0.2, 0.8, 0.2, 1] }}
        >
          {isVideo(project.image) ? (
            <video src={project.image} aria-label={project.alt} autoPlay={!reducedMotion} muted loop playsInline controls />
          ) : (
            <img src={project.image} alt={project.alt} loading="lazy" decoding="async" />
          )}
        </Feed>
      </Screen>

      <Missions role="group" aria-label={t("Choose a project", "اختر مشروعًا")}>
        {projects.map(({ id, title }, index) => (
          <MissionButton
            key={id}
            type="button"
            $active={index === selected}
            aria-pressed={index === selected}
            aria-controls="mission-screen mission-info"
            onClick={() => setSelected(index)}
          >
            <MissionCode>{missionCode(index)}</MissionCode>
            <MissionName>{title}</MissionName>
          </MissionButton>
        ))}
      </Missions>

      <Pager role="group" aria-label={t("Browse projects", "تنقّل بين المشاريع")}>
        <PagerButton
          type="button"
          aria-label={`${t("Previous project:", "المشروع السابق:")} ${projects[previous].title}`}
          aria-controls="mission-screen mission-info"
          onClick={() => setSelected(previous)}
        >
          <PreviousIcon />
        </PagerButton>
        <Position aria-live="polite">
          {selected + 1} {t("of", "من")} {projects.length}
        </Position>
        <NextButton type="button" aria-controls="mission-screen mission-info" onClick={() => setSelected(next)}>
          <span>
            <small>{t("Next project", "المشروع التالي")}</small>
            <MissionName>{projects[next].title}</MissionName>
          </span>
          <NextIcon />
        </NextButton>
      </Pager>

      <Info
        id="mission-info"
        key={project.id}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.45, delay: 0.1 }}
      >
        <div>
          <h3>{project.title}</h3>
          <p>{project.description}</p>
          <TechList aria-label={t("Built with", "التقنيات المستخدمة")}>
            {project.tech.map((name) => (
              <li key={name}>{name}</li>
            ))}
          </TechList>
        </div>
        <LaunchLink href={project.link} target="_blank" rel="noopener noreferrer">
          {isRepo ? <FaGithub /> : <FaExternalLinkAlt size={13} />}
          {isRepo ? t("View Code", "عرض الكود") : t("Live Demo", "تجربة الموقع")}
        </LaunchLink>
      </Info>
    </Console>
  );
}
