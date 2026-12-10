# Review: Chat widget UI

Reviewer: `sdlc:code-reviewer` agent, fresh context, 2026-12-10. Scope: branch diff against `main`, `spec.md`, `plan.md`.

Verdict: approve with changes. No Critical findings. Lint clean, every success criterion 1–10 has a test, #11 manual.

| #   | Severity   | Where                                               | Finding                                                                                                       | Fix                                                                                                | Status |
| --- | ---------- | --------------------------------------------------- | ------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------- | ------ |
| 1   | Important  | `app/components/ChatWidget.tsx` `close()`           | Closing with X or Escape unmounts the focused element, so focus falls to `<body>`                             | Ref on the floating button; `close()` focuses it. Test: after Escape, focus is on "Open chat"      | fixed  |
| 2   | Important  | `app/components/ChatWidget.tsx` message list        | New replies are not announced to screen readers; matters more once replies arrive late (PR 3–5)               | `role="log"` on the scrolling container (implicit `aria-live="polite"`)                            | fixed  |
| 3   | Important  | `app/components/ChatWidget.tsx` `handleSubmit`      | `setMessages([...messages, …])` reads the render's value; after `await fetch` in PR 3 it can drop messages    | Functional update: `setMessages((prev) => [...prev, …])`                                           | open   |
| 4   | Suggestion | `app/components/ChatWidget.tsx` Escape effect       | `close` is used inside the effect but not in its deps; safe today, risky if `close` later reads state         | Declare `close` above the effect and add a comment why it is safe, or narrow what the effect calls | open   |
| 5   | Suggestion | `app/components/ChatWidget.tsx` floating button     | The button doesn't expose open/closed state                                                                   | `aria-expanded={isOpen}` + `aria-controls` pointing at the dialog's `id`                           | open   |
| 6   | Suggestion | `app/components/ChatWidget.tsx` dialog size         | `50vh` on phones ignores the address bar/keyboard, the input can hide behind the keyboard                     | `h-[50dvh]`; recheck on a real phone                                                               | open   |
| 7   | Suggestion | `app/components/ChatWidget.tsx` list `key`          | Index as key; fine now (list only grows), not once streaming edits the last message (PR 5)                    | Leave for now; give messages an `id` in PR 3. Optional comment                                     | open   |
| 8   | Suggestion | `app/components/ChatWidget.test.tsx` close tests    | "closes with the X button" / "closes when clicking the floating button again" duplicate the `closeWays` table | Shared `xButton()` / `floatingButton()` helpers; one set of close tests                            | open   |
| 9   | Suggestion | `app/components/ChatWidget.test.tsx` "Enter sends…" | The test submits the form; it never presses Enter                                                             | Rename to "submitting the form (Enter) sends the message"                                          | open   |

Checked, no finding: dark mode, security (text-only rendering, no network, no secrets), performance, `"use client"` leaf inside the server layout.
