//import DustyBazaar from '../assets/DustyBazaar.png';
// import happyResturant from '../assets/happyResturant.png';
import VillaVista from '../assets/VillaVista.webp';
import qaFlow from '../assets/qaFlow.webp';
import flutter from '../assets/flutter.mp4';
import devopsPipeline from '../assets/devopsPipeline.svg';
import { t } from '../i18n';
//import Portfolio from '../assets/portfolio.png'
export const projects = [
  // { id: 1,
  //   title: "Second-Hand Marketplace",
  //   description:
  //     "A full-stack e-commerce platform for buying and selling used items. Features include listing management, search & filter, and user authentication. Built with React, .NET Core APIs, and SQL Server.",
  //   image: DustyBazaar,
  //   alt: "Second-Hand Marketplace",
  //   link: "https://e-commerce-dusty-bazaar-web.vercel.app/"
  // },
//   { id: 2,
//     title: "Frontend Arabic Restaurant Website",
// description:
//     "React and bootstrap restaurant with a clean, responsive design. Add or remove single or multiple items from the cart. View selected items and total cost on the cart page using context to avoid prps drilling. Simulate orders and track them on their personal profile page.This project demonstrates dynamic state management with React Context, component-based styling using Styled Components, and interface optimized for both desktop and mobile devices.",
//     image: happyResturant,
//     alt: "Arabic Restaurant Website",
//     link: "https://happiness-restaurant-pc32.vercel.app",
//   },
  {
    id: 3,
    title: t("Imtithal Site Inspection", "امتثال لفحص المواقع"),
    description:
      t(
      "AI site inspection for the Saudi Building Code. Turns a site photo into a finding with the matching SBC 2024 clause, then tracks the fix with deadlines, photo proof and owner approval. Available in Arabic and English.",
      "فحص مواقع البناء بالذكاء الاصطناعي وفق كود البناء السعودي. يحوّل صورة الموقع إلى ملاحظة مع البند المطابق من كود 2024، ثم يتابع إصلاحها بمواعيد نهائية وإثبات بالصور وموافقة المالك. متوفر بالعربية والإنجليزية."
    ),
    tech: ["Next.js", "TypeScript", "ASP.NET Core", "SQL Server", "Azure", "Gemini API"],
    image: qaFlow,
    alt: t(
      "Imtithal home page showing an AI finding with its suggested building code clause",
      "الصفحة الرئيسية لامتثال وفيها ملاحظة من الذكاء الاصطناعي مع بند كود البناء المقترح"
    ),
    link: "https://qa-flow-eight.vercel.app/",
  },
  {
    id: 4,
    title: t("Villa Vista Booking", "حجز الفلل Villa Vista"),
    description:
      t(
      "Booking system where guests browse available villas and reserve them, with built-in protection against double-booking. An admin dashboard manages the villas and bookings.",
      "نظام حجز يتصفح فيه الضيوف الفلل المتاحة ويحجزونها، مع حماية من الحجز المزدوج. وتُدار الفلل والحجوزات من لوحة تحكم."
    ),
    tech: ["ASP.NET Core MVC", "Clean Architecture", "EF Core", "SQL", "Bootstrap"],
    image: VillaVista,
    alt: t(
      "Villa Vista home page with a photo of a villa at dusk",
      "الصفحة الرئيسية لموقع Villa Vista وفيها صورة فيلا وقت الغروب"
    ),
    link: "https://github.com/NoonMutaz/VillaVista-Villa-Booking-CleanArchitectureProject",
  },
  {
    id: 5,
    title: t("Flutter Letters Game", "لعبة الحروف بـ Flutter"),
    description:
      t(
      "A card game that teaches kids their letters. They pick the pictures that match the letter on the card, get instant feedback on each choice, and see their final score.",
      "لعبة بطاقات تعلّم الأطفال الحروف. يختار الطفل الصور المطابقة للحرف على البطاقة، ويعرف نتيجة كل اختيار فورًا، ثم يرى مجموع نقاطه."
    ),
    tech: ["Flutter", "Dart"],
    image: flutter,
    fit: "contain",
    alt: t(
      "Recording of the letters card game being played",
      "تسجيل للعبة الحروف أثناء اللعب"
    ),
    link: "https://github.com/NoonMutaz/LettersGame",
  },
  {
    id: 6,
    title: t("GitOps CI/CD Pipeline", "خط نشر آلي بـ GitOps"),
    description:
      t(
      "Takes a Flask app from git push to Kubernetes. GitHub Actions builds and pushes a multi-platform Docker image, then Argo CD syncs the new version to a cluster provisioned with Terraform.",
      "ينقل تطبيق Flask من git push إلى Kubernetes. يبني GitHub Actions صورة Docker متعددة المنصات ويرفعها، ثم ينشر Argo CD الإصدار الجديد على بيئة مجهّزة بـ Terraform."
    ),
    tech: ["Docker", "GitHub Actions", "Kubernetes", "Helm", "Argo CD", "Terraform"],
    image: devopsPipeline,
    fit: "contain",
    alt: t(
      "GitOps pipeline diagram: Flask app, GitHub Actions, Docker Hub, Helm, Argo CD, and Kubernetes, provisioned with Terraform",
      "مخطط خط النشر: تطبيق Flask ثم GitHub Actions ثم Docker Hub ثم Helm ثم Argo CD ثم Kubernetes، والبيئة مجهّزة بـ Terraform"
    ),
    link: "https://github.com/NoonMutaz/devopsproject1",
  },
];
