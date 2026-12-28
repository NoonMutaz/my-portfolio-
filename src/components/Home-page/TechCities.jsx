import styled from "styled-components";
import { motion } from "framer-motion";
import { frameworks } from "../../data/Frameworks-data";
import { colors } from "../../data/Colors-data";
import useMediaQuery from "../../hooks/useMediaQuery";
import GlobeMap, { Pin } from "../common/GlobeMap";
import WorldMap, { RegionName } from "../common/WorldMap";
import { inReadingOrder, isArabic, t } from "../../i18n";

// Continents as ellipses in map units: centre, radii and how many cities fit in a row.
// `region` in Frameworks-data decides which continent a technology lives on.
const WIDE = {
  width: 1120,
  height: 790,
  ground: 75,
  regions: [
    { id: "frontend", name: t("Frontend", "الواجهات الأمامية"), at: [266, 185], radius: [254, 170], perRow: 2 },
    { id: "backend", name: t("Backend & APIs", "الخوادم وواجهات API"), at: [820, 205], radius: [285, 185], perRow: 2 },
    { id: "tools", name: t("Tools & Delivery", "الأدوات والتسليم"), at: [212, 575], radius: [195, 140], perRow: 2 },
    { id: "devops", name: "DevOps", at: [617, 592], radius: [195, 170], perRow: 2 },
    { id: "mobile", name: t("Mobile", "تطبيقات الجوال"), at: [968, 585], radius: [140, 105], perRow: 2 },
  ],
};
const WIDE_MAP = inReadingOrder(WIDE);
const NARROW_QUERY = "(max-width: 768px)";

// On a phone each continent is a side of a globe, so places are relative to its own middle
const GLOBE_RADIUS = { frontend: [160, 145], backend: [165, 155], tools: [160, 120], devops: [165, 155], mobile: [150, 105] };

const CityList = styled.ul`
  margin: 0;
  padding: 0;
  list-style: none;
`;

const CitySpot = styled(motion.li)`
  position: absolute;
`;

const City = styled.a`
  position: absolute;
  left: 0;
  transform: translate(-50%, -9px);
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.4rem;
  min-width: 84px;
  color: ${colors.white};
  text-decoration: none;

  &:hover,
  &:focus-visible {
    color: #fff;
  }
`;

const Light = styled.span`
  width: 18px;
  height: 18px;
  border-radius: 50%;
  background: radial-gradient(circle, #fffbeb 0 22%, #fcd34d 40%, rgba(251, 191, 36, 0) 72%);
  box-shadow: 0 0 22px 5px rgba(251, 191, 36, 0.35);
  transition: transform 0.3s ease, box-shadow 0.3s ease;

  ${City}:hover &,
  ${City}:focus-visible & {
    transform: scale(1.5);
    box-shadow: 0 0 34px 12px rgba(251, 191, 36, 0.45);
  }
`;

const CityName = styled.span`
  display: inline-flex;
  align-items: center;
  gap: 0.4rem;
  padding: 0.22rem 0.6rem;
  border-radius: 6px;
  background: rgba(1, 5, 16, 0.72);
  font-size: clamp(0.78rem, 1.3vw, 0.92rem);
  font-weight: 600;
  white-space: nowrap;

  img {
    width: auto;
    height: 15px;
    max-width: 24px;
    object-fit: contain;
  }
`;

/** Staggered rows of cities on every continent. */
function placeCities({ regions }) {
  return regions.map((region) => {
    const cities = frameworks.filter((fw) => fw.region === region.id);
    const rows = Math.ceil(cities.length / region.perRow);
    const [cx, cy] = region.at;
    const [rx, ry] = region.radius;

    return {
      ...region,
      cities: cities.map((fw, i) => {
        const row = Math.floor(i / region.perRow);
        const inRow = Math.min(region.perRow, cities.length - row * region.perRow);
        const column = (i % region.perRow) - (inRow - 1) / 2;
        const wobble = ((i * 7) % 5) / 5 - 0.4;
        return {
          ...fw,
          x: cx + column * rx * 0.86 + (row % 2 ? 0.09 : -0.07) * rx,
          y: cy + (rows > 1 ? row / (rows - 1) - 0.5 : 0) * ry * 1.02 + wobble * ry * 0.12,
        };
      }),
    };
  });
}

const WIDE_REGIONS = placeCities(WIDE_MAP);
const GLOBE_SIDES = placeCities({
  regions: WIDE.regions.map((region) => ({ ...region, at: [0, 0], radius: GLOBE_RADIUS[region.id] })),
}).map((side) => ({ ...side, cities: side.cities.map((city) => ({ ...city, x: city.x * (isArabic ? -1 : 1) })) }));

const CityLink = ({ city }) => (
  <City href={city.link} target="_blank" rel="noopener noreferrer">
    <Light aria-hidden="true" />
    <CityName>
      {city.image && <img src={city.image} alt="" />}
      {city.name}
    </CityName>
  </City>
);

function TechGlobe() {
  return (
    <GlobeMap
      sides={GLOBE_SIDES}
      palette="indigo"
      ground={62}
      labels={{
        label: t("Turn the planet", "لفّ الكوكب"),
        previousLabel: t("Previous continent", "القارة السابقة"),
        nextLabel: t("Next continent", "القارة التالية"),
      }}
    >
      {({ name, radius, cities }) => (
        <>
          <Pin x={0} y={-radius[1] * 0.88}>
            <RegionName>{name}</RegionName>
          </Pin>
          <ul>
            {cities.map((city) => (
              <Pin as="li" key={city.name} x={city.x} y={city.y}>
                <CityLink city={city} />
              </Pin>
            ))}
          </ul>
        </>
      )}
    </GlobeMap>
  );
}

function TechMap() {
  const place = (x, y) => ({
    left: `${(x / WIDE_MAP.width) * 100}%`,
    top: `${(y / WIDE_MAP.height) * 100}%`,
  });

  return (
    <WorldMap map={WIDE_MAP} regions={WIDE_REGIONS}>
      {WIDE_REGIONS.map(({ id, name, at, radius, cities }, regionIndex) => (
        <section key={id} aria-label={name}>
          <RegionName style={place(at[0], at[1] - radius[1] * 0.79)}>{name}</RegionName>
          <CityList>
            {cities.map((city, i) => (
              <CitySpot
                key={city.name}
                style={place(city.x, city.y)}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ duration: 0.5, delay: 1.1 + regionIndex * 0.18 + i * 0.09 }}
              >
                <CityLink city={city} />
              </CitySpot>
            ))}
          </CityList>
        </section>
      ))}
    </WorldMap>
  );
}

/** The tech stack as a night map: one continent per area, one city per technology. */
export default function TechCities() {
  return useMediaQuery(NARROW_QUERY) ? <TechGlobe /> : <TechMap />;
}
