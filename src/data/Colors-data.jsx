import { t } from "../i18n";

export const colors = {
  space: "#020818",
  spaceDeep: "#010510",
  spaceMid: "#061228",
  black: "#020818",
  darkGray: "#0a1628",
  surface: "rgba(6, 18, 48, 0.72)",
  surfaceLight: "rgba(12, 32, 72, 0.5)",
  neon: "#38bdf8",
  accent: "#60a5fa",
  accentLight: "#7dd3fc",
  glow: "#0ea5e9",
  white: "#e8f4ff",
  muted: "#7c9cb8",
  border: "rgba(125, 211, 252, 0.14)",
  borderHover: "rgba(56, 189, 248, 0.4)",
  accentSoft: "rgba(56, 189, 248, 0.1)",
};

export const fonts = {
  display: t('"Exo 2", sans-serif', '"Alexandria", sans-serif'),
  body: t('"DM Sans", sans-serif', '"IBM Plex Sans Arabic", sans-serif'),
  mono: t('"JetBrains Mono", monospace', '"IBM Plex Sans Arabic", sans-serif'),
};

export const ease = [0.25, 0.1, 0.25, 1];

export const gradients = {
  text: "linear-gradient(135deg, #7dd3fc 0%, #38bdf8 45%, #60a5fa 100%)",
  surface: "linear-gradient(160deg, rgba(14, 40, 90, 0.55) 0%, rgba(4, 12, 32, 0.85) 100%)",
  border: "linear-gradient(135deg, rgba(56,189,248,0.5), rgba(125,211,252,0.08), rgba(96,165,250,0.35))",
  heroGlow: "radial-gradient(ellipse 80% 60% at 70% 40%, rgba(14, 116, 200, 0.18), transparent 70%)",
};
