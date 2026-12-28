// The site has two addresses: / in English and /ar/ in Arabic. Switching loads the other page,
// so the language never changes while a page is open.
export const isArabic = /^\/ar(\/|$)/.test(window.location.pathname);

/** Picks the text for the current language. */
export const t = (english, arabic) => (isArabic ? arabic : english);
