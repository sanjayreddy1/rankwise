# prod.md — Product Requirements

## Product
**AI-Powered Interview Coach for Software Engineers** with Mock Interviews, Answer Evaluation, and Feedback Analytics.

## Problem
Software engineering candidates lack realistic, affordable practice with instant, objective feedback on technical, coding, and behavioral answers.

## Target Users
- Freshers and students preparing for campus and entry-level roles
- Mid and senior engineers switching jobs
- Bootcamp learners and career switchers

## Tech Stack
| Layer | Choice |
|---|---|
| Language | TypeScript (strict mode) |
| Framework | Next.js (App Router) |
| Fast dialogue + speech-to-text | Groq API (Llama, Whisper) |
| Question generation + evaluation | Gemini API |
| Validation | Zod (structured JSON outputs) |
| Charts | Recharts |
| Database | PostgreSQL via Prisma |

## Core Features
1. **Setup**: choose role, experience level, topic, difficulty, rounds, follow-up depth, text or voice mode.
2. **Question Engine**: Gemini generates role-aware questions; RAG over a curated bank avoids repeats.
3. **Mock Interview**: Groq runs fast multi-turn dialogue with 1 to 3 follow-ups per question.
4. **Voice Input**: Groq Whisper transcribes answers; filler words, pace, and pauses are extracted.
5. **Evaluation**: Gemini acts as rubric-based judge (correctness, completeness, depth, clarity) scoring 0 to 10 with justification.
6. **Code Round**: sandboxed execution against test cases; report pass rate, complexity, and style.
7. **Behavioral Round**: STAR structure detection, sentiment, and confidence indicators.
8. **Feedback**: strengths, weaknesses, and a concrete improvement plan per answer and per session.
9. **Analytics Dashboard**: score trends, topic-wise accuracy, filler-word trend, weak-area ranking.

## User Flow
Sign in → Configure session → Interview (question, answer, follow-up, repeat) → Evaluation → Feedback report → Dashboard.

## Success Metrics
| Metric | Target |
|---|---|
| Word Error Rate | < 10% |
| Response latency | < 3 seconds |
| Spearman correlation with human graders | ≥ 0.7 |
| Feedback usefulness rating | ≥ 4 / 5 |
| Question relevance rating | ≥ 4 / 5 |
| Session completion rate | ≥ 80% |
| Usability (SUS) | ≥ 70 |

## Non-Goals (v1)
- Video or facial analysis
- Live human interviewer matching
- Languages other than English

## Milestones
1. Project setup, auth, database schema
2. Question generation + question bank RAG
3. Interview engine + dialogue state machine
4. Voice pipeline
5. Evaluation, code sandbox, behavioral analysis
6. Feedback + analytics dashboard
7. Testing, calibration against human graders, launch
