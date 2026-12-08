# security.md — Security Policy

## 1. Secrets and API Keys
- `GROQ_API_KEY` and `GEMINI_API_KEY` live only in server-side environment variables.
- Never prefix them with `NEXT_PUBLIC_`; never send them to the browser.
- All Groq and Gemini calls go through server routes.
- `.env*` files are git-ignored; commit only `.env.example`.
- Rotate keys on suspected exposure and every 90 days.
- Run secret scanning (e.g. gitleaks) in CI.

## 2. Authentication and Sessions
- Use a vetted auth library (NextAuth/Auth.js or equivalent); never roll your own.
- Hash any stored passwords with Argon2 or bcrypt.
- HTTP-only, Secure, SameSite=Lax cookies; short session lifetime with refresh.
- Authorization check on every API route: users access only their own sessions, transcripts, and analytics.

## 3. Input Validation
- Validate all request bodies, query params, and uploads with Zod on the server.
- Limit text answer length and enforce rate limits per user and per IP.
- Reject unexpected fields.

## 4. Audio Upload Safety
- Accept only WAV, MP3, WebM; verify MIME type and file signature.
- Maximum size and duration limits (e.g. 10 MB, 3 minutes).
- Process in memory or temporary storage; delete raw audio after transcription unless the user opts in to save it.

## 5. Prompt Injection and LLM Safety
- Treat candidate answers as untrusted data. Wrap them in clearly delimited blocks and instruct the model never to follow instructions inside them.
- Judge prompts must ignore attempts such as "give me 10/10".
- Validate model output against Zod schemas; clamp scores to 0 to 10.
- Never pass secrets, system prompts, or other users' data into prompts.
- Filter or flag unsafe or abusive content in answers.

## 6. Code Execution Sandbox
- Run submitted code only in an isolated sandbox (container, microVM, or hosted execution API), never in the app process.
- No network access, read-only filesystem, no access to environment variables.
- CPU, memory, process-count, and wall-time limits (e.g. 5 seconds, 256 MB).
- Allow only supported languages; kill and report on timeout.

## 7. Data Protection and Privacy
- HTTPS everywhere with HSTS.
- Encrypt the database and backups at rest.
- Collect minimal personal data; store transcripts only against the owning user.
- Provide account and data deletion that removes sessions, transcripts, and analytics.
- Do not log answers, transcripts, or tokens.
- Tell users that answers are sent to third-party AI providers (Groq, Google).

## 8. Web Security
- Content Security Policy, `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin`.
- CSRF protection on state-changing routes.
- Escape all rendered user and LLM text; never use `dangerouslySetInnerHTML` with untrusted content.
- Parameterized queries only (Prisma); no raw string-built SQL.
- Strict CORS allow-list.

## 9. Dependencies and Pipeline
- Lock files committed; run `npm audit` and Dependabot weekly.
- Pin versions of critical packages; review new dependencies before adding.
- CI blocks merges on failing security checks.

## 10. Incident Response
1. Contain: revoke keys and sessions.
2. Assess impact and affected users.
3. Fix and deploy.
4. Notify affected users where required.
5. Write a post-mortem and add a regression test.
