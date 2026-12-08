# Interview Coach — AI-Powered Interview Coach for Software Engineers

Mock interviews with instant, objective feedback on technical, coding, and
behavioral answers. Built from the spec files in this repository
([prod.md](prod.md), [rules.md](rules.md), [design.md](design.md),
[security.md](security.md)).

## Stack

| Layer                                              | Choice                                                                     |
| -------------------------------------------------- | -------------------------------------------------------------------------- |
| Language                                           | TypeScript (strict mode)                                                   |
| Framework                                          | Next.js 16 (App Router)                                                    |
| Dialogue + speech-to-text                          | Groq API (Llama, Whisper)                                                  |
| Question generation + evaluation + resume scanning | Gemini API                                                                 |
| Code execution                                     | Isolated Docker sandbox (container, no network)                            |
| Validation                                         | Zod (structured JSON outputs)                                              |
| Charts                                             | Recharts                                                                   |
| Database                                           | PostgreSQL via Prisma                                                      |
| Auth                                               | NextAuth v5 (NextAuth.js) with Prisma adapter — 2 logins: **admin + user** |
| Mail                                               | SMTP via nodemailer                                                        |

## Products & Flows (prod.md)

- **Hero** — motion-rendered scene + "Get Started" / "Create an Account".
- **User** — sign up (role: user), sign in via email/password, dashboard, practice, attendance.
- **Practice mode** — paste a JD + resume → Gemini generates questions → mock interview.
- **Attend mode** — user enters the interview code from the interviewer → joins interview (JD + resume attached by admin).
- **Admin** — admin login via share code (issued at admin signup) → creates interviews with JD + candidate emails + candidate resumes; ATS scanner via Gemini scores resumes (people who pass are scheduled); candidates get invite codes via SMTP.
- **Code Round** — run submitted code + tests in the Docker sandbox; report pass rate, complexity, style.
- **Face warnings** — during interviews, the camera + face detection (browser `FaceDetector` API) watches for the user turning away/facing another side: warnings show on screen; **6th warning completes the interview** with an alert.
- **Analytics Dashboard** — score trends, topic-wise accuracy, filler-word trend, weak areas, session history.

## Prerequisites

- Node.js ≥ 20, npm, PostgreSQL (local native postgres at `127.0.0.1:5432`, user `postgres`, database `interview_coach_new`).
- API keys: create `.env` from [`.env.example`](.env.example) — **`GROQ_API_KEY` and `GEMINI_API_KEY` are placeholders right now; fill them in when you have the keys.**

## Getting started

```bash
npm install
npm run db:generate
npm run db:push        # create the database tables locally
npm run dev            # http://localhost:3000
```

For production:

```bash
npm run build
npm run start
```

## Scripts

- `npm run dev` / `npm run build` / `npm run start`
- `npm run typecheck` — `tsc --noEmit`
- `npm run lint` — ESLint
- `npm run format` — Prettier check
- `npm run test` — Vitest (unit + integration, mocked LLM calls)
- `npm run db:generate` / `npm run db:push` — Prisma

## Architecture

```
/app            routes, pages, API handlers
/components     UI components (Card, PrimaryButton, SecondaryButton, ...)
/lib/groq       Groq client, Whisper, dialogue
/lib/gemini     Gemini client, generation, judging, resume analysis (ATS), TTS
/lib/mail       SMTP mailer
/lib/eval       rubrics, scoring, star detection, voice metrics, code sandbox
/lib/db         Prisma client and queries
/schemas        Zod schemas
/prompts        versioned prompt templates
/styles         tokens.css, globals.css
/tests          unit, integration, evaluation sets
```

## Security & compliance

See [security.md](security.md): server-side-only API keys, Zod validation on
every input and LLM output, rate limits, an isolated sandbox for submitted
code, SMTP mailing, account deletion, and HSTS/CSP headers. Rotate keys on
suspected exposure and every 90 days (rules.md §1).

Note: the `FaceDetector` browser API provides the face warnings; enable your
browser's experimental flags if it is not in your default browser.

## Email

Email templates: `lib/mail/templates.ts` (invite email with the interview
code; uses the design palette). Candidates receive invite codes by email when
an admin creates an interview (security.md). SMTP credentials come from
`.env` (`SMTP_HOST`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM`).
