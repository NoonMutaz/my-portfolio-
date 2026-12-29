// Scrolling down flies the camera forward. Everything in the sky reads its
// distance from here, so the stars and the rocks always move together.

/** How far the visitor has flown, in screens. */
export const flightTarget = () => Math.max(0, window.scrollY) / window.innerHeight;

/** Eases towards the target at the same pace on any refresh rate, so the flight glides to a stop. */
export const glide = (from, to, seconds) => from + (to - from) * (1 - Math.exp(-7.5 * seconds));
