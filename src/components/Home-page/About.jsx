import styled from "styled-components";
import { t } from "../../i18n";

const Columns = styled.div`
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 280px), 1fr));
  gap: 1.25rem 2.25rem;

  p {
    margin: 0;
    font-size: 0.95rem;
    line-height: 1.65;
    color: #eaf6ff;
  }

  ul {
    margin: 0.8rem 0 0;
    padding: 0;
    list-style: none;
  }

  li {
    position: relative;
    margin-bottom: 0.4rem;
    padding-inline-start: 1.1rem;
    font-size: 0.9rem;
    line-height: 1.5;
    color: #cfe8fb;

    &::before {
      content: "";
      position: absolute;
      inset-inline-start: 0;
      top: 0.5em;
      width: 6px;
      height: 6px;
      border-radius: 50%;
      background: #7dd3fc;
    }
  }
`;

const PARTS = t(
  [
    {
      text: "I'm a Software Engineer with a Bachelor's degree in Software Engineering from the University of Hail. I specialize in building modern, responsive web applications using React and Next.js, with a strong focus on performance, usability, and clean UI implementation.",
      points: [
        "React, Next.js, TypeScript, and component-based architecture",
        "Frontend state management, API integration, and responsive design",
        "Scalable, maintainable, and clean code",
      ],
    },
    {
      text: "Beyond frontend development, I also work with software analysis and technical documentation, including SRS review, use cases, activity diagrams, and ERD design. I have practical experience with .NET Core and Entity Framework, allowing me to collaborate effectively across full-stack development environments.",
      points: [
        "QA and bug-tracking systems with role-based access control",
        "Agile teams and collaborative development workflows",
        "Products that balance functionality with user experience",
      ],
    },
  ],
  [
    {
      text: "أحمل درجة البكالوريوس في هندسة البرمجيات من جامعة حائل. تخصصي بناء تطبيقات ويب حديثة ومتجاوبة باستخدام React وNext.js، مع اهتمام كبير بالأداء وسهولة الاستخدام ونظافة الواجهات.",
      points: [
        "React وNext.js وTypeScript والبنية المعتمدة على المكونات",
        "إدارة الحالة في الواجهات وربط واجهات API والتصميم المتجاوب",
        "كود نظيف وقابل للتوسع وسهل الصيانة",
      ],
    },
    {
      text: "إلى جانب الواجهات، أعمل على تحليل البرمجيات والتوثيق التقني: مراجعة وثائق المتطلبات SRS وحالات الاستخدام ومخططات الأنشطة وتصميم ERD. ولدي خبرة عملية في \u200E.NET Core وEntity Framework تساعدني على العمل بفاعلية في مشاريع متكاملة.",
      points: [
        "أنظمة ضمان الجودة وتتبع الأخطاء مع صلاحيات حسب الدور",
        "فرق Agile وأساليب العمل التعاوني في التطوير",
        "منتجات توازن بين الوظائف وتجربة المستخدم",
      ],
    },
  ]
);

export default function About() {
  return (
    <Columns>
      {PARTS.map(({ text, points }) => (
        <div key={text}>
          <p>{text}</p>
          <ul>
            {points.map((point) => (
              <li key={point}>{point}</li>
            ))}
          </ul>
        </div>
      ))}
    </Columns>
  );
}
