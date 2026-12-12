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
- 2026-12-12 · task 2 RED · `npx vitest run app/components/cv` → 2 files failed: cannot resolve `./Hero` / `./CodeCard` (expected, not written yet)
- 2026-12-12 · task 2 GREEN · `Hero` (headline with the name and title in `<strong>`, tagline, GitHub / LinkedIn icon links with `aria-label`, `target="_blank"`, `rel="noopener noreferrer"`, Download Resume → `/resume.pdf`), `CodeCard` (`<figure aria-label>`, each line built from explicit strings, token colors, `overflow-x-auto` on the `<pre>`), `coder` / `links` in `cv.ts`, icons drawn from Tabler paths (MIT, credited in a comment), `public/resume.pdf` (700 bytes, written by a Node script in the scratchpad). `npm run check` → lint clean, typecheck ok, prettier ok, 9 files / 218 tests passed (22 new)
- Task 2 decision: in the browser the one-line `skills` array scrolled sideways even at desktop width, so the card splits `skills` (4 per line) and `background` (1 per line) like a formatter would; the tests compare the lists without whitespace. Manual: desktop width shows the whole card; at 375px `scrollWidth` = viewport (no sideways page scroll), the card scrolls inside itself; `GET /resume.pdf` → 200 `application/pdf`
- Task 2 change (Gal's review): no sideways scroll in the card at all. RED: 3 new tests ("the return is split one condition per line", "no line longer than 44 characters", "the card never scrolls sideways") → failed (expected). GREEN: `return (` with one condition per line, `skills` 3 per line, `<pre>` uses `whitespace-pre-wrap break-words` instead of `overflow-x-auto`, 12px text on phones. `npm run check` → lint clean, typecheck ok, prettier ok, 9 files / 219 tests passed. Manual: `pre.scrollWidth > clientWidth` is false at 1024px and at 375px, and the page does not scroll sideways at 375px
- Task 2 change (Gal's review): the card starts on the same line as the intro, and both are about the same width. Hero uses `items-start` and two equal columns (`lg:grid-cols-2`); the page width grows from `max-w-5xl` to `max-w-6xl` in the hero, the menu and every section so they stay aligned. Manual at 1280px: intro and card both start at y=169 and are both 536px wide. At 375px no sideways scroll in the card or the page. `npm run check` → 9 files / 219 tests passed
- Task 2 change (Gal's review, spec updated): look closer to the demo, rebuilt from scratch by eye. Navy `#0d1224` with a purple radial glow on `body` and a faded grid (`.bg-grid::before`) behind the hero; name pink (`#f472b6`), title green (`#16f2b3`, new accent), "Hello," on its own line; pink icons without frames; pill buttons (Contact me → `#contact`, Download Resume with a pink→violet gradient, white text on pink-600/violet-600); card with a violet divider and demo-like token colors; menu with "GAL AMANO" on the left (links to `#hero`) and uppercase links. Contrast values noted in `globals.css`. The dev server kept the old CSS after a transient parse error between edits; a restart fixed it. Manual at 1280px: intro and card share the same vertical center
- Task 2 change (Gal's review, spec updated): the card uses the demo's field layout with Gal's data: `name`, `skills`, `hardWorker`, `quickLearner`, `problemSolver`, `hireable: function()` returning `this.hardWorker && this.problemSolver && this.skills.length >= 5`. RED: 4 new / changed tests → failed (expected). GREEN: `npx vitest run app` → 9 files / 216 tests passed (the `studying` / `gpa` / `background` / `curious` / `availableFrom` checks were removed with the fields; those facts move to Education / Experience in task 4)
- Task 2 change (Gal's review): sizes measured on the demo in the browser and matched. `.page-width` = `min(1376px, 100% - 144px)` from 1024px up (`100% - 2rem` below), used by the menu, the hero and every section; headline 2.6rem / 56px line height from `lg`; code 16px / 24px from `lg` (14px from `sm`, 12px on phones); `skills` starts on its own key line, 4 per line, no trailing comma. New test "the skills list starts on the same line as skills:"; the "12 main skills" test now expects no comma before `]`. `npm run check` → 9 files / 217 tests passed. Manual at 1280px: demo text column x=72 w=536, card x=657 w=534; ours text x=72 w=536, card x=656 w=536; both pairs centered on each other. At 375px no sideways scroll. The dev server again served the old `globals.css` (the new `.page-width` rule was missing from the page's style sheets) until a restart
- Task 2 change (Gal's review): Instagram icon (`https://www.instagram.com/gal_amano/`, checked in the browser: the profile page is titled "Gal Amano (@gal_amano)"), also added to `about-me.md`. WhatsApp dropped (it would publish a phone number). Facebook waits for the profile address from Gal (the display name is not a username). RED: "the Instagram link goes to the address in about-me.md, in a new tab" → failed (expected). GREEN: `npm run check` → 9 files / 218 tests passed. Manual: the hero shows GitHub, LinkedIn and Instagram, each with its address
- Task 2 change: Facebook icon (`https://www.facebook.com/gal.amano.7`, from Gal; checked in the browser: the page is titled "Gal Amano (@gal.amano.7)"), also in `about-me.md`. RED: "the Facebook link goes to the address in about-me.md, in a new tab" → failed (expected). GREEN: `npm run check` → 9 files / 219 tests passed. Manual: the hero shows GitHub, LinkedIn, Facebook, Instagram in that order
- Task 2 fix: at 1024px the card is 408px wide and 16px code wrapped the skills rows. Code is now 13px from `lg` and 16px from `xl` (like the demo at 1280). Manual: the card shows exactly 16 lines (no wrapping) at 375 (12px), 768 (14px), 1024 (13px) and 1280 (16px); no sideways page scroll at 375 / 768. `npm run check` → 9 files / 219 tests passed
- Task 4, About (content agreed with Gal section by section, spec updated): photo `me-original.jpeg` (1792×2222, not in git: `/me-original.*` in `.gitignore`) cropped to a 1500px square around the face and resized to 600×600 with `sharp` (already installed with Next.js; script in the scratchpad) → `public/me.jpg`, 21 KB. RED: `About.test.tsx` (6 tests) → cannot resolve `./About`; `page.test.tsx` "h2 headings in order" → failed, still "About" (expected). GREEN: `About` (h2 "About me", vertical on `lg` via `writing-mode`; h3 "Who I am?"; the approved paragraph from `cv.ts`; `next/image` with `grayscale` only under `@media (hover: hover)`). `npm run check` → 10 files / 225 tests passed. Manual at 1280px: demo text x≈74 / photo x≈789 w≈304 / label x≈1144, ours text x=72 / photo x=777 w=300 / label x=1125; photo `filter: grayscale(1)`, the label is `vertical-rl`. At 375px: photo `filter: none`, label horizontal, no sideways scroll
- About change (Gal's review): the photo and the label start on the paragraph's first line of text, below "Who I am?" (my first attempt aligned them with "Who I am?" itself, which was not what Gal meant). Text column without top padding, h3 `leading-none`, photo and label `lg:mt-[42px]`. Manual at 1280px: paragraph first-line text top 162, photo top 162, label top 162 (paragraph bottom 482, photo bottom 462). `npm run check` → 10 files / 225 tests passed
- Task 4, Experience (content agreed with Gal, spec updated): two roles without dates (Gal's call), each with role, place and one line; restaurant spelled "Alena" (Gal's correction). RED: `Experience.test.tsx` (4 tests) → cannot resolve `./Experience` (expected). GREEN: `experience` in `cv.ts`, `Experience` (centered "Experience" label, `<ul>` of cards with a role icon), `LaptopArt` (isometric laptop + cup + orange outlines, drawn from scratch in SVG in the demo's style, `aria-hidden`). `npm run check` → 11 files / 229 tests passed. Manual at 1280px: illustration left, cards right; at 375px illustration above the cards, no sideways scroll
- Experience change (Gal's review): the laptop looked too short (the width and depth axes were swapped) and the orange outlines should move like on the demo (watched there: a bright segment keeps running around each outline). RED: 3 new tests ("outlines animated" with `pathLength=100`, "animation stops for reduced motion" in `globals.css`, "laptop wider than deep" ratio > 1.4) → failed (expected). GREEN: base axes now width 190 / depth 106 (ratio ≈ 1.8), 5×13 keyboard, taller display with six "code" lines; each floor outline has a faint fixed copy plus a `.laptop-trace` copy (`stroke-dasharray: 38 62`, `laptop-trace` 4s linear infinite, staggered delays), `animation: none` under `prefers-reduced-motion: reduce`. `npm run check` → 11 files / 232 tests passed. The dev server again lacked the new CSS rule until a restart (the old tab's HMR WebSocket had failed); after the restart: `animation-name: laptop-trace`, `stroke-dasharray: 38px, 62px`
- Experience changes (Gal's review, three in a row): (1) removed the small empty orange outline that had nothing on it; only the outlines under the laptop and under the cup remain ("exactly two outlines" test). (2) The outline is now mostly orange with a short gap running around it: `stroke-dasharray: 85 15` (new test: orange ≥ 80 of 100). (3) The gap is truly empty: removed the faint fixed copy under each moving outline (new test: every orange shape is a `.laptop-trace`). RED for each new test → failed (expected). GREEN: `npm run check` → 11 files / 234 tests passed. Manual: 2 orange shapes, `stroke-dasharray: 85px, 15px`
- Java removed everywhere (Gal never used it): `coder.skills` in `cv.ts` (11 skills, first row now `Python, C, C#, SQL`), both lines in `about-me.md`, the spec's card block. RED: "never mentions Java" (card and `about-me.md`), updated first-row and skills-order tests → 4 failed (expected). GREEN: `npm run check` → 11 files / 236 tests passed
- Task 3, Skills (content agreed with Gal, spec updated; look from a friend's site, logos only): downloaded with Gal's approval 14 Devicon `-original.svg` logos + `LICENSE` (all HTTP 200; checked each file is an SVG logo and the license is MIT), later 5 `-plain.svg` versions (C#, HTML, CSS, TypeScript, PostgreSQL) whose originals turn into a white blob as a silhouette; removed the unused originals. `linux.svg` (194 KB) converted with `sharp` to `linux.webp` (5 KB). Previews rendered with `sharp` in the scratchpad. RED: `Skills.test.tsx` → cannot resolve `./Skills`; later 15 brand-color tests → failed (expected). GREEN: `skills` in `cv.ts` (name, logo, brand `bg`, `tone` white / original / invert, approved line), `Skills` client component (tiles as buttons with `aria-label`, `aria-pressed`, `aria-describedby`; hover / focus / tap / Escape; live detail line), shared `SectionLabel` (Experience uses it too), TypeScript and Tailwind added to `about-me.md`. A PowerShell edit corrupted "·" in the tab title; `page.test.tsx` caught it, fixed. `npm run check` → 12 files / 276 tests passed. Manual: 1280px 2 rows of 7; 375px rows 4/4/4/2 with the last row centered, no sideways scroll; hover on Claude Code lifts the tile and shows its line
