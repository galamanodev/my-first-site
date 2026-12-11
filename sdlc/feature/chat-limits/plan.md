# Plan: Usage limits for the chat (PR 6 of the chatbot plan)

Spec: [spec.md](spec.md)

## Approach

שלוש הגנות קטנות ונפרדות, ועוד הגדרה אחת שגל עושה בלוח הבקרה של Vercel.

- **אורך שיחה** — `MAX_MESSAGES = 20` ב-`app/lib/chat.ts`, ליד שאר המגבלות. `parseChatRequest` דוחה `messages.length > MAX_MESSAGES` ב-`invalid_request` (לפני Claude, כמו כל ה-400). פונקציה טהורה `lastMessages(messages)` באותו קובץ: לוקחת את 20 האחרונות, ומשמיטה הודעת `assistant` בהתחלה אם יש. החלון (`toChatMessages` ב-`ChatWidget.tsx`) מעביר דרכה את מה שהוא שולח. המסך לא משתנה.
- **`429` בחלון** — ב-`askServer`: `response.status === 429` → `RATE_LIMIT_ERROR` ("You're sending messages too quickly. Please wait a minute and try again."). הבדיקה על הסטטוס, לפני ניסיון לקרוא JSON, כי ה-Firewall מחזיר דף משלו.
- **Prompt caching** — `cache_control: { type: "ephemeral" }` ברמה העליונה של הבקשה ב-`app/lib/claude.ts`. לפי הטיפוסים של ה-SDK (`MessageCreateParamsBase.cache_control`, "Top-level cache control automatically applies a cache_control marker to the last cacheable block"): הסימון נשים על הבלוק האחרון, כך שההוראות, `about-me.md` והשיחה עד עכשיו נשמרים, והשאלה הבאה באותה שיחה קוראת אותם מהמטמון.
- **Vercel Firewall** — לא קוד. מדריך ב-`docs/chatbot.md`: Project → Firewall → Configure → New Rule → If `Request Path` `Equals` `/api/chat` → Then `Rate Limit`, Fixed Window, 60 שניות, 10 בקשות, מפתח IP, פעולה `429` → Review Changes → Publish. גל מגדיר.

## Tasks

### Task 1: לכל היותר 20 הודעות

- Acceptance criteria: spec #1, #2, #3, #10.
- Test that proves it:
  - `chat.test.ts`: "MAX_MESSAGES is 20"; "rejects more than 20 messages as invalid_request"; "accepts exactly 20"; "lastMessages keeps the last 20"; "lastMessages drops a leading assistant message"; "lastMessages leaves a short conversation as it is".
  - `route.test.ts`: שורה חדשה ב-test.each של ה-400: "21 messages" → `400 invalid_request` ולא קורא ל-Claude.
  - `ChatWidget.test.tsx`: "after 11 questions, only the last 20 messages are sent, starting with a visitor message"; "the screen still shows the whole conversation".
- Files: `app/lib/chat.ts`, `app/lib/chat.test.ts`, `app/api/chat/route.test.ts`, `app/components/ChatWidget.tsx`, `app/components/ChatWidget.test.tsx`

### Task 2: הודעה ברורה כשנחסמים

- Acceptance criteria: spec #4, #6.
- Test that proves it (`ChatWidget.test.tsx`): "a 429 answer shows the too-many-messages bubble" (גוף HTML, לא JSON); "a 429 bubble is an error bubble and is not sent next time"; "after a 429, Send opens again".
- Files: `app/components/ChatWidget.tsx`, `app/components/ChatWidget.test.tsx`

### Task 3: Prompt caching

- Acceptance criteria: spec #5, #10.
- Test that proves it (`claude.test.ts`): הבדיקה "streams with Claude Haiku 5.5…" מצפה גם ל-`cache_control: { type: "ephemeral" }` (כל שאר הפרמטרים זהים).
- Files: `app/lib/claude.ts`, `app/lib/claude.test.ts`

### Task 4: מדריך ה-Firewall ותיעוד

- Acceptance criteria: spec #7.
- Test that proves it: `docs/chatbot.md` — פרק "הגבלת קצב ב-Vercel Firewall" צעד-אחר-צעד; הערה שהכלל חל על ה-Production; שורת PR 6 ✅; שורת PR 6 בטבלת הבדיקות מתארת את הבדיקות האמיתיות. `npm run check` עובר.
- Files: `docs/chatbot.md`

### Checkpoint: בדיקה ידנית

- `npm run check` עובר.
- **Caching** (spec #8), מקומית ו**באישור גל**: שתי שאלות ברצף באותה שיחה → ב-Console של Anthropic (Usage) מופיעים טוקנים שנקראו מהמטמון. גל מסתכל ב-Console.
- **Firewall** (spec #9): גל מגדיר את הכלל לפי המדריך ומפרסם. אחר כך, **באישור גל**, 11 בקשות מהירות ל-`/api/chat` באתר ה-Production → 10 הראשונות מקבלות `200`, וה-11 מקבלת `429`. (הכלל חל על ה-Production; ההודעה בחלון נבדקת בבדיקות האוטומטיות, ואחרי המיזוג גם בעין.)

## Risks

- **הכלל של ה-Firewall לא חל על ה-Preview.** מסמכי Vercel אומרים ש-Publish חל על ה-Production. לכן את הכלל בודקים מול ה-Production, שגם היום (קוד PR 5) מעביר את הבקשות ל-`/api/chat`; את הטיפול ב-`429` בחלון מוכיחות הבדיקות האוטומטיות.
- **ה-Firewall מחזיר גוף שאינו JSON.** החלון בודק את הסטטוס לפני כל ניסיון לקרוא JSON.
- **Caching שלא נשמר בפועל.** בלי שגיאה — רק `cache_read_input_tokens: 0`. לכן הבדיקה הידנית ב-Console. אם לא נשמר, אין נזק: עולה כמו היום.
- **חיתוך ל-20 מבטל את המטמון.** המטמון עובד לפי קידומת: כל שינוי בהתחלה של הבקשה מבטל אותו. אחרי 20 הודעות ההתחלה של השיחה זזה בכל שאלה, אז הסימון היחיד (בסוף) לא נקרא מהמטמון. קורה רק בשיחות של יותר מ-10 שאלות, נדיר; עולה כמו היום.
- **11 בקשות אמיתיות ל-Production עולות כסף.** 10 מהן מגיעות ל-Claude: בערך סנט. רק באישור גל.

## SDLC command coverage

- [x] /sdlc:spec: approved 2026-12-11 after 5 questions
- [x] /sdlc:plan: 4 tasks + checkpoint
- [x] /sdlc:build: all 4 tasks done
- [x] /sdlc:test: 11 criteria + decisions mapped; 4 gaps closed, 5 manual with evidence
- [x] /sdlc:review: 4 findings: 4 fixed
- [x] /sdlc:code-simplify: nothing to simplify

## Test evidence

- 2026-12-11 · task 1 RED · `npx vitest run app/lib/chat.test.ts app/api/chat/route.test.ts` → 7 failed (`MAX_MESSAGES` undefined, 21 messages accepted, `lastMessages is not a function`); widget "a long conversation sends only its last messages…" → 1 failed (expected)
- 2026-12-11 · task 1 GREEN · `MAX_MESSAGES = 20` (server refuses more), `lastMessages` (last 20, a leading reply dropped), the window sends through it; `npm run check` → lint clean, typecheck ok, prettier ok, 9 files / 207 tests passed. Mutation check: keeping a leading reply → 2 tests failed; code restored
- 2026-12-11 · task 2 RED · 2 new widget tests (429 with a non-JSON body, like the Firewall) → failed: the generic error was shown (expected)
- 2026-12-11 · task 2 GREEN · `askServer` checks `status === 429` before reading the body → `RATE_LIMIT_ERROR` bubble; `npm run check` → lint clean, typecheck ok, prettier ok, 9 files / 209 tests passed
- 2026-12-11 · task 3 RED · the request-params test expects `cache_control: { type: "ephemeral" }` → failed (expected)
- 2026-12-11 · task 3 GREEN · top-level `cache_control` added to the `messages.stream` request (typecheck accepts it: `MessageCreateParamsBase.cache_control`); `npm run check` → lint clean, typecheck ok, prettier ok, 9 files / 209 tests passed
- 2026-12-11 · task 4 · `docs/chatbot.md`: "הגבלת קצב ב-Vercel Firewall" step by step (path `/api/chat`, Fixed Window 60s, 10 requests, IP, 429, Publish; applies to Production), the defence-layers table updated, PR 6 ✅, 2 manual checks, CI table row for PR 6; `npm run check` → lint clean, typecheck ok, prettier ok, 9 files / 209 tests passed
- 2026-12-11 · checkpoint caching · local `npm run dev`, a 2-question conversation → both 200. A temporary script (outside the repo, deleted after; prints only counts) sent the same `system` + question twice with top-level `cache_control` → call 1: cache_write 1552, cache_read 0; call 2: cache_write 0, cache_read 1552, input 4. Caching works (the instructions + about-me.md are about 1,550 tokens, above the 512 minimum)
- 2026-12-11 · checkpoint Firewall · Gal created and published the rule (path `/api/chat`, Fixed Window 60s, 10 requests, IP, 429); 11 quick POSTs to the Production site (approved) → #1–#10 `200` within 12s, #11 `429` at 12.1s. The 429 bubble is proven by the widget tests (the Production code is still PR 5 until merge). Checkpoint done
- 2026-12-11 · /sdlc:test gap pass · test-engineer mapped every criterion and decision; 4 gaps closed: with an error bubble in the middle the window sends exactly 20 (filter before trimming), the 429 bubble uses the error style, "keeps the last 20" checks the exact messages (m4–m23), exactly 20 messages reach Claude through the route. Mutation check: trimming before filtering → the new widget test failed; code restored, `git diff` clean
- 2026-12-11 · /sdlc:test GREEN · `npm run check` → lint clean, typecheck ok, prettier ok, 9 files / 211 tests passed
- 2026-12-11 · review #2 RED/GREEN · "a long Hebrew conversation within every limit is accepted" (19 messages, ~23,000 characters, ~46,000 bytes, real Content-Length) failed with 400 → `MAX_BODY_BYTES = 3 * MAX_BODY_LENGTH` for the header, the character check unchanged → pass. Mutation check: header back to the character limit → the test failed; code restored
- 2026-12-11 · review #1 RED/GREEN · the params test expects a second cache mark on `system` → failed → `system: [{ type: "text", text, cache_control }]` → pass; typecheck ok
- 2026-12-11 · review #3/#4 · docs: the Console cap is the real ceiling (rotating IPs); new `lastMessages` test for a cut inside a run of visitor messages → pass
- 2026-12-11 · review GREEN · `npm run check` → lint clean, typecheck ok, prettier ok, 9 files / 213 tests passed
- 2026-12-11 · review #1 real check (approved) · temporary script (outside the repo, deleted; prints only counts), same request shape as `claude.ts` (cache mark on `system` + top-level), two calls with **different** questions → call 1: cache_write 1552, cache_read 0; call 2: cache_write 11, cache_read 1542. The instructions are read from the cache even when the conversation differs (after a trim, or another visitor)
- 2026-12-11 · /sdlc:code-simplify · start green: `npx vitest run` → 213 passed. The branch's code diff is small (constants, `lastMessages`, one 429 check, two cache marks); a shared constant for the two `{ type: "ephemeral" }` was declined (adds a jump, saves nothing). Nothing to simplify; no code changed
- 2026-12-11 09:13 · /sdlc:pr gate G4 · `npm run check` → lint clean, typecheck ok, prettier ok, 9 files / 213 tests passed
