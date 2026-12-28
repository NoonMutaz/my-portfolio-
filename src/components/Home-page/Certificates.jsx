import styled from "styled-components";
import { motion } from "framer-motion";
import { colors } from "../../data/Colors-data";
import useMediaQuery from "../../hooks/useMediaQuery";
import GlobeMap, { Pin } from "../common/GlobeMap";
import WorldMap, { CityLight, RegionName } from "../common/WorldMap";
import { inReadingOrder, isArabic, t } from "../../i18n";

// One continent per kind of achievement, one city per certificate
const certificates = {
  accreditation: [
    {
      title: t("Professional Accreditation", "الاعتماد المهني للمهندسين"),
      provider: t("Software Engineer · Saudi Council of Engineers", "الهيئة السعودية للمهندسين"),
      text: t("Official professional engineering accreditation as a Software Engineer", "مهندس برمجيات"),
      arabic: t("الاعتماد المهني للمهندسين — مهندس برمجيات", null),
    },
  ],
  courses: [
    { title: t("Meta React Specialization", "تخصص React من Meta"), provider: "Meta" },
    { title: t("ASP.NET Core Clean Architecture", "البنية النظيفة في ASP.NET Core"), provider: "Udemy" },
    { title: t("Foundations of Software Testing and Validation", "أساسيات اختبار البرمجيات والتحقق منها"), provider: t("University of Leeds", "جامعة ليدز") },
  ],
  competitions: [
    { title: t("SDAIA Hackathon - Reaching the Final Stage", "هاكاثون سدايا – الوصول للمرحلة النهائية"), provider: t("SDAIA", "سدايا") },
    { title: t("NASA Space Apps Challenge - Galactic Problem Solver", "تحدي ناسا لتطبيقات الفضاء – Galactic Problem Solver"), provider: t("NASA", "ناسا") },
  ],
};

// Plum-coloured land stands out from the teal seas
const tones = { low: [40, 28, 60], rise: [34, 22, 34] };

// Cities are listed in the same order as the certificates above
const WIDE = {
  width: 1180,
  height: 620,
  ground: 70,
  tones,
  labelWidth: 200,
  regions: [
    { id: "accreditation", name: t("Accreditation", "الاعتماد"), at: [195, 300], radius: [170, 180], cities: [{ x: 195, y: 215 }] },
    {
      id: "courses",
      name: t("Courses", "الدورات"),
      at: [580, 320],
      radius: [205, 240],
      cities: [{ x: 505, y: 180 }, { x: 660, y: 310 }, { x: 510, y: 440 }],
    },
    {
      id: "competitions",
      name: t("Competitions", "المسابقات"),
      at: [972, 310],
      radius: [178, 215],
      cities: [{ x: 910, y: 195 }, { x: 1030, y: 360 }],
    },
  ],
};
const WIDE_MAP = inReadingOrder(WIDE);
const NARROW_QUERY = "(max-width: 991px)";

// On a phone each continent is a side of a globe, so places are relative to its own middle
const GLOBE_PLACES = {
  accreditation: { radius: [150, 140], cities: [{ x: 0, y: -62 }] },
  courses: { radius: [165, 155], cities: [{ x: -46, y: -108 }, { x: 46, y: -24 }, { x: -34, y: 60 }] },
  competitions: { radius: [165, 150], cities: [{ x: -36, y: -88 }, { x: 34, y: 28 }] },
};
const GLOBE_SIDES = WIDE.regions.map(({ id, name }) => ({
  id,
  name,
  radius: GLOBE_PLACES[id].radius,
  cities: GLOBE_PLACES[id].cities.map(({ x, y }) => ({ x: x * (isArabic ? -1 : 1), y })),
}));

const CityList = styled.ul`
  margin: 0;
  padding: 0;
  list-style: none;
`;

/* Font in cqw and the rest in em, so labels keep their size relative to the map */
const City = styled(motion.li)`
  position: absolute;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.4em;
  width: ${({ $width }) => $width}%;
  margin-left: ${({ $width }) => $width / -2}%;
  font-size: 1.24cqw;
  text-align: center;
`;

const GlobeCity = styled.div`
  position: absolute;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.3em;
  width: 50cqw;
  margin-left: -25cqw;
  font-size: 3.7cqw;
  text-align: center;
`;

const Light = styled(CityLight)`
  margin-top: -0.6em;
`;

const Label = styled.div`
  padding: 0.5em 0.8em 0.6em;
  border-radius: 8px;
  background: rgba(1, 5, 16, 0.74);

  h4 {
    margin: 0;
    font-size: 1em;
    font-weight: 600;
    line-height: 1.3;
    color: ${colors.white};
    text-wrap: balance;
  }

  p {
    margin: 0.35em 0 0;
    font-size: 0.86em;
    line-height: 1.45;
    color: #c6d8e6;
  }

  .provider {
    font-weight: 600;
    color: #8ff0e0;
  }
`;

const Certificate = ({ cert }) => (
  <>
    <Light aria-hidden="true" />
    <Label>
      <h4>{cert.title}</h4>
      <p className="provider">{cert.provider}</p>
      {cert.text && <p>{cert.text}</p>}
      {cert.arabic && (
        <p lang="ar" dir="rtl">
          {cert.arabic}
        </p>
      )}
    </Label>
  </>
);

function CertificateGlobe() {
  return (
    <GlobeMap
      sides={GLOBE_SIDES}
      palette="teal"
      ground={58}
      tones={tones}
      labels={{
        label: t("Turn the planet", "لفّ الكوكب"),
        previousLabel: t("Previous continent", "القارة السابقة"),
        nextLabel: t("Next continent", "القارة التالية"),
      }}
    >
      {({ id, name, radius, cities }) => (
        <>
          <Pin x={0} y={-radius[1] * 0.92}>
            <RegionName>{name}</RegionName>
          </Pin>
          <ul>
            {certificates[id].map((cert, i) => (
              <Pin as="li" key={cert.title} x={cities[i].x} y={cities[i].y}>
                <GlobeCity>
                  <Certificate cert={cert} />
                </GlobeCity>
              </Pin>
            ))}
          </ul>
        </>
      )}
    </GlobeMap>
  );
}

function CertificateMap() {
  const place = (x, y) => ({ left: `${(x / WIDE_MAP.width) * 100}%`, top: `${(y / WIDE_MAP.height) * 100}%` });

  return (
    <WorldMap map={WIDE_MAP} regions={WIDE_MAP.regions}>
      {WIDE_MAP.regions.map(({ id, name, at, radius, cities }, regionIndex) => (
        <section key={id} aria-label={name}>
          <RegionName style={place(at[0], at[1] - radius[1] * 0.8)}>{name}</RegionName>
          <CityList>
            {certificates[id].map((cert, i) => (
              <City
                key={cert.title}
                $width={((WIDE_MAP.labelWidth + (cert.text ? 40 : 0)) / WIDE_MAP.width) * 100}
                style={place(cities[i].x, cities[i].y)}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ duration: 0.5, delay: 1.1 + regionIndex * 0.2 + i * 0.14 }}
              >
                <Certificate cert={cert} />
              </City>
            ))}
          </CityList>
        </section>
      ))}
    </WorldMap>
  );
}

export default function Certificates() {
  return useMediaQuery(NARROW_QUERY) ? <CertificateGlobe /> : <CertificateMap />;
}
