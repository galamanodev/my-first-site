# Gal Amano · Personal CV Site with an AI Chat

**Live: [gal-amano.com](https://gal-amano.com)**

My personal CV site: who I am, my skills, education and projects, plus an AI chat that answers visitors' questions about me. The chat is powered by Claude and answers only from a single knowledge file, [`content/about-me.md`](content/about-me.md).

I built it during the AIDD (AI-Driven Development) workshop, working with Claude Code. Every change went through a branch, tests and a pull request.

## Tech stack

- **Next.js** (App Router), **React** and **TypeScript**
- **Tailwind CSS** for all of the design
- **Claude API** (Claude Haiku 5.5) for the chat
- **Vitest** and Testing Library for the tests
- **GitHub Actions** for CI, **Vercel** for hosting

## The AI chat

- **Streaming answers.** The reply appears word by word, rendered as Markdown.
- **One source of truth.** The system prompt holds only `about-me.md`. Anything that isn't in it, the bot says it doesn't know. It answers in the language of the question.
- **The API key stays on the server.** The browser talks only to `/api/chat`, a Next.js route handler. The key lives in an environment variable.
- **Abuse and cost limits:**
  - Rate limiting per IP with the Vercel Firewall (10 requests a minute)
  - Only the last 20 messages are sent, with a cap on message length and request size
  - Prompt caching for the knowledge file, and a hard monthly spending cap on the API account

## Quality

- Over 300 automated tests: the CV sections, the chat window, the API route and the Claude client
- `npm run check` runs lint, type checking, formatting and tests, and CI runs it plus a production build on every pull request
- The spec, plan and review for each feature are in [`sdlc/`](sdlc/), and the chat's plan is in [`docs/chatbot.md`](docs/chatbot.md)

## Project structure

```
app/
  page.tsx               the CV page
  components/cv/         the sections: Hero, About, Experience, Skills, Education, Projects, Contact
  components/ChatWidget  the chat button and window
  api/chat/route.ts      the server route that streams Claude's answer
  lib/cv.ts              all the CV text and links
  lib/claude.ts          the only file that talks to Claude
  opengraph-image.tsx    the preview image shown when the site is shared
content/about-me.md      the chat's knowledge file
public/resume.pdf        the CV
```

## Run it locally

```bash
npm install
echo "ANTHROPIC_API_KEY=your-key" > .env.local   # only needed for the chat
npm run dev                                       # http://localhost:3000
npm run check                                     # lint, types, format and tests
```

## Contact

[LinkedIn](https://www.linkedin.com/in/gal-amano/) · [gal.amano.dev@gmail.com](mailto:gal.amano.dev@gmail.com) · [Resume](https://gal-amano.com/resume.pdf)
