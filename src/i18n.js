// The site has two addresses: / in English and /ar/ in Arabic. Switching loads the other page,
// so the language never changes while a page is open.
export const isArabic = /^\/ar(\/|$)/.test(window.location.pathname);

/** Picks the text for the current language. */
export const t = (english, arabic) => (isArabic ? arabic : english);

/** Arabic starts on the right, so maps that are read in order run the other way. */
export const inReadingOrder = (map) =>
  !isArabic
    ? map
    : {
        ...map,
        regions: map.regions.map((region) => ({
          ...region,
          at: [map.width - region.at[0], region.at[1]],
          ...(region.cities && { cities: region.cities.map(({ x, y }) => ({ x: map.width - x, y })) }),
        })),
      };
