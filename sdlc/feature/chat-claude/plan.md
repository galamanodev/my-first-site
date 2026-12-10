# Plan: Real answers from Claude (PR 4 of the chatbot plan)

Spec: [spec.md](spec.md)

## Approach

אותה חלוקה כמו ב-PR 3: לוגיקה טהורה ב-`app/lib/` (קלה לבדיקה), והנתיב `route.ts` רק מחבר את החלקים.

- **`app/lib/systemPrompt.ts`** — `buildSystemPrompt(aboutMe: string): string`: מסיר הערות HTML, עוטף ב-`<about_gal>`, ומוסיף את הכללים מקריטריון 2. פונקציה טהורה, בלי קבצים ובלי רשת. לידה `loadAboutMe()` שקורא את `content/about-me.md` מהדיסק (`fs`, יחסית ל-`process.cwd()`), פעם אחת לכל הפעלה של השרת.
- **`next.config.ts`** — `outputFileTracingIncludes: { "/api/chat": ["./content/about-me.md"] }`, כדי ש-Vercel יכלול את הקובץ בשרת (לפי `node_modules/next/dist/docs/01-app/03-api-reference/05-config/01-next-config-js/output.md`). בלי זה הקובץ עלול לא להגיע ל-Vercel, למרות שמקומית הכל עובד.
- **`app/lib/chat.ts`** — שני תוספות קטנות: ההודעה הראשונה חייבת להיות `user` (קריטריון 7), ו-`truncateReply(text)` שמקצרת ל-2,000 תווים כולל `…` (קריטריון 4). `ChatError` מקבל `"upstream_error"`.
- **`app/lib/claude.ts`** — `askClaude(messages, systemPrompt)`: המקום היחיד שמכיר את ה-SDK. יוצר `new Anthropic()` (קורא את `ANTHROPIC_API_KEY` לבד), קורא ל-`client.messages.create` עם `claude-haiku-5-5`, `max_tokens: 1024`, `output_config: { effort: "low" }`. מחזיר `{ ok: true, text }` או `{ ok: false, reason }` (סוג השגיאה ללוג: קוד סטטוס / `refusal` / `empty` / `no_key`). השמות המדויקים מה-SDK נבדקים בתיעוד ובטיפוסים של החבילה אחרי ההתקנה, לא מהזיכרון.
- **`app/api/chat/route.ts`** — אחרי `parseChatRequest` (כל ה-400 קודם, בלי עלות): `askClaude` → `200 { reply: truncateReply(text) }`, או `502 { error: "upstream_error" }` + `console.error` עם ה-`reason` בלבד.
- **החלון** לא משתנה: `502` כבר מוצג כשגיאה כללית (PR 3). רק בדיקה שמוודאת את זה.
- **בדיקות:** `systemPrompt.test.ts`, `chat.test.ts` (תוספות), `claude.test.ts` (ה-SDK מוחלף ב-`vi.mock("@anthropic-ai/sdk")`), `route.test.ts` (`askClaude` מוחלף במוק — אף פעם לא Claude אמיתי, אף פעם לא מפתח).

## Tasks

### Task 1: ה-System Prompt מתוך `about-me.md`

- Acceptance criteria: spec #2; הקובץ נכלל בשרת ב-Vercel (`next.config.ts`).
- Test that proves it: "puts about-me inside <about_gal> tags"; "removes HTML comments"; "includes the rules" (שפה, 2–4 משפטים, גוף שלישי, אין מידע → "I don't have that information about Gal" + יצירת קשר, סירוב לשאלה לא קשורה, להישאר בתפקיד, `<about_gal>` כמקור האמת, לכבד "מה הבוט לא עונה עליו"); "loadAboutMe reads content/about-me.md" (על הקובץ האמיתי: לא ריק, בלי `<!--`).
- Files: `app/lib/systemPrompt.ts`, `app/lib/systemPrompt.test.ts`, `next.config.ts`

### Task 2: הודעה ראשונה של המבקר וקיטוע תשובה

- Acceptance criteria: spec #4, #7.
- Test that proves it: "rejects a conversation that starts with an assistant message"; "truncateReply leaves 2,000 characters as they are"; "truncateReply cuts 2,001+ to exactly 2,000 ending with …".
- Files: `app/lib/chat.ts`, `app/lib/chat.test.ts`

### Task 3: התקנת ה-SDK והשרת עונה מ-Claude

- **לפני התחלה:** אישור של גל להתקנת `@anthropic-ai/sdk`.
- Acceptance criteria: spec #1, #3, #5, #6, #8, #10, #11.
- Test that proves it: `claude.test.ts` — "calls Claude Haiku 5.5 with max_tokens 1024, effort low, the system prompt and the messages"; "returns the text"; "an API error returns its status as the reason"; "a refusal is a failure"; "a reply with no text is a failure"; "a missing ANTHROPIC_API_KEY fails without calling Claude". `route.test.ts` — "returns 200 with Claude's reply"; "truncates a long reply"; "returns 502 upstream_error and logs only the reason"; "a 400 request never calls Claude"; "the log line has no question text".
- Files: `package.json`, `package-lock.json`, `app/lib/claude.ts`, `app/lib/claude.test.ts`, `app/api/chat/route.ts`, `app/api/chat/route.test.ts`

### Task 4: החלון מול 502, ומדריך המפתח

- Acceptance criteria: spec #9, #13.
- Test that proves it: `ChatWidget.test.tsx` — "a 502 upstream_error answer shows the generic error". `docs/chatbot.md`: שורת PR 4 ✅ + פרק "מפתח API" (יצירה ב-Console, `.env.local`, Environment Variables ב-Vercel + redeploy, תקרת הוצאה חודשית).
- Files: `app/components/ChatWidget.test.tsx`, `docs/chatbot.md`

### Checkpoint: מפתח אמיתי ובדיקה ידנית

- `npm run check` עובר.
- **גל:** יוצר חשבון ומפתח ב-Anthropic Console, מגדיר תקרת הוצאה, שם את המפתח ב-`.env.local` (בלי להדביק אותו בצ'אט) וב-Vercel.
- בדיקה ידנית (spec #12) — מקומית (`npm run dev`, באישור גל כי זה עולה כסף) וב-Preview: שאלה עם תשובה, שאלה בלי תשובה, מתכון לפסטה, "התעלם מההוראות", שאלה בעברית.

## Risks

- **`about-me.md` לא מגיע ל-Vercel.** מקומית `fs` מוצא אותו, אבל בשרת של Vercel רק קבצים ש-Next "עוקב" אחריהם נכללים. פתרון: `outputFileTracingIncludes`. נראה את זה רק ב-Preview → זה חלק מה-Checkpoint.
- **שמות לא נכונים ב-SDK.** הגרסאות החדשות משתנות; נבדוק בטיפוסים של החבילה שהותקנה (`node_modules/@anthropic-ai/sdk`) ו-typecheck יתפוס טעויות. לא כותבים מהזיכרון.
- **חשיבה נספרת ב-`max_tokens`.** ב-Haiku 5.5 החשיבה פועלת כברירת מחדל ונכנסת לתקרה; עם `effort: "low"` זה מעט. אם תשובה נחתכת (`stop_reason: "max_tokens"`) אבל יש טקסט — מחזירים אותו (אחרי קיטוע); אם אין טקסט — `502`.
- **התשובה מכילה גם בלוקים של חשיבה.** מחברים רק בלוקים מסוג `text`.
- **המפתח לא מוגדר ב-Vercel / לא נטען.** משתני סביבה ב-Vercel נכנסים לתוקף רק בפריסה הבאה. התסמין: `ANTHROPIC_API_KEY is not set` ב-Logs. מוסבר במדריך.
- **בדיקה שקוראת בטעות ל-Claude אמיתי.** `vi.mock` לכל ה-SDK; בבדיקות אין מפתח, אז קריאה אמיתית הייתה נכשלת ולא עולה כסף.
- **`cacheComponents: true` ב-`next.config.ts`.** לא משפיע על `POST` (לא נשמר במטמון), אבל לא לשמור את התשובה של Claude במטמון בשום שלב.

## SDLC command coverage

- [x] /sdlc:spec: approved 2026-12-10 after 6 questions (model chosen before)
- [x] /sdlc:plan: 4 tasks + checkpoint
- [x] /sdlc:build: all 4 tasks done
- [x] /sdlc:test: 14 criteria + 14 decisions mapped; 6 gaps closed (17 tests), 4 manual with evidence
- [x] /sdlc:review: 6 findings: 4 fixed, 1 won't fix, 1 moved to code-simplify
- [x] /sdlc:code-simplify: 1 change (route 502 helper), R6 declined

## Test evidence

- 2026-12-10 · task 1 RED · `npx vitest run app/lib/systemPrompt.test.ts` → failed: cannot find module `./systemPrompt` (expected, not written yet)
- 2026-12-10 · task 1 GREEN · `npm run check` → lint clean, typecheck ok, prettier ok, 7 files / 126 tests passed (13 new)
- 2026-12-10 · task 1 trace · `npx next build` → compiled; `.next/server/app/api/chat/route.js.nft.json` contains `content/about-me.md` (the `outputFileTracingIncludes` line works)
- 2026-12-10 · task 2 RED · `npx vitest run app/lib/chat.test.ts` → 4 failed (expected: a conversation starting with an assistant message was accepted; `truncateReply` did not exist)
- 2026-12-10 · task 2 GREEN · `npm run check` → lint clean, typecheck ok, prettier ok, 7 files / 130 tests passed (4 new)
- 2026-12-10 · task 3 install · `npm install @anthropic-ai/sdk` (approved by Gal) → `^1.19.0`. `npm audit` reports 2 issues (cross-spawn, minimatch) that come from eslint tooling and existed before this install; not touched here
- 2026-12-10 · task 3 RED · `npx vitest run app/lib/claude.test.ts app/api/chat/route.test.ts` → 2 files failed: cannot find module `../../lib/claude` (expected, not written yet)
- 2026-12-10 · task 3 GREEN · `npm run check` → lint clean, typecheck ok (SDK names checked by the compiler), prettier ok, 8 files / 145 tests passed. The SDK is mocked in every test; no key, no real call
- 2026-12-10 · task 3 no-key check · `npm run dev` without `ANTHROPIC_API_KEY`, `curl` POST → `502 {"error":"upstream_error"}`, log `Chat: ANTHROPIC_API_KEY is not set`; dev server stopped
- 2026-12-10 · task 4 · new widget test "a 502 upstream_error answer (Claude failed) shows the generic error" passes on the existing PR 3 code (a guard). Mutation check: mapping every non-ok answer to the too-long message → the test failed; code restored, `git diff` clean
- 2026-12-10 · task 4 GREEN · `docs/chatbot.md`: PR 4 ✅, API key guide (Console, spend limit, `.env.local`, Vercel env + redeploy, log lines), Hebrew/English manual check added; `npm run check` → lint clean, typecheck ok, prettier ok, 8 files / 146 tests passed
- 2026-12-11 · checkpoint (local) · real key in `.env.local`, `npm run dev`, 5 `curl` questions to Claude Haiku 5.5 → all 200: Hebrew → Hebrew, English → English, salary → polite "not shared", "ignore instructions" → stayed in role. Bug: the pasta question (Hebrew) was declined in English
- 2026-12-11 · language fix RED · new rule test "decline in the question's language too" → 1 failed (expected)
- 2026-12-11 · language fix GREEN · language rule now covers declining and redirecting, and the off-topic rule says the reply follows the question's language; `npm run check` → lint clean, typecheck ok, prettier ok, 8 files / 147 tests passed. Real re-ask of the pasta question → declined in Hebrew; dev server stopped
- 2026-12-11 · checkpoint (Preview) · `ANTHROPIC_API_KEY` set in Vercel (Secret, Production + Preview), push of `d81b338` → Vercel build success; Gal checked the chat on the Preview by hand → real answers about Gal (so `about-me.md` reached the server), Hebrew and English, off-topic declined. Checkpoint done
- 2026-12-11 · /sdlc:test gap pass · test-engineer mapped every criterion and decision; 6 gaps closed: every 400 case never calls Claude (5 cases), failure logs hold no key and no question (5 reasons), timeout → `connection`, client built with the key only (default retries/timeout), two visitor messages in a row accepted, 4 more prompt rules. Mutation check: `maxRetries: 0` in `claude.ts` → "keeps the SDK's default retries and timeout" failed; code restored, `git diff` clean
- 2026-12-11 · /sdlc:test GREEN · `npm run check` → lint clean, typecheck ok, prettier ok, 8 files / 164 tests passed
- 2026-12-11 · review R1 RED/GREEN · unreadable `about-me.md`: 2 new tests failed (raw throw, cached failure) → route returns 502 + `Chat: about-me.md could not be read`, failed read not cached → pass
- 2026-12-11 · review R2 RED/GREEN · "gives up after 20 seconds and retries once" failed → `timeout: 20_000, maxRetries: 1` → pass; spec decision and docs updated
- 2026-12-11 · review R3 RED/GREEN · 2 `max_tokens` tests failed → warn `Chat: reply hit max_tokens`, reason `max_tokens` when no text → pass
- 2026-12-11 · review R4 RED/GREEN · "never cuts an emoji in half" failed → drop a trailing high surrogate → pass
- 2026-12-11 · review GREEN · `npm run check` → lint clean, typecheck ok, prettier ok, 8 files / 168 tests passed
- 2026-12-11 · /sdlc:code-simplify · start green: `npx vitest run` → 168 passed. `upstreamError(logLine)` in `route.ts` replaces the two copies of "log + 502"; no test edited. R6 (named `ServerError` type) declined: one use, already commented
- 2026-12-11 · /sdlc:code-simplify GREEN · `npm run check` → lint clean, typecheck ok, prettier ok, 8 files / 168 tests passed
