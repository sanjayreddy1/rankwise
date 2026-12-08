# rules.md — Engineering Rules

## 1. TypeScript
- `strict: true`. No `any`; use `unknown` and narrow.
- Every external input and every LLM output is validated with **Zod** before use.
- Share types between client and server from a single `/types` module.
- Prefer `async/await`; never leave a promise unhandled.

## 2. Project Structure
```
/app            routes, pages, API handlers
/components     UI components (Card, PrimaryButton, SecondaryButton, ...)
/lib/groq       Groq client, Whisper, dialogue
/lib/gemini     Gemini client, generation, judging
/lib/eval       rubrics, scoring, code sandbox
/lib/db         Prisma client and queries
/schemas        Zod schemas
/prompts        versioned prompt templates
/styles         tokens.css, globals.css
/tests          unit, integration, evaluation sets
```

## 3. LLM Usage
- **Groq** for low-latency turns (follow-ups, dialogue) and Whisper transcription.
- **Gemini** for question generation, rubric judging, and feedback writing.
- Prompts live in `/prompts`, are versioned, and never inline in components.
- Always request structured JSON and parse with Zod; retry once on invalid output, then fail gracefully.
- Set temperature low (0 to 0.3) for scoring, higher (0.7) for question generation.
- Every score must include a justification and the rubric criteria used.
- Set timeouts on every API call (target total response under 3 seconds for dialogue).

## 4. Interview State Machine
States: `SETUP → ASKING → LISTENING → EVALUATING → FOLLOWUP → NEXT → SUMMARY → DONE`.
- Transitions are explicit and tested; no implicit jumps.
- Follow-up depth is capped at the configured value (1 to 3).
- A question is never repeated within a session.

## 5. Code Quality
- ESLint + Prettier enforced in CI; zero warnings allowed to merge.
- Functions do one thing; keep files under 300 lines.
- Naming: `camelCase` variables, `PascalCase` components and types, `kebab-case` files.
- Commits follow Conventional Commits (`feat:`, `fix:`, `docs:`).
- Pull requests require one review and passing checks.

## 6. Testing
- Unit tests for scoring, state machine, and parsers (Vitest).
- Integration tests for API routes with mocked Groq and Gemini.
- Evaluation set: at least 50 human-graded answers to track Spearman, MAE, and Cohen's kappa.
- Minimum 80% coverage on `/lib`.

## 7. Error Handling
- Never show raw errors or stack traces to users.
- Use typed error classes; log with context (session ID, step) but no personal content.
- Provide a fallback (text mode, retry button) when voice or an API fails.

## 8. Performance
- Stream LLM responses to the UI.
- Cache generated questions and embeddings.
- Lazy-load charts and the code editor.

## 9. Accessibility
- Meet WCAG AA contrast using only the approved palette pairs (see design.md).
- All controls are keyboard-operable with visible focus.
- Provide a text transcript for every voice interaction.
- Respect `prefers-reduced-motion` for all animations.

## 10. UI Compliance
- Colors only from design tokens: `#A8D7F7`, `#061B3D`, `#F4F500`.
- Cards use the 3px rule; primary buttons are rectangular, secondary buttons are capsules (see design.md).
