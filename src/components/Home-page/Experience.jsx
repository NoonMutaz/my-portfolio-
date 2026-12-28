import styled from "styled-components";
import { motion } from "framer-motion";
import { colors, fonts } from "../../data/Colors-data";
import useMediaQuery from "../../hooks/useMediaQuery";
import GlobeMap, { Pin } from "../common/GlobeMap";
import WorldMap, { CityLight } from "../common/WorldMap";
import { inReadingOrder, t } from "../../i18n";

// Newest first
const experiences = [
  {
    role: t("Software Developer", "تطوير البرمجيات"),
    type: t("Full-time", "دوام كامل"),
    company: "Jodayn",
    duration: t("Mar 2025 – Present", "مارس 2025 – حتى الآن"),
    description:
      t(
      "Building scalable web applications using Next.js, ASP.NET Core, and TypeScript. Collaborating actively within Agile/Scrum teams to architect and ship production-ready features.",
      "بناء تطبيقات ويب قابلة للتوسع باستخدام Next.js وASP.NET Core وTypeScript، والعمل ضمن فرق Agile/Scrum لتصميم مزايا جاهزة للإنتاج وإطلاقها."
    ),
  },
  {
    role: t("Frontend Developer", "تطوير الواجهات الأمامية"),
    type: t("Internship", "تدريب"),
    company: "Jodayn",
    duration: t("Oct 2024 – Mar 2025", "أكتوبر 2024 – مارس 2025"),
    description:
      t(
      "Engineered responsive, pixel-perfect web interfaces using Next.js and Tailwind CSS. Translated UI/UX designer wireframes into production code within an iterative Agile structure.",
      "بناء واجهات ويب متجاوبة ودقيقة باستخدام Next.js وTailwind CSS، وتحويل تصاميم UI/UX إلى كود جاهز للإنتاج ضمن دورات عمل Agile."
    ),
  },
  {
    role: t("IT Support", "الدعم التقني"),
    type: t("Co-op", "تدريب تعاوني"),
    company: t("King Khaled Hospital", "مستشفى الملك خالد"),
    duration: t("Jun 2024 – Dec 2024", "يونيو 2024 – ديسمبر 2024"),
    description:
      t(
      "Administered Active Directory infrastructure and efficiently troubleshooting cross-departmental hardware, software, and network bottlenecks to secure critical system uptime.",
      "إدارة بيئة Active Directory، وحل مشاكل الأجهزة والبرامج والشبكة بين الأقسام لضمان استمرار عمل الأنظمة الحساسة."
    ),
  },
];

// One continent per job. `core` is the dark, guaranteed-land area the text is printed on.
const continent = (x, y) => ({
  at: [x, y],
  radius: [190, 190],
  core: [120, 118],
  cities: [{ x, y: y - 128 }],
});
// Green land under daylight-blue skies, to tell it apart from the Technologies world
const tones = { low: [12, 52, 60], rise: [20, 36, 30] };

const WIDE = {
  width: 1180,
  height: 560,
  ground: 64,
  routes: true,
  tones,
  regions: [continent(208, 240), continent(590, 315), continent(972, 240)],
};
const WIDE_MAP = inReadingOrder(WIDE);
const NARROW_QUERY = "(max-width: 991px)";

// On a phone each job is a side of a globe
const GLOBE_SIDES = experiences.map((job) => ({
  id: job.role,
  name: job.role,
  job,
  radius: [165, 160],
  core: [118, 118],
  cities: [{ x: 0, y: -128 }],
}));

const JobList = styled.ol`
  margin: 0;
  padding: 0;
  list-style: none;
`;

/* Sizes are in em and the font in cqw, so the text keeps fitting its continent */
const Job = styled(motion.li)`
  position: absolute;
  width: ${({ $width }) => $width}%;
  margin-left: ${({ $width }) => $width / -2}%;
  font-size: 1.3cqw;
  text-align: center;
  text-shadow: 0 1px 6px rgba(1, 12, 20, 0.9);
`;

const GlobeJob = styled.div`
  position: absolute;
  width: 70cqw;
  margin-left: -35cqw;
  font-size: 4.05cqw;
  text-align: center;
  text-shadow: 0 1px 6px rgba(1, 12, 20, 0.9);
`;

const Capital = styled(CityLight)`
  margin: -0.7em auto 0.5em;
`;

const Company = styled.p`
  display: inline-block;
  margin: 0 0 0.6em;
  padding: 0.25em 0.8em;
  border-radius: 6px;
  background: rgba(1, 5, 16, 0.72);
  color: ${colors.white};
  font-size: 0.95em;
  font-weight: 600;
`;

const Role = styled.h3`
  margin: 0;
  font-family: ${fonts.display};
  font-size: 1.4em;
  font-weight: 700;
  line-height: 1.2;
  letter-spacing: -0.02em;
  color: ${colors.white};
`;

const When = styled.p`
  margin: 0.4em 0 0.7em;
  font-family: ${fonts.mono};
  font-size: 0.78em;
  color: #a5e3ff;
`;

const Description = styled.p`
  margin: 0;
  font-size: 0.93em;
  line-height: 1.5;
  color: #d9ecf2;
`;

const JobText = ({ job }) => (
  <>
    <Capital aria-hidden="true" />
    <Company>{job.company}</Company>
    <Role>{job.role}</Role>
    <When>
      {job.type} · {job.duration}
    </When>
    <Description>{job.description}</Description>
  </>
);

function JobGlobe() {
  return (
    <GlobeMap
      sides={GLOBE_SIDES}
      palette="sky"
      ground={62}
      tones={tones}
      routes
      labels={{
        label: t("Turn the planet", "لفّ الكوكب"),
        previousLabel: t("Previous job", "الخبرة السابقة"),
        nextLabel: t("Next job", "الخبرة التالية"),
      }}
    >
      {({ job, cities }) => (
        <Pin x={cities[0].x} y={cities[0].y} flat>
          <GlobeJob>
            <JobText job={job} />
          </GlobeJob>
        </Pin>
      )}
    </GlobeMap>
  );
}

function JobMap() {
  return (
    <WorldMap map={WIDE_MAP} regions={WIDE_MAP.regions}>
      <JobList>
        {experiences.map((job, i) => {
          const { cities, core } = WIDE_MAP.regions[i];
          return (
            <Job
              key={`${job.company}-${job.role}`}
              $width={((core[0] * 2 + 14) / WIDE_MAP.width) * 100}
              style={{
                left: `${(cities[0].x / WIDE_MAP.width) * 100}%`,
                top: `${(cities[0].y / WIDE_MAP.height) * 100}%`,
              }}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.6, delay: 1.1 + i * 0.25 }}
            >
              <JobText job={job} />
            </Job>
          );
        })}
      </JobList>
    </WorldMap>
  );
}

export default function Experience() {
  return useMediaQuery(NARROW_QUERY) ? <JobGlobe /> : <JobMap />;
}
