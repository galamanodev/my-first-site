# Plan: Chat widget UI (PR 2 of the chatbot plan)

Spec: [spec.md](spec.md)

## Approach

- **קומפוננטה אחת, `app/components/ChatWidget.tsx`**, עם `"use client"` בראש הקובץ — כמו `GuessNumberGame.tsx`. היא צריכה state (פתוח/סגור, הודעות, טקסט בשדה), אירועים (לחיצות, Enter, Esc) ו-API של הדפדפן (גלילה, פוקוס), ולכן חייבת להיות Client Component (לפי `node_modules/next/dist/docs/01-app/03-api-reference/01-directives/use-client.md`).
- **מוצגת ב-`app/layout.tsx`** אחרי `{children}`, כך שהכפתור הצף מופיע בכל דף. `layout.tsx` נשאר Server Component — הוא רק מייבא את הווידג'ט (מותר: Client Component בתוך Server Component).
- **מבנה ההודעות:** מערך `{ role: "user" | "assistant", text: string }[]` ב-`useState`. זה בדיוק הפורמט שנשלח לשרת ב-PR 3, כך ששם יוחלף רק המקום שבו נוצרת התשובה.
- **טקסטים קבועים** (הודעת פתיחה, תשובה קבועה) כקבועים בראש הקובץ, כמו `MESSAGES` במשחק הניחושים.
- **איפוס בסגירה:** פונקציית `close()` אחת שכל שלוש דרכי הסגירה קוראות לה, והיא מאפסת את ההודעות ואת השדה.
- **עיצוב:** Tailwind בלבד, באותה פלטה של האתר (שחור / `zinc` / לבן). אייקון בועת צ'אט כ-SVG בתוך הקוד. גדלים: ברירת מחדל לטלפון (`w-[85vw] h-[50vh]`), ומ-`sm:` למחשב (`sm:w-[380px] sm:h-[500px]`).
- **בדיקות:** Vitest + Testing Library, באותו סגנון של `GuessNumberGame.test.tsx` (`render`, `screen`, `fireEvent`, `cleanup`), עם שאילתות לפי role ושם נגיש.

## Tasks

### Task 1: כפתור צף שפותח וסוגר חלון עם הודעת פתיחה

- Acceptance criteria: spec #1, #2, #3, ו-#8 חלקית (סגירה ב-X ובלחיצה על הכפתור הצף). הווידג'ט מוצג ב-`layout.tsx`.
- Test that proves it: "starts closed with an Open chat button"; "opens a dialog with the welcome message"; "the floating button becomes Close chat while open"; "closes with the X button"; "closes when clicking the floating button again".
- Files: `app/components/ChatWidget.tsx`, `app/components/ChatWidget.test.tsx`, `app/layout.tsx`

### Task 2: שליחת הודעה וקבלת תשובה קבועה

- Acceptance criteria: spec #4, #5, #6, #7, #10.
- Test that proves it: "sending a message shows it and the fixed reply"; "Enter sends the message"; "the input is cleared after sending"; "each message gets its own reply, in order"; "empty or whitespace-only messages are not sent and Send is disabled"; "surrounding spaces are trimmed"; "scrolls to the latest message".
- Files: `app/components/ChatWidget.tsx`, `app/components/ChatWidget.test.tsx`

### Task 3: Esc, איפוס בסגירה ופוקוס בפתיחה

- Acceptance criteria: spec #8 (Esc), #9, ופוקוס על השדה בפתיחה (טבלת ההחלטות). Esc כשהחלון סגור לא עושה כלום.
- Test that proves it: "Escape closes the chat"; "Escape does nothing while closed"; "closing resets the conversation" (לכל שלוש דרכי הסגירה); "the input is focused when the chat opens".
- Files: `app/components/ChatWidget.tsx`, `app/components/ChatWidget.test.tsx`

### Checkpoint: אחרי משימות 1–3

- `npm run check` עובר.
- `npm run dev`: לפתוח, לשלוח, לסגור בשלוש הדרכים — במחשב.

### Task 4: גדלים למחשב ולטלפון, ועדכון מסמך התכנון

- Acceptance criteria: spec #11 (נבדק ידנית), #12. שורת PR 2 ב-`docs/chatbot.md` מסומנת ✅.
- Test that proves it: בדיקה ידנית ב-`npm run dev` ברוחב מחשב וברוחב טלפון (375px), ו-`npm run check` מלא.
- Files: `app/components/ChatWidget.tsx`, `docs/chatbot.md`

## Risks

- **jsdom לא מממש `scrollIntoView`.** בבדיקות זה יזרוק שגיאה. פתרון: לגלול עם `scrollTop = scrollHeight` על רשימת ההודעות (עובד ב-jsdom), או לעשות mock ל-`scrollIntoView` בבדיקה. נבחר ב-Task 2.
- **Esc מאזין ל-`document`.** אם המאזין לא מוסר בסגירה / ב-unmount — דליפה, ובבדיקות אירועים כפולים. פתרון: `useEffect` עם פונקציית ניקוי, ובדיקת "Escape does nothing while closed".
- **הכפתור הצף מסתיר תוכן בדף** (למשל במשחק הניחושים בטלפון). נבדק ידנית ב-Task 4.
- **`layout.tsx` הוא Server Component.** אם בטעות יוסיפו לו hooks — שגיאת build. לכן כל ה-state נשאר בתוך `ChatWidget`.
- **הבדיקות של `app/page.test.tsx`** מרנדרות רק את `page.tsx`, לא את ה-layout — לא אמורות להיפגע, ו-`npm run check` יוודא.

## SDLC command coverage

- [x] /sdlc:spec: approved 2026-12-09 after 6 questions
- [x] /sdlc:plan: 4 tasks
- [x] /sdlc:build: all 4 tasks done
- [x] /sdlc:test: 12 criteria + 15 decisions mapped; 2 weak tests strengthened, 4 tests added; layout rendering, sizes, real Enter key and text wrapping left manual
- [x] /sdlc:review: 9 findings (0 critical, 3 important): 7 fixed, 1 won't fix (PR 3), 1 deferred to code-simplify
- [x] /sdlc:code-simplify: 2 refactors, no behavior change (initial messages + shared bubble styles; test helpers and one table for the 3 ways to close, review finding 8)

## Test evidence

- 2026-12-10 14:18 · task 1 RED · `npx vitest run app/components/ChatWidget.test.tsx` → failed: cannot resolve `./ChatWidget` (expected, component missing)
- 2026-12-10 14:18 · task 1 GREEN · `npm run check` → lint clean, typecheck ok, prettier ok, 4 files / 32 tests passed (5 new)
- 2026-12-10 · task 2 RED · `npx vitest run app/components/ChatWidget.test.tsx` → 7 failed (expected: no "Message" textbox or "Send" button yet), 5 passed
- 2026-12-10 · task 2 GREEN · `npm run check` → lint clean, typecheck ok, prettier ok, 4 files / 39 tests passed (7 new)
- Task 2 decision (plan risk): scroll with `scrollIntoView` on an anchor below the list; tests stub it because jsdom lacks it.
- 2026-12-10 · task 3 RED · `npx vitest run app/components/ChatWidget.test.tsx` → 5 failed (expected: no Escape handling, no reset, no focus), 13 passed ("Escape does nothing while closed" passes already: it guards against a listener left on while closed)
- 2026-12-10 · task 3 GREEN · `npm run check` → lint clean, typecheck ok, prettier ok, 4 files / 45 tests passed (6 new)
- Task 3 also moved the scroll anchor out of the `<ul>` into a `<div>` after it (Task 2 had left an empty `<li role="presentation">` inside the list).
- 2026-12-10 · checkpoint · manual check by Gal on the Vercel preview of a4d3a42 (desktop): focus on open, send with Send and Enter, close with X / floating button / Escape each resets to the welcome message, Escape while closed does nothing → passed
- 2026-12-10 · task 4 manual · `npm run dev`, measured `[role=dialog]` in the browser: 1280×800 → 380×500, above the floating button; 375×812 → 319×406 (85% × 50%), page still visible above it; closed floating button does not cover the guessing game (button top 740px, game bottom 493px) → passed. The sizes were already in `ChatWidget.tsx` from Task 1, so no code change.
- 2026-12-10 · task 4 · `npm run check` → lint clean, typecheck ok, prettier ok, 4 files / 45 tests passed
- 2026-12-10 · /sdlc:test · test-engineer gap pass: weak = #4 (message roles not asserted), #10 (scroll target not asserted); gaps = long message, focus on reopen, Escape twice, welcome-only on open, floating button outside dialog
- 2026-12-10 · /sdlc:test RED · `npx vitest run app/components/ChatWidget.test.tsx` → 1 failed ("visitor and assistant messages are marked by who sent them": no `data-role` on bubbles), 21 passed
- 2026-12-10 · /sdlc:test GREEN · added `data-role` to each message; `npm run check` → lint clean, typecheck ok, prettier ok, 4 files / 49 tests passed
- 2026-12-10 · /sdlc:review fixes · one commit per finding (1, 2, 3, 4, 5, 6, 9); RED first for 1 (3 focus tests failed), 2 (log region test failed) and 5 (aria-expanded test failed); 3, 4, 6, 9 are refactors/renames covered by existing tests. Final `npm run check` → lint clean, typecheck ok, prettier ok, 4 files / 54 tests passed
- 2026-12-10 · /sdlc:code-simplify · start green (54 passed); after each change `npm run check` → lint clean, typecheck ok, prettier ok, 4 files / 54 tests passed. Test count unchanged: 3 separate close tests became one 3-row table test
- 2026-12-10 · /sdlc:pr gates · `npm run check` → lint clean, typecheck ok, prettier ok, 4 files / 54 tests passed; `git diff --stat origin/main...HEAD` → only ChatWidget, its test, layout.tsx, docs/chatbot.md and sdlc/feature/chat-widget/*
