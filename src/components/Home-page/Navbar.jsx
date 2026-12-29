import { useState, useEffect } from "react";
import { Container, Navbar, Nav } from "react-bootstrap";
import styled from "styled-components";
import { colors, fonts } from "../../data/Colors-data";
import cv from "../../assets/Noon_Almutaz_cv.pdf";
import { t } from "../../i18n";

const GlassNavbar = styled(Navbar)`
  background: rgba(2, 8, 24, 0.72);
  backdrop-filter: blur(16px);

  /* Blurring a moving sky is hard work for a weaker device */
  html:not([data-quality="0"]) & {
    background: rgba(2, 8, 24, 0.93);
    backdrop-filter: none;
  }

  border-bottom: 1px solid ${colors.border};
  padding: 0.9rem 1rem;
`;

const Brand = styled(Navbar.Brand)`
  font-family: ${fonts.display};
  color: ${colors.white} !important;
  font-weight: 700;
  font-size: 1.15rem;
  letter-spacing: -0.02em;

  span {
    color: ${colors.accentLight};
  }
`;

const NeonNavLink = styled(Nav.Link)`
  font-family: ${fonts.mono};
  font-size: ${t("0.72rem", "0.88rem")};
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: ${(props) => (props.$active ? colors.accentLight : colors.muted)} !important;
  font-weight: ${(props) => (props.$active ? "600" : "500")};
  position: relative;
  transition: color 0.2s ease;
  padding-bottom: 0.2rem !important;

  &::after {
    content: "";
    position: absolute;
    bottom: 0;
    left: 0.4rem;
    right: 0.4rem;
    height: 1px;
    background: ${colors.neon};
    transform: scaleX(${(props) => (props.$active ? 1 : 0)});
    transition: transform 0.25s ease;
  }

  &:hover {
    color: ${colors.accentLight} !important;

    &::after {
      transform: scaleX(1);
    }
  }
`;

const ResumeButton = styled.a`
  display: inline-flex;
  align-items: center;
  margin-inline-start: 0.75rem;
  padding: 0.42rem 1rem;
  border-radius: 6px;
  border: 1px solid ${colors.borderHover};
  background: ${colors.accentSoft};
  color: ${colors.accentLight};
  font-family: ${fonts.mono};
  font-size: ${t("0.68rem", "0.82rem")};
  font-weight: 600;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  text-decoration: none;
  transition: background 0.2s ease, color 0.2s ease;

  &:hover {
    background: rgba(56, 189, 248, 0.2);
    color: ${colors.white};
  }
`;

const LanguageLink = styled(ResumeButton)`
  border-color: transparent;
  background: none;
  font-family: "IBM Plex Sans Arabic", sans-serif;
  font-size: 0.82rem;
  letter-spacing: 0;
  text-transform: none;

  @media (max-width: 991px) {
    margin-inline-start: 0.25rem;
  }
`;

const NAV_ITEMS = [
  { id: "home", label: t("Home", "الرئيسية") },
  { id: "experience", label: t("Experience", "الخبرات") },
  { id: "projects", label: t("Projects", "المشاريع") },
  { id: "technologies", label: t("Tech", "التقنيات") },
  { id: "about", label: t("About", "عني") },
  { id: "contact", label: t("Contact", "تواصل") },
];

function NavBar() {
  const [activeSection, setActiveSection] = useState("home");

  useEffect(() => {
    const observers = NAV_ITEMS.map(({ id }) => {
      const el = document.getElementById(id);
      if (!el) return null;

      const observer = new IntersectionObserver(
        ([entry]) => {
          if (entry.isIntersecting) setActiveSection(id);
        },
        { rootMargin: "-35% 0px -55% 0px", threshold: 0 }
      );
      observer.observe(el);
      return observer;
    }).filter(Boolean);

    return () => observers.forEach((o) => o.disconnect());
  }, []);

  return (
    <GlassNavbar expand="lg" variant="dark" fixed="top">
      <Container>
        <Brand href="#home">
          {t("Noon", "نون")}<span>.</span>
        </Brand>
        <Navbar.Toggle aria-controls="portfolio-navbar" />
        <Navbar.Collapse id="portfolio-navbar" className="justify-content-end">
          <Nav className="align-items-lg-center">
            {NAV_ITEMS.map(({ id, label }) => (
              <NeonNavLink key={id} href={`#${id}`} $active={activeSection === id}>
                {label}
              </NeonNavLink>
            ))}
            <ResumeButton href={cv} download>
              {t("Resume", "السيرة الذاتية")}
            </ResumeButton>
            <LanguageLink href={t("/ar/", "/")} hrefLang={t("ar", "en")} lang={t("ar", "en")}>
              {t("العربية", "English")}
            </LanguageLink>
          </Nav>
        </Navbar.Collapse>
      </Container>
    </GlassNavbar>
  );
}

export default NavBar;
