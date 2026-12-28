import styled from "styled-components";
import { colors } from "../../data/Colors-data";
import GlobeMap, { Pin } from "../common/GlobeMap";
import { CityLight, RegionName } from "../common/WorldMap";
import { isArabic, t } from "../../i18n";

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

// Every continent is a side of the globe, with places relative to its own middle.
// Cities are listed in the same order as the certificates above.
const SIDES = [
  { id: "accreditation", name: t("Accreditation", "الاعتماد"), radius: [150, 140], cities: [{ x: 0, y: -62 }] },
  {
    id: "courses",
    name: t("Courses", "الدورات"),
    radius: [165, 155],
    cities: [{ x: -46, y: -108 }, { x: 46, y: -24 }, { x: -34, y: 60 }],
  },
  {
    id: "competitions",
    name: t("Competitions", "المسابقات"),
    radius: [165, 150],
    cities: [{ x: -36, y: -88 }, { x: 34, y: 28 }],
  },
].map((side) => ({ ...side, cities: side.cities.map(({ x, y }) => ({ x: x * (isArabic ? -1 : 1), y })) }));

/* Font in cqw and the rest in em, so labels keep their size relative to the globe */
const GlobeCity = styled.div`
  position: absolute;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.3em;
  width: 50cqw;
  margin-left: -25cqw;
  font-size: min(3.7cqw, 1.2rem);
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

export default function Certificates() {
  return (
    <GlobeMap
      sides={SIDES}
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
