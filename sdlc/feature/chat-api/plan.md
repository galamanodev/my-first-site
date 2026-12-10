# Plan: Chat API with a mock reply (PR 3 of the chatbot plan)

Spec: [spec.md](spec.md)

## Approach

- **Route Handler חדש, `app/api/chat/route.ts`**, עם `export async function POST(request: Request)` שמחזיר `Response.json(...)` (לפי `node_modules/next/dist/docs/01-app/03-api-reference/03-file-conventions/route.md`). `POST` לא נשמר במטמון, אז אין צורך בהגדרות cache.
- **הבדיקה של הבקשה בפונקציה טהורה נפרדת**, `app/lib/chat.ts`: `parseChatRequest(body)` מחזירה את השאלה המנוקה או קוד שגיאה (`invalid_request` / `too_long`), ו-`MAX_MESSAGE_LENGTH = 500`. כמו `app/lib/guess.ts` במשחק: לוגיקה בלי React ובלי HTTP, קלה לבדיקה. אותו קבוע משמש גם את `maxLength` בשדה, כך שאין שני מספרים שיכולים להתפצל.
- **`ChatWidget`**:
  - `Message` מקבל `id` (`crypto.randomUUID()`) ו-`kind?: "error"` לבועות שגיאה. `key={message.id}`.
  - state חדש: `isWaiting` (בועת `…`, Send מושבת).
  - `handleSubmit` הופך ל-`async`: מוסיף את הודעת המבקר, שולח `fetch("/api/chat", { method: "POST", ... })` עם `messages` בלי הודעת הפתיחה ובלי שגיאות (רק `{ role, text }`), ומוסיף את התשובה או את בועת השגיאה בעדכון פונקציונלי (`setMessages((prev) => ...)`, ממצא 3 מ-PR 2).
  - `AbortController` ב-`useRef`; `close()` קורא ל-`abort()`. בקשה שבוטלה לא מציגה שגיאה.
  - בועת `…`: נוצרת מ-`isWaiting`, לא נשמרת ב-`messages`; לקורא מסך יש טקסט `sr-only`.
- **בדיקות:**
  - `app/lib/chat.test.ts`: כל מקרי הבדיקה של הבקשה.
  - `app/api/chat/route.test.ts`: קוראת ישירות ל-`POST` עם `new Request(...)` ובודקת סטטוס וגוף; `// @vitest-environment node` כי זה קוד שרת.
  - `app/components/ChatWidget.test.tsx`: `fetch` מוחלף במוק (`vi.stubGlobal`) שמחזיר תשובה, שגיאה, או Promise שלא נגמר (כדי לבדוק את ההמתנה). בדיקות PR 2 שבודקות תשובה עוברות ל-`findBy...` / `waitFor` כי התשובה כבר לא מיידית.

## Tasks

### Task 1: השרת — `POST /api/chat` עם בדיקת הבקשה ותשובה מדומה

- Acceptance criteria: spec #2, #3, #4 (וחיתוך רווחים בשרת מטבלת ההחלטות).
- Test that proves it: `chat.test.ts` — "accepts a valid conversation and returns the trimmed question"; "rejects …" לכל מקרה ב-#3 (לא JSON / בלי `messages` / לא רשימה / ריקה / `role` או `text` לא תקינים / אחרונה לא של `user` / טקסט ריק או רווחים); "rejects a last message over 500 characters as too_long"; "accepts exactly 500 characters". `route.test.ts` — "returns 200 with the echo reply"; "returns 400 invalid_request for a body that isn't JSON"; "returns 400 too_long".
- Files: `app/lib/chat.ts`, `app/lib/chat.test.ts`, `app/api/chat/route.ts`, `app/api/chat/route.test.ts`

### Task 2: החלון שולח לשרת, מציג `…` ואז את התשובה

- Acceptance criteria: spec #1, #5, #6, #7, #8, #12; בדיקות PR 2 מותאמות (#13).
- Test that proves it: "sends the conversation without the welcome message"; "shows the server's reply in place of the dots"; "shows only … while waiting, with a screen-reader label"; "Send and Enter are blocked while waiting, typing is allowed"; "sending opens again after the reply"; "the input is limited to 500 characters"; "each message has a unique id used as its key" (דרך התנהגות: שתי הודעות זהות נשארות שתיים).
- Files: `app/components/ChatWidget.tsx`, `app/components/ChatWidget.test.tsx`

### Task 3: שגיאות — בועת שגיאה, ולא נשלחת בהמשך

- Acceptance criteria: spec #9, #10.
- Test that proves it: "a server error shows the generic error bubble"; "a network failure shows the generic error bubble"; "400 too_long shows the too-long message"; "after an error the visitor's message stays and sending opens again"; "error bubbles are not sent in the next request".
- Files: `app/components/ChatWidget.tsx`, `app/components/ChatWidget.test.tsx`

### Task 4: סגירה בזמן המתנה מבטלת את הבקשה

- Acceptance criteria: spec #11.
- Test that proves it: "closing while waiting aborts the request" (ה-`signal` שהועבר ל-`fetch` מסומן `aborted`); "a reply that arrives after closing is not shown"; "an aborted request shows no error"; "after reopening, sending is open".
- Files: `app/components/ChatWidget.tsx`, `app/components/ChatWidget.test.tsx`

### Checkpoint: אחרי משימות 1–4

- `npm run check` עובר.
- `npm run dev` במחשב: שליחה ותשובה מהשרת; ב-DevTools → Network → "Slow 3G": רואים `…`, Send מושבת, סגירה באמצע מבטלת (הבקשה מסומנת canceled ב-Network); שאלה של 500 תווים לא נותנת להקליד יותר.
- שורת PR 3 ב-`docs/chatbot.md` מסומנת ✅ (`docs/chatbot.md`).

## Risks

- **בדיקות PR 2 נשברות כשהתשובה הופכת ל-async.** כל בדיקה שבודקת את התשובה הקבועה תצטרך מוק ל-`fetch` ו-`findBy`. נתקן אותן ב-Task 2, באותו קומיט, ונוודא שמספר הבדיקות לא יורד בלי סיבה.
- **אזהרות `act(...)` / עדכוני state אחרי שהבדיקה נגמרה.** Promise של `fetch` שנפתר אחרי `cleanup`. פתרון: לחכות לתוצאה (`findBy`) בכל בדיקה, ולבטל בקשות ב-unmount.
- **`AbortError` מוצג כשגיאה.** `fetch` שבוטל זורק שגיאה; בלי בדיקה מפורשת תופיע בועת שגיאה אחרי סגירה. מכוסה ב-"an aborted request shows no error".
- **תשובה מאוחרת אחרי סגירה ופתיחה מחדש.** גם אם ה-abort מאחר, אסור שתשובה ישנה תיכנס לשיחה החדשה. מכוסה ב-"a reply that arrives after closing is not shown".
- **`crypto.randomUUID`** דורש הקשר מאובטח (https או localhost) — Vercel ו-`npm run dev` מכוסים. בבדיקות (jsdom 31 על Node 24) הוא קיים; אם לא, ניפול מוקדם עם שגיאה ברורה.
- **בדיקות הנתיב ב-jsdom.** קוד שרת צריך את ה-`Request`/`Response` של Node; לכן `// @vitest-environment node` בראש `route.test.ts`.
- **`maxLength` לא מגן על השרת.** זו רק נוחות; ההגנה האמיתית היא `too_long` בשרת, שנבדק ב-Task 1.

## SDLC command coverage

- [x] /sdlc:spec: approved 2026-12-10 after 7 questions
- [x] /sdlc:plan: 4 tasks + checkpoint
- [x] /sdlc:build: all 4 tasks done
- [x] /sdlc:test: 13 criteria + decisions mapped; 3 weak spots and 4 gaps closed with 7 tests (incl. the late-reply race); 2 key tests proven by mutation; Slow 3G manual
- [x] /sdlc:review: 8 findings (0 critical, 3 important): 6 fixed, 2 won't fix here (PR 4 spec: untrusted history; PR 5 plan: askServer for streaming); spec amended with size limits (criteria 13–14, npm check is now 15)
- [x] /sdlc:code-simplify: 2 refactors, no behavior change (trim messages once in parseChatRequest; build the error bubble in one place in askServer)

## Test evidence

- 2026-12-10 · task 1 RED · `npx vitest run app/lib/chat.test.ts app/api/chat/route.test.ts` → 2 files failed: cannot resolve `./chat` / `./route` (expected, not written yet)
- 2026-12-10 · task 1 GREEN · `npm run check` → lint clean, typecheck ok, prettier ok, 6 files / 78 tests passed (24 new: 20 in `chat.test.ts`, 4 in `route.test.ts`)
- 2026-12-10 · task 2 RED · `npx vitest run app/components/ChatWidget.test.tsx` (fetch mocked) → 17 failed (expected: the window still answered locally, no fetch, no `…`, no `maxLength`), 17 passed
- 2026-12-10 · task 2 GREEN · `npm run check` → lint clean, typecheck ok, prettier ok, 6 files / 85 tests passed. PR 2 tests that check a reply now wait for it (`findBy`); the PR 2 "5000-character message" test became "a 500-character message is shown in full" (the limit is new in this PR). Message ids are checked by behavior only ("the same message twice stays two separate messages"); the key itself is not observable in the DOM.
- Task 2 fix in the test itself: "the same message twice" first waited for 5 list items, which the `…` bubble satisfied; it now waits for the `…` to disappear.
- 2026-12-10 · task 3 RED · `npx vitest run app/components/ChatWidget.test.tsx` → 7 failed (expected: no error handling), plus an "Unhandled Rejection" from the network-failure test (the uncaught fetch error the task fixes), 34 passed
- 2026-12-10 · task 3 GREEN · `npm run check` → lint clean, typecheck ok, prettier ok, 6 files / 92 tests passed (7 new), no unhandled errors. A response that isn't JSON (e.g. an HTML 500 page) also falls into the generic error, through the same `catch`.
- 2026-12-10 · task 4 RED · `npx vitest run app/components/ChatWidget.test.tsx` → 6 failed (expected: no abort; after closing and reopening the `…` bubble stayed and a late reply could land in the new conversation), 41 passed
- 2026-12-10 · task 4 GREEN · `npm run check` → lint clean, typecheck ok, prettier ok, 6 files / 98 tests passed (6 new), no unhandled errors
- 2026-12-10 · checkpoint (Claude) · `npm run dev`, real requests with `curl` to `/api/chat`: valid → 200 echo reply (trimmed); body `nope` → 400 invalid_request; `{"messages":[]}` → 400 invalid_request; 501 characters → 400 too_long; GET → 405. In the browser: typed a question and pressed the real Enter key → `POST /api/chat` 200, reply shown, input `maxLength` 500. `npm run check` → 6 files / 98 tests passed
- 2026-12-10 · checkpoint (Gal) · manual check on the Vercel preview of e436622 with DevTools "Slow 3G": echo reply, `…` bubble with Send disabled, Escape while waiting cancels the request (canceled in Network) and reopening shows only the welcome → passed
- 2026-12-10 · /sdlc:test · test-engineer gap pass: gaps = Content-Type header, late reply from a closed conversation ending the new one's wait (race, no bug but untested), unmount abort, exactly-500 at the route, too_long bubble left out of history; weak = message ids (duplicate keys only warn), error style, invalid_request. Added 7 tests; all pass on the existing code (no bug found)
- 2026-12-10 · /sdlc:test mutation check · guard changed to `requestRef.current?.signal.aborted` → 3 failed (incl. the new race test); key changed to `message.text` → 1 failed (the new duplicate-key test); code restored, `git diff` clean for `ChatWidget.tsx`
- 2026-12-10 · /sdlc:test GREEN · `npm run check` → lint clean, typecheck ok, prettier ok, 6 files / 105 tests passed
- 2026-12-10 · /sdlc:review fixes · spec amended first (size limits); then one commit per finding (1, 3, 4, 6, 7); RED first for 1 (5 failed), 3 (2 failed), 4 (1 failed: a 200 without `reply` showed an empty bubble) and 7 (6 failed); 6 is a refactor covered by the Escape tests. Final `npm run check` → lint clean, typecheck ok, prettier ok, 6 files / 113 tests passed
- 2026-12-10 · /sdlc:code-simplify · start green (113 passed); after each change `npm run check` → lint clean, typecheck ok, prettier ok, 6 files / 113 tests passed; no test edited
- 2026-12-10 · /sdlc:pr gates · `npm run check` → lint clean, typecheck ok, prettier ok, 6 files / 113 tests passed; `git diff --stat origin/main...HEAD` → only `app/lib/chat*`, `app/api/chat/*`, `ChatWidget*`, `docs/chatbot.md` and `sdlc/feature/chat-api/*`
