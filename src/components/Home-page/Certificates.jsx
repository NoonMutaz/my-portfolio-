import styled from "styled-components";
import { motion } from "framer-motion";
import { colors } from "../../data/Colors-data";
import useMediaQuery from "../../hooks/useMediaQuery";
import WorldMap, { CityLight, RegionName } from "../common/WorldMap";
import { inReadingOrder, t } from "../../i18n";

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
const NARROW = {
  width: 360,
  height: 1330,
  maxWidth: 440,
  ground: 58,
  tones,
  labelWidth: 200,
  regions: [
    { id: "accreditation", name: t("Accreditation", "الاعتماد"), at: [180, 195], radius: [165, 155], cities: [{ x: 180, y: 120 }] },
    {
      id: "courses",
      name: t("Courses", "الدورات"),
      at: [180, 630],
      radius: [168, 235],
      cities: [{ x: 125, y: 490 }, { x: 232, y: 620 }, { x: 128, y: 750 }],
    },
    {
      id: "competitions",
      name: t("Competitions", "المسابقات"),
      at: [180, 1110],
      radius: [168, 185],
      cities: [{ x: 128, y: 1010 }, { x: 230, y: 1150 }],
    },
  ],
};
const WIDE_MAP = inReadingOrder(WIDE);
const NARROW_MAP = inReadingOrder(NARROW);
const NARROW_QUERY = "(max-width: 991px)";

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
  font-size: ${({ $narrow }) => ($narrow ? "3.95cqw" : "1.24cqw")};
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

export default function Certificates() {
  const isNarrow = useMediaQuery(NARROW_QUERY);
  const map = isNarrow ? NARROW_MAP : WIDE_MAP;
  const place = (x, y) => ({ left: `${(x / map.width) * 100}%`, top: `${(y / map.height) * 100}%` });

  return (
    <WorldMap map={map} regions={map.regions}>
      {map.regions.map(({ id, name, at, radius, cities }, regionIndex) => (
        <section key={id} aria-label={name}>
          <RegionName style={place(at[0], at[1] - radius[1] * 0.8)}>{name}</RegionName>
          <CityList>
            {certificates[id].map((cert, i) => (
              <City
                key={cert.title}
                $narrow={isNarrow}
                $width={((map.labelWidth + (cert.text ? 40 : 0)) / map.width) * 100}
                style={place(cities[i].x, cities[i].y)}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ duration: 0.5, delay: 1.1 + regionIndex * 0.2 + i * 0.14 }}
              >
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
              </City>
            ))}
          </CityList>
        </section>
      ))}
    </WorldMap>
  );
}
