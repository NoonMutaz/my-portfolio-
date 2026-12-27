import { isArabic } from "../i18n";

// Coming from the other language, the visitor has already seen it
const switchedLanguage = (entry) =>
  entry?.type === "navigate" && document.referrer.startsWith(`${window.location.origin}/${isArabic ? "" : "ar"}`);

/** The opening shot is not for links straight to a planet, for the back button, or for people who avoid motion. */
export function shouldPlayIntro() {
  const [entry] = performance.getEntriesByType("navigation");
  return (
    !window.location.hash &&
    entry?.type !== "back_forward" &&
    !switchedLanguage(entry) &&
    !window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}
