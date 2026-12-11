# Plan: Streaming and Markdown in chat replies (PR 5 of the chatbot plan)

Spec: [spec.md](spec.md)

## Approach

אותה חלוקה כמו ב-PR 3 ו-PR 4: הלוגיקה ב-`app/lib/`, הנתיב רק מחבר, והחלון רק מציג. כל משימה היא פרוסה שאפשר לבדוק לבד.

- **`app/lib/claude.ts`** — `askClaude` הופכת ל-`streamClaude(messages, system, signal)`. היא קוראת ל-`client.messages.stream(params, { signal })` (לפי `node_modules/@anthropic-ai/sdk/lib/MessageStream.d.ts`) ועוברת על האירועים (`content_block_delta` עם `text_delta`, ו-`message_delta` עם `stop_reason`). היא **מחכה לחלק הטקסט הראשון** לפני שהיא מחזירה תשובה:
  - כשל לפני הטקסט הראשון (שגיאת API, timeout, סירוב, אין טקסט, אין מפתח) → `{ ok: false, reason }`, בדיוק כמו היום. כך הנתיב עדיין יכול לענות `502` ב-JSON.
  - הצלחה → `{ ok: true, chunks }`: איטרטור שמתחיל בחלק הראשון וממשיך עם השאר. כשל אחרי זה נזרק מהאיטרטור כשגיאה עם `reason`.
  - נשארים: timeout של 20 שניות, ניסיון חוזר אחד, `effort: "low"`, `max_tokens: 1024`, שורת `reply hit max_tokens`.
- **`app/api/chat/route.ts`** — אחרי כל ה-400 ו-`loadAboutMe`, קורא ל-`streamClaude` עם `request.signal`. אם `ok: false` → `502` JSON כמו היום. אחרת מחזיר `new Response(ReadableStream, { headers: { "Content-Type": "text/plain; charset=utf-8" } })`, לפי דוגמת ה-Web Streams ב-`node_modules/next/dist/docs/01-app/03-api-reference/03-file-conventions/route.md`:
  - כל חלק מקודד ונשלח; ספירת תווים עוצרת ב-1,999, שולחת `…`, וסוגרת (ומבטלת את Claude).
  - שגיאה באמצע → שורה ביומן + `controller.error()`, כך שהזרימה נגמרת כשגיאה ולא כסיום רגיל.
  - המבקר התנתק → `request.signal` מבטל את Claude (ה-SDK מקבל אותו), ו-`cancel()` של הזרימה עוצר את הקריאה. בלי שורה ביומן.
  - `truncateReply` מ-`chat.ts` מפסיקה לשמש את הנתיב. נשארת רק המגבלה (`MAX_REPLY_LENGTH`).
- **`app/components/ChatWidget.tsx`** — `askServer` מקבל `onText(text)`: קורא את `response.body` עם `getReader()` ו-`TextDecoder`. בחלק הראשון החלון מוסיף בועה של הבוט עם id חדש, ומכאן מוסיף טקסט לאותה בועה לפי ה-id (ה-carry-over מ-PR 3). ה-"…" מוצג רק כל עוד אין בועה כזו. `400`/`502` (JSON) → בועת שגיאה כמו היום. שגיאה באמצע → הבועה נשארת, ובועת שגיאה מתווספת אחריה. בועת הבוט מקבלת `aria-busy` בזמן הזרימה. ביטול בסגירה נשאר כמו היום, וכל חלק שמגיע אחרי הביטול נזרק.
- **Markdown** — רכיב קטן `app/components/ChatMarkdown.tsx` שעוטף את `react-markdown` (בלי `rehype-raw`, כך ש-HTML לא מורץ), עם רכיב `a` משלנו (`target="_blank"`, `rel="noopener noreferrer"`) ו-Tailwind קטן לרשימות. רק בועות הבוט שאינן welcome/error עוברות דרכו.
- **בדיקות:** ה-SDK מוחלף ב-`vi.mock` עם `messages.stream` שמחזיר איטרטור מדומה של אירועים. ב-`route.test.ts` קוראים את `response.body` עד הסוף. ב-`ChatWidget.test.tsx` `fetch` מחזיר `Response` עם `ReadableStream` שאנחנו שולטים בו (חלק, חלק, שגיאה).

## Tasks

### Task 1: השרת מזרים את התשובה

- Acceptance criteria: spec #1, #2, #3, #4, #5, #13.
- Test that proves it:
  - `claude.test.ts`: "streams with Claude Haiku 5.5, max_tokens 1024, effort low and the request's signal"; "yields the text chunks in order"; "a failure before the first text returns its reason" (API error, timeout → `connection`, refusal, no text, no key); "a failure after the first text is thrown from the chunks"; "max_tokens after some text is logged".
  - `route.test.ts`: "streams the reply as text/plain"; "a failure before the first text is still 502 JSON"; "a failure mid-stream ends the stream with an error and logs one line"; "stops after 2,000 characters with …"; "passes the request's signal to Claude"; כל בדיקות ה-400 הקיימות עוברות בלי שינוי.
- Files: `app/lib/claude.ts`, `app/lib/claude.test.ts`, `app/api/chat/route.ts`, `app/api/chat/route.test.ts`, `app/lib/chat.ts` (+ `chat.test.ts` אם `truncateReply` יוצאת)

### Task 2: החלון מציג את הזרימה

- Acceptance criteria: spec #6, #7, #8, #9, #10, #12.
- Test that proves it (`ChatWidget.test.tsx`): "shows … until the first text, then one bubble that grows"; "Send stays disabled until the stream ends"; "a stream that breaks keeps the partial text and adds the error bubble"; "the partial text is sent as history next time, the error bubble isn't"; "400/502 JSON still show the error bubbles"; "closing mid-stream resets and no later chunk appears"; "the streaming bubble is aria-busy until it ends". הבדיקות הקיימות מותאמות ל-fetch שמחזיר זרימה.
- Files: `app/components/ChatWidget.tsx`, `app/components/ChatWidget.test.tsx`

### Task 3: Markdown בבועות הבוט

- **לפני התחלה:** אישור של גל להתקנת `react-markdown`.
- Acceptance criteria: spec #11.
- Test that proves it (`ChatMarkdown.test.tsx` + `ChatWidget.test.tsx`): "bold text is rendered as strong"; "dash and numbered lines become lists"; "a link opens in a new tab with noopener noreferrer"; "HTML from the bot is not rendered as HTML" (`<img onerror>` / `<script>` לא נוצרים); "visitor messages and the welcome message stay plain text".
- Files: `package.json`, `package-lock.json`, `app/components/ChatMarkdown.tsx`, `app/components/ChatMarkdown.test.tsx`, `app/components/ChatWidget.tsx`, `app/components/ChatWidget.test.tsx`

### Task 4: תיעוד

- Acceptance criteria: spec #15.
- Test that proves it: `docs/chatbot.md` — שורת PR 5 ✅; שורת יומן חדשה לכשל באמצע הזרימה (אם הנוסח שונה מהקיים); בדיקה ידנית של זרימה ו-Markdown נוספת לרשימת הבדיקות הידניות. `npm run check` עובר.
- Files: `docs/chatbot.md`

### Checkpoint: בדיקה ידנית

- `npm run check` עובר.
- מקומית (`npm run dev`, **באישור גל** כי זה עולה כסף): שאלה פתוחה → המילים מופיעות בהדרגה; תשובה עם רשימה וקישור.
- ב-Preview (spec #14): גל בודק בדפדפן: זרימה, רשימה, קישור בלשונית חדשה, סגירה באמצע.

## Risks

- **Vercel או Next אוגרים את הזרימה ושולחים הכל בסוף.** מקומית ייראה טוב ובשרת לא. Route Handler שמחזיר `ReadableStream` נתמך; נבדוק ב-Preview (Checkpoint). אם צריך — כותרת `Cache-Control: no-cache` / `X-Accel-Buffering: no`.
- **שמות לא נכונים ב-SDK לאירועי זרימה.** בודקים מול הטיפוסים המותקנים (`MessageStream.d.ts`, `messages.d.ts`), ו-typecheck תופס טעויות.
- **סירוב אחרי שכבר נשלח טקסט.** `stop_reason: "refusal"` מגיע רק בסוף. אם כבר נשלח טקסט, זה כשל באמצע (שגיאה + השארת החצי), לא 502.
- **jsdom ו-`ReadableStream`.** בבדיקות החלון צריך `ReadableStream`, `TextEncoder` ו-`Response` עם גוף זורם. Node מספק אותם; אם jsdom מסתיר אותם, מייבאים מ-`node:stream/web`.
- **`react-markdown` הוא ESM בלבד.** Vitest ו-Next תומכים, אבל זה עלול לדרוש הגדרה ב-`vitest.config`. נגלה בהתקנה.
- **`role="log"` מקריא כל חלק.** `aria-busy` על הבועה בזמן הזרימה; בודקים את התכונה בבדיקה.
- **תשובה ארוכה נשלחת ל-Claude כהיסטוריה.** הזרימה עוצרת ב-2,000 תווים, כך שהחצי תמיד עומד בבדיקת השרת.

## SDLC command coverage

- [x] /sdlc:spec: approved 2026-12-11 after 4 questions
- [x] /sdlc:plan: 4 tasks + checkpoint
- [x] /sdlc:build: all 4 tasks done
- [x] /sdlc:test: 16 criteria + 12 decisions mapped; 4 gaps closed (5 tests + JSON checks on 11 rows), 3 manual with evidence
- [x] /sdlc:review: 4 findings: 3 fixed, 1 won't fix
- [x] /sdlc:code-simplify: 1 change (one update for the growing reply)

## Test evidence

- 2026-12-11 · task 1 RED · `npx vitest run app/lib/claude.test.ts` → 16 failed: `streamClaude is not a function` (expected); `chat.test.ts` → 3 failed: `fitReplyChunk is not a function`; `route.test.ts` → 12 failed (route still calls `askClaude`)
- 2026-12-11 · task 1 GREEN · `streamClaude` (SDK `messages.stream` with the request's signal, waits for the first text, `ClaudeStreamError` mid-stream, aborts when stopped early), `fitReplyChunk` replaces `truncateReply`, route streams `text/plain` and stops at 2,000; `npm run check` → lint clean, typecheck ok, prettier ok, 8 files / 173 tests passed. Mutation check: removing the stop at 2,000 → "stops after 2,000 characters with … and stops Claude" failed; code restored
- 2026-12-11 · task 2 RED · test server now streams; `npx vitest run app/components/ChatWidget.test.tsx` → 26 failed (window still reads JSON), incl. the 7 new streaming tests (expected)
- 2026-12-11 · task 2 GREEN · `askServer` reads `response.body` with `TextDecoder({stream})`, one bubble grows by id, … only until the first text, partial text + error bubble on a broken stream, `reader.cancel()` on close, `aria-busy` while streaming; `ChatResponse` → `ChatErrorResponse`. `npm run check` → lint clean, typecheck ok, prettier ok, 8 files / 180 tests passed. Mutation check: … shown for the whole wait → "shows … until the first text, then one bubble that grows" failed; code restored
- 2026-12-11 · task 3 install · `npm install react-markdown` (approved) → 10.1.0; `npm audit` → the same 2 pre-existing eslint-tooling issues, nothing new
- 2026-12-11 · task 3 RED · `ChatMarkdown.test.tsx` → failed to resolve `./ChatMarkdown` (expected); widget "a bot reply shows Markdown…" → 1 failed
- 2026-12-11 · task 3 GREEN · `ChatMarkdown` (react-markdown, allowed: p/strong/em/ul/ol/li/a/br, unwrap the rest, links `_blank` + `noopener noreferrer`), used for bot replies only. Two streaming tests now expect "Gal studies" (Markdown drops a paragraph's trailing space; the history text is unchanged). Mutation check: `rel="noopener"` → the link test failed; code restored
- 2026-12-11 · task 3 checks · `npm run check` → lint clean, typecheck ok, prettier ok, 9 files / 189 tests passed
- 2026-12-11 · task 4 · `docs/chatbot.md`: PR 5 ✅, log line `Chat: Claude stream failed (…)`, a visitor leaving is not logged, 3 manual checks for streaming/lists/links/closing, CI table row for PR 5; `npm run check` → lint clean, typecheck ok, prettier ok, 9 files / 189 tests passed
- 2026-12-11 · checkpoint (local) · real key, `npm run dev`, 2 questions to Claude Haiku 5.5 read with a Node stream reader → both 200 `text/plain`: projects 38 pieces, first after 1.0s, done 1.8s, a Markdown list with bold; contact 28 pieces, first after 0.6s. Bug: links came as bare URLs, which react-markdown doesn't make clickable
- 2026-12-11 · link rule RED/GREEN · new rule test "write links as Markdown links, never bare URLs" failed → rule added to the prompt → pass; `npm run check` → lint clean, typecheck ok, prettier ok, 9 files / 190 tests passed. Real re-ask of the contact question → `[GitHub](https://github.com/…)` and `[LinkedIn](…)` as a list; dev server stopped
- 2026-12-11 · checkpoint (Preview) · push of `c394ab5` → Vercel build success; Gal checked on the Preview by hand → words appear gradually (Vercel streams, no buffering), a bulleted list with bold, GitHub/LinkedIn links open in a new tab, closing mid-reply and reopening shows only the welcome. Checkpoint done
- 2026-12-11 · /sdlc:test gap pass · test-engineer mapped every criterion and decision; 4 gaps closed: a visitor who leaves while Claude's stream fails is not logged (the disconnect path through `request.signal`); half-finished Markdown shown as it is, then bold; a broken stream's bubble ends `aria-busy="false"`; every pre-Claude 400 and every 502 checked as JSON with the right error (+ the assistant-first row). Mutation check: the `!visitor.aborted` guard replaced with `true` → "a visitor who leaves while Claude's stream fails gets no log line" failed; code restored, `git diff` clean
- 2026-12-11 · /sdlc:test GREEN · `npm run check` → lint clean, typecheck ok, prettier ok, 9 files / 194 tests passed
- 2026-12-11 · review F1 RED/GREEN · 2 stall tests (fake timers) hung until the test timeout → idle timeout `IDLE_TIMEOUT_MS = 15_000` between stream events, aborts Claude, reason `timeout` → pass; docs log line added
- 2026-12-11 · review F2 RED/GREEN · "the conversation log is aria-busy while a reply streams in" failed → `aria-busy={isStreaming}` on `role="log"` → pass
- 2026-12-11 · review F3 RED/GREEN · "is memoized…" failed → `export default memo(ChatMarkdown)` → pass
- 2026-12-11 · review GREEN · `npm run check` → lint clean, typecheck ok, prettier ok, 9 files / 198 tests passed
- 2026-12-11 · /sdlc:code-simplify · start green: `npx vitest run` → 198 passed. In `ChatWidget.tsx` the `started` flag and its two `setMessages` branches became one update that adds the reply bubble or grows it; no test edited. Nothing else found in the branch's files
- 2026-12-11 · /sdlc:code-simplify GREEN · `npm run check` → lint clean, typecheck ok, prettier ok, 9 files / 198 tests passed
