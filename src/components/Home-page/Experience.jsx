import styled from "styled-components";
import { colors, fonts } from "../../data/Colors-data";
import GlobeMap, { Pin } from "../common/GlobeMap";
import { CityLight } from "../common/WorldMap";
import { t } from "../../i18n";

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

// Green land under daylight-blue skies, to tell it apart from the Technologies world
const tones = { low: [12, 52, 60], rise: [20, 36, 30] };

// Every job is a side of the globe. `core` is the dark, guaranteed-land area the text is printed on.
const SIDES = experiences.map((job) => ({
  id: job.role,
  name: job.role,
  job,
  radius: [165, 160],
  core: [118, 118],
  cities: [{ x: 0, y: -128 }],
}));

/* Sizes are in em and the font in cqw, so the text keeps fitting its continent */
const GlobeJob = styled.div`
  position: absolute;
  width: 70cqw;
  margin-left: -35cqw;
  font-size: min(4.05cqw, 1.3rem);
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

export default function Experience() {
  return (
    <GlobeMap
      sides={SIDES}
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
