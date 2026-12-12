# Plan: CV site design

Spec: [spec.md](spec.md) (Approved 2026-12-11)

## Approach

- **כל התוכן בקובץ נתונים אחד, `app/lib/cv.ts`**: הכותרת, השורה מתחתיה, הקישורים, הכישורים (שם, קובץ לוגו, הסבר), הניסיון, הלימודים והפרויקטים. הקומפוננטות רק מציגות. ככה מתקנים טקסט במקום אחד, והבדיקות בודקות מול אותו מקור.
- **קומפוננטה לכל סקשן** ב-`app/components/cv/`: `Navbar`, `Hero`, `CodeCard`, `About`, `Experience`, `Skills` (עם `SkillIcon`), `Education`, `Projects`, `Contact`. `app/page.tsx` מרכיב אותן לפי הסדר.
- **Server Components כברירת מחדל.** רק `SkillIcon` (הפירוט נפתח בנגיעה ונסגר ב-Esc) צריך `"use client"`. כל השאר בלי JavaScript בדפדפן.
- **הלוגואים: קבצי SVG מקומיים מ-[Devicon](https://github.com/devicons/devicon) (רישיון MIT)** ב-`public/skills/`, עם קובץ `LICENSE` של Devicon לידם. בלי התקנה של חבילה ובלי טעינה מאתר חיצוני. כל הכלים שב-`about-me.md` קיימים שם, כולל C#, Claude ו-Vercel (נבדק). לכישורים בלי לוגו (רשתות ואבטחה, אלגוריתמים) מצייר אייקון פשוט משלנו. מציגים עם `next/image`, שמגיש SVG בלי עיבוד (`unoptimized` אוטומטי לפי `node_modules/next/dist/docs/01-app/03-api-reference/02-components/image.md`).
- **הפירוט של כישור:** כפתור עם שם נגיש, ובלון פירוט שמקושר אליו ב-`aria-describedby`. נפתח במעבר עכבר ובפוקוס דרך CSS, ובנגיעה דרך state. נסגר ב-Esc.
- **שורת הכישורים הזזה:** אנימציית CSS בלבד (`@keyframes`), שנעצרת ב-`motion-reduce:`. בלי ספריית marquee.
- **מראה:** רקע כחול-כהה, צבע הדגשה אחד, ו-Geist Mono (כבר טעון) לכרטיס הקוד ולתוויות. הצבעים מוגדרים כמשתנים ב-`globals.css` (`@theme`), ונבדקים לניגודיות 4.5:1.
- **התפריט:** קישורי `<a href="#about">` רגילים (קפיצה בתוך הדף), ו-`scroll-behavior: smooth` רק כשלא ביקשו פחות תנועה.
- **`public/resume.pdf` זמני:** PDF של עמוד אחד ("Resume coming soon"), שנוצר בסקריפט node קטן בלי ספריות. גל מחליף אותו בקובץ באותו שם.
- **הקוד נכתב מאפס.** לא פותחים את הקוד של המאגר של הדמו, רק מסתכלים על הדמו בדפדפן.

## Tasks

### Task 1: שלד הדף, צבעים ותפריט

- Acceptance (spec 1, 11, 12): הדף מציג 7 סקשנים לפי הסדר, לכל אחד `id` וכותרת; התפריט מקשר לכל אחד; כותרת הלשונית "Gal Amano · Computer Science Student" והתיאור כבר לא "Hello World"; הצבעים מוגדרים ב-`globals.css`.
- Test: `app/page.test.tsx` (7 כותרות לפי הסדר, קישורי תפריט עם `href="#..."`), `app/layout.test.tsx` או בדיקה של `metadata`.
- Files: `app/lib/cv.ts`, `app/page.tsx`, `app/layout.tsx`, `app/globals.css`, `app/components/cv/Navbar.tsx` + בדיקות.

### Task 2: Hero וכרטיס הקוד

- Acceptance (spec 2, 3, 4, 8): הכותרת והשורה "Learning fast, building faster." בדיוק כמו ב-spec; כרטיס הקוד עם כל השדות (`gpa: 90`, `quickLearner: true`); קישורי GitHub ו-LinkedIn לכתובות שב-`about-me.md`, בלשונית חדשה עם `rel="noopener noreferrer"` ושם נגיש; "Download Resume" מקשר ל-`/resume.pdf` והקובץ קיים; הכרטיס נגלל בתוך עצמו ולא מרחיב את הדף.
- Test: `app/components/cv/Hero.test.tsx`, `CodeCard.test.tsx`, ובדיקה ש-`public/resume.pdf` קיים ומתחיל ב-`%PDF`.
- Files: `Hero.tsx`, `CodeCard.tsx`, `public/resume.pdf` (+ הסקריפט שיצר אותו ב-scratchpad, לא בריפו), `app/lib/cv.ts`.

### Task 3: Skills עם לוגואים ופירוט

- Acceptance (spec 5, 9): כל כישור הוא כפתור עם שם נגיש ולוגו; הפירוט (השם ושורה שמסבירה מה הכלי) מקושר ב-`aria-describedby`, נפתח בפוקוס ובנגיעה ונסגר ב-Esc; השורה הזזה נעצרת ב-`prefers-reduced-motion`; קובץ הרישיון של Devicon נמצא ליד הלוגואים.
- Test: `Skills.test.tsx`, `SkillIcon.test.tsx` (שם נגיש, פירוט, פתיחה בלחיצה, סגירה ב-Esc, כל כישור ב-`cv.ts` עם קובץ לוגו שקיים ב-`public/skills/`).
- Files: `Skills.tsx`, `SkillIcon.tsx`, `public/skills/*.svg`, `public/skills/LICENSE`, `app/lib/cv.ts`, `app/globals.css`.

### Task 4: About, Experience, Education, Projects, Contact

- Acceptance (spec 3, 6): הטקסטים לפי `about-me.md` (בלי תחביבים ובלי פרטים אישיים); Education מציג "GPA 90", "Algorithms 2: 96", "Probability: 96"; Contact עם קישורי GitHub ו-LinkedIn; `about-me.md` אומר 90.
- Test: בדיקה לכל סקשן, ובדיקה ש-`about-me.md` מכיל "90" ולא "85".
- Files: `About.tsx`, `Experience.tsx`, `Education.tsx`, `Projects.tsx`, `Contact.tsx` + בדיקות, `app/lib/cv.ts`, `content/about-me.md`.

### Checkpoint: גל בודק את האתר

- `npm run dev`, ובדפדפן: רוחב מחשב ורוחב 375px (בלי גלילה הצידה), מקלדת בלבד (פוקוס גלוי בכל מקום), הצ'אט בפינה עדיין עובד (בלי לשלוח שאלה אמיתית, אלא אם גל מאשר).
- גל עובר על כל הטקסטים ומתקן (spec 13). התיקונים נכנסים ל-`cv.ts`.
- `npm run check` עובר (spec 10, 14).

## Risks

- **הטקסטים** הם הדבר שהכי סביר שישתנה. בגלל שהם בקובץ אחד, תיקון לא נוגע בקומפוננטות.
- **פירוט שנפתח בנגיעה** קשה לבדוק ב-jsdom. בודקים את ה-state בבדיקה, ואת התחושה בטלפון בבדיקה הידנית.
- **ניגודיות** של צבע ההדגשה על כחול-כהה: בודקים את הצבעים מול 4.5:1 לפני שמשתמשים בהם לטקסט.
- **הצ'אט** צבוע היום לרקע שחור. ייתכן שצריך להתאים אותו לכחול. רק צבעים, בלי לגעת בהתנהגות.

## SDLC command coverage

- [x] /sdlc:spec: approved 2026-12-11 after 6 questions
- [x] /sdlc:plan: 4 tasks + checkpoint
- [x] /sdlc:build
- [ ] /sdlc:test
- [ ] /sdlc:review
- [ ] /sdlc:code-simplify

## Test evidence

- 2026-12-12 · task 1 RED · `npx vitest run app/page.test.tsx` → failed: cannot resolve `./lib/cv` (expected, not written yet)
- 2026-12-12 · task 1 GREEN · `cv.ts` (site, hero headline, 7 sections), `Navbar` (`aria-label="Main"`, `#id` links), `Section` (h2 + `scroll-mt`), hero h1, colors in `@theme` (contrast noted in `globals.css`), smooth scroll only without reduced motion, metadata from `cv.ts`. `npm ci` first (this machine was missing `react-markdown` / `@anthropic-ai/sdk` from the lockfile). `npm run check` → lint clean, typecheck ok, prettier ok, 7 files / 196 tests passed (8 new in `page.test.tsx`). `npm run dev`: tab title correct, menu, navy background, chat button in the corner
