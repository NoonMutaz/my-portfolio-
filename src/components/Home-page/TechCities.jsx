import styled from "styled-components";
import { frameworks } from "../../data/Frameworks-data";
import { colors } from "../../data/Colors-data";
import GlobeMap, { Pin } from "../common/GlobeMap";
import { RegionName } from "../common/WorldMap";
import { isArabic, t } from "../../i18n";

// Every continent is a side of the globe: an ellipse with these radii, in map units.
// `region` in Frameworks-data decides which one a technology lives on.
const CONTINENTS = [
  { id: "frontend", name: t("Frontend", "الواجهات الأمامية"), radius: [160, 145] },
  { id: "backend", name: t("Backend & APIs", "الخوادم وواجهات API"), radius: [165, 155] },
  { id: "tools", name: t("Tools & Delivery", "الأدوات والتسليم"), radius: [160, 120] },
  { id: "devops", name: "DevOps", radius: [165, 155] },
  { id: "mobile", name: t("Mobile", "تطبيقات الجوال"), radius: [150, 105] },
];
const PER_ROW = 2;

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

/** Staggered rows of cities, relative to the middle of their continent. */
function placeCities(continents) {
  return continents.map((region) => {
    const cities = frameworks.filter((fw) => fw.region === region.id);
    const rows = Math.ceil(cities.length / PER_ROW);
    const [rx, ry] = region.radius;

    return {
      ...region,
      cities: cities.map((fw, i) => {
        const row = Math.floor(i / PER_ROW);
        const inRow = Math.min(PER_ROW, cities.length - row * PER_ROW);
        const column = (i % PER_ROW) - (inRow - 1) / 2;
        const wobble = ((i * 7) % 5) / 5 - 0.4;
        return {
          ...fw,
          x: (column * rx * 0.86 + (row % 2 ? 0.09 : -0.07) * rx) * (isArabic ? -1 : 1),
          y: (rows > 1 ? row / (rows - 1) - 0.5 : 0) * ry * 1.02 + wobble * ry * 0.12,
        };
      }),
    };
  });
}

const SIDES = placeCities(CONTINENTS);

const CityLink = ({ city }) => (
  <City href={city.link} target="_blank" rel="noopener noreferrer">
    <Light aria-hidden="true" />
    <CityName>
      {city.image && <img src={city.image} alt="" />}
      {city.name}
    </CityName>
  </City>
);

/** The tech stack as a planet at night: one continent per area, one city per technology. */
export default function TechCities() {
  return (
    <GlobeMap
      sides={SIDES}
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
