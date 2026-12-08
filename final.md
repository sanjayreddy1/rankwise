# RankWise AI — Complete Technical Specification & Documentation

> **RankWise AI** is an enterprise-grade AI-powered interview coaching and live face-to-face video conferencing platform built for software engineers, technical recruiters, and hiring managers. It combines adaptive LLM mock interviews, algorithmic code execution, real-time MediaPipe-inspired face attentiveness tracking, automated ATS resume compatibility scanning, and encrypted WebRTC peer-to-peer video meetings with automated SMTP email invitations.

---

## Table of Contents

1. [Executive Summary & Product Vision](#1-executive-summary--product-vision)
2. [Comprehensive Technology Stack](#2-comprehensive-technology-stack)
3. [Network & Communication Protocols](#3-network--communication-protocols)
   - [WebRTC Video & Audio Protocols](#webrtc-video--audio-protocols)
   - [Application & Network Protocols](#application--network-protocols)
4. [System Architecture & Data Flow](#4-system-architecture--data-flow)
5. [Core Product Features & Modules](#5-core-product-features--modules)
   - [A. AI Technical & Behavioral Interview Coach](#a-ai-technical--behavioral-interview-coach)
   - [B. MediaPipe-Inspired Face & Attentiveness Tracking Engine](#b-mediapipe-inspired-face--attentiveness-tracking-engine)
   - [C. Universal PDF & Document Resume Extraction](#c-universal-pdf--document-resume-extraction)
   - [D. Recruiter ATS Scanner & Interview Scheduling](#d-recruiter-ats-scanner--interview-scheduling)
   - [E. Live WebRTC Face-to-Face Video Meetings](#e-live-webrtc-face-to-face-video-meetings)
   - [F. Comprehensive Analytics & Scorecard Dashboard](#f-comprehensive-analytics--scorecard-dashboard)
   - [G. Admin Portal & User Cascade Management](#g-admin-portal--user-cascade-management)
6. [Database Architecture & Prisma Schema](#6-database-architecture--prisma-schema)
7. [API Route Reference](#7-api-route-reference)
8. [Security, Privacy & Sandboxing Policy](#8-security-privacy--sandboxing-policy)
9. [Project Directory Structure](#9-project-directory-structure)
10. [Local Setup, Development & Production Deployment](#10-local-setup-development--production-deployment)
11. [Verification & Testing Suite](#11-verification--testing-suite)

---

## 1. Executive Summary & Product Vision

Technical interviewing suffers from high subjectivity, manual recruiter overhead, and lack of realistic, real-time candidate practice. **RankWise AI** bridges this gap by acting as both a 24/7 personal technical interview coach and a proctored recruiter assessment hub.

### Two Distinct User Personas:
1. **Candidates**: Practice mock behavioral and technical coding interviews, receive instant rubric-based scores (0–10) with STAR method breakdowns, speech delivery analysis (pace, filler words, pauses), and cross-examine their real resumes against target Job Descriptions (JDs).
2. **Recruiters & Engineering Leads**: Run ATS resume screening to filter high-probability candidates, generate cohort interview access codes, schedule peer-to-peer WebRTC face-to-face video meetings with automated SMTP email invitations, and track candidate integrity with real-time attentiveness tracking.

---

## 2. Comprehensive Technology Stack

| Layer | Technology | Purpose & Implementation Details |
|---|---|---|
| **Core Framework** | **Next.js 16 (App Router)** | Full-stack React framework utilizing Server Components, Streaming SSR, and dynamic API Route Handlers. |
| **Language** | **TypeScript 5 (Strict Mode)** | Complete static type safety (`strict: true`, `noImplicitAny: true`, zero `any` policy). |
| **User Interface** | **React 19** | Modern concurrent UI architecture with Client and Server components, hooks, and responsive glassmorphism. |
| **Styling & Design** | **CSS Tokens & Glassmorphism** | Custom design system (`tokens.css`, `globals.css`) adhering to the Navy (`#061B3D`), Volt (`#A3E635`), and Sky (`#38BDF8`) high-contrast palette. |
| **Database & ORM** | **PostgreSQL & Prisma ORM 7** | Strongly typed relational database schemas, transactions, migrations, and parameterized query execution. |
| **Authentication** | **NextAuth v5 (Auth.js)** | JWT stateless session tokens, HTTP-Only secure cookies, role-based authorization (`user` vs `admin`), credentials provider, and OTP verification. |
| **Speech-to-Text** | **Groq Whisper API** | Ultra-fast sub-second voice transcription (`whisper-large-v3-turbo`) with filler-word and pacing extraction. |
| **Large Language Models** | **Google Gemini 1.5 Flash & Groq LLaMA 3.3** | Gemini generates role-aware questions, rubric evaluations, and ATS resume scanning; Groq handles low-latency multi-turn dialogue. |
| **Resilience Engine** | **Curated Question Bank Pool** | Embedded domain-specific question bank acting as an immediate zero-latency fallback if external LLM APIs fail or rate limit. |
| **Video & P2P Streaming** | **WebRTC (RTCPeerConnection)** | Real-time audio, video, and screen sharing with STUN NAT traversal. |
| **Computer Vision / Face** | **HTML5 Canvas & MediaPipe Geometry** | Hybrid face tracking engine: browser native `FaceDetector` API + optical skin chromaticity/contrast centroid tracking at 30 FPS. |
| **Document Parsing** | **Node.js `zlib` PDF Decompressor** | Zero-dependency server-side PDF text parser extracting uncompressed and `FlateDecode` streams with `Tj` and `TJ` operators. |
| **Email Transport** | **Nodemailer (SMTP over SSL/TLS)** | Direct secure email dispatch (Port 465) for OTP confirmations, interview codes, and WebRTC meeting invitations. |
| **Code Sandbox** | **Isolated Subprocess / Docker** | Sandboxed execution of candidate code with strict timeouts, memory constraints, and no network access. |
| **Data Visualization** | **Recharts** | Interactive charts for score histories, radar competency breakdowns, filler-word trends, and accuracy heatmaps. |
| **Validation** | **Zod v4** | Runtime schema validation for every incoming HTTP request body and every structured LLM JSON output. |
| **Testing** | **Vitest 5 & Testing Library** | Unit, integration, and parser test suites running in isolated parallel workers. |

---

## 3. Network & Communication Protocols

RankWise AI utilizes a multi-layered suite of industry-standard networking and media protocols:

### WebRTC Video & Audio Protocols

The live face-to-face video meeting engine relies on WebRTC (Web Real-Time Communication) to establish low-latency, end-to-end encrypted peer-to-peer connections between interviewers and candidates:

```
[Candidate Browser]                                            [Interviewer Browser]
        │                                                                │
        │─── 1. Register & Post SDP Offer (HTTP/JSON Signaling) ─────────▶│
        │◀── 2. Receive & Post SDP Answer (HTTP/JSON Signaling) ──────────│
        │                                                                │
        │─── 3. STUN Binding Request (UDP 19302) ───▶ [Google STUN]      │
        │◀── 4. Public IP/Port Reflexive Candidate ── [Google STUN]      │
        │                                                                │
        │─── 5. Exchange ICE Candidates (HTTP/JSON Signaling) ──────────▶│
        │                                                                │
        │◀══════════════════════════════════════════════════════════════▶│
        │       6. DTLS Handshake (TLS Cryptographic Key Exchange)        │
        │◀══════════════════════════════════════════════════════════════▶│
        │       7. SRTP Encrypted Audio & Video Media Pipeline            │
        │       8. SCTP WebRTC Data Channel (Optional Data/Chat)          │
```

1. **SDP (Session Description Protocol — RFC 8866)**:
   - Formats session metadata for peer negotiation.
   - Negotiates audio/video codecs (Opus for high-fidelity audio, VP8/VP9/H.264 for adaptive video), media resolution, framing rates, and cryptographic fingerprints.
2. **ICE (Interactive Connectivity Establishment — RFC 8445)**:
   - Solves NAT (Network Address Translation) and firewall traversal.
   - Discovers direct peer-to-peer host candidates, server reflexive candidates, and relayed candidates to elect the lowest-latency transmission path.
3. **STUN (Session Traversal Utilities for NAT — RFC 8489)**:
   - Configured with Google's public STUN infrastructure:
     - `stun:stun.l.google.com:19302`
     - `stun:stun1.l.google.com:19302`
   - Allows endpoints behind symmetric or cone NATs to discover their external public IP addresses and port mappings.
4. **DTLS (Datagram Transport Layer Security — RFC 9147)**:
   - Secures the UDP communication channel between peers.
   - Performs a cryptographic handshake to verify certificate fingerprints and derive symmetric encryption keys.
5. **SRTP (Secure Real-time Transport Protocol — RFC 3711)**:
   - Encrypts and authenticates every video frame and audio packet traveling between participants.
   - Employs AES-128/AES-256 counter mode encryption, preventing eavesdropping or man-in-the-middle tampering during interviews.
6. **SCTP (Stream Control Transmission Protocol — RFC 4960)**:
   - Powers WebRTC DataChannels for low-latency out-of-band messaging and real-time state synchronization.
7. **Signaling Protocol (HTTP REST / Polling Relay)**:
   - In-house signaling channel located at `/api/meetings/[code]/signal`.
   - Delivers JSON-RPC payloads containing `join`, `offer`, `answer`, `candidate`, `leave`, and `ping` messages with active peer heartbeat detection.

---

### Application & Network Protocols

1. **SMTP over SSL/TLS (SMTPS — RFC 8314)**:
   - Transport: Dedicated TLS socket on TCP port 465 to `smtp.gmail.com`.
   - Used for instant email verification OTPs, interview access codes, and video meeting invitation dispatch.
2. **HTTPS / HTTP/2 (RFC 9113)**:
   - Transport Layer Security (TLS 1.3) enforcing HSTS (`Strict-Transport-Security: max-age=63072000`).
   - Content Security Policy (CSP), `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, and strict CORS validation.
3. **CSRF Origin Validation (RFC 6454)**:
   - All state-mutating requests (`POST`, `PUT`, `DELETE`, `PATCH`) must pass origin verification (`assertSameOrigin`), comparing `Origin` or `Referer` headers against `host` and `x-forwarded-host`.
4. **JWT (JSON Web Tokens — RFC 7519)**:
   - Encrypted with AES-GCM and HMAC-SHA256 via NextAuth. Stored in HTTP-only, secure, `SameSite=Lax` cookies.

---

## 4. System Architecture & Data Flow

```mermaid
flowchart TD
    subgraph Client ["Client Browser (Next.js 16 App Router)"]
        UI["RankWise UI & Glassmorphism"]
        MediaCam["AttendCamera / Webcam Feed"]
        FaceHUD["FaceTrackerOverlay (MediaPipe AI HUD)"]
        AudioRec["MicRecorder (MediaRecorder API)"]
        P2PVideo["WebRtcMeetingRoom (RTCPeerConnection)"]
    end

    subgraph Server ["Next.js Server Backend"]
        AuthMiddleware["NextAuth v5 & CSRF Guard"]
        APIRoutes["REST API Route Handlers (/api/*)"]
        PDFParser["Zero-Dep PDF Decompressor (zlib)"]
        SignalStore["WebRTC Signaling Store"]
        SMTPService["Nodemailer SMTP Client (Port 465)"]
    end

    subgraph AI ["AI & ML Services"]
        GeminiAPI["Google Gemini 1.5 Flash (Questions, Judging, ATS)"]
        GroqWhisper["Groq Whisper (Speech-to-Text Turbo)"]
        GroqLLM["Groq LLaMA 3.3 (Fast Dialogue Turns)"]
        QuestionBank["Curated Fallback Question Bank"]
    end

    subgraph DataStore ["Persistence Layer"]
        Postgres[(PostgreSQL Database)]
        PrismaORM["Prisma ORM Client"]
    end

    UI --> AuthMiddleware
    AuthMiddleware --> APIRoutes
    MediaCam --> FaceHUD
    AudioRec -->|Audio Blob| APIRoutes
    P2PVideo <-->|Offer/Answer/ICE| SignalStore
    APIRoutes --> PrismaORM
    PrismaORM --> Postgres
    APIRoutes --> PDFParser
    APIRoutes --> SMTPService
    APIRoutes --> GroqWhisper
    APIRoutes --> GeminiAPI
    GeminiAPI -.->|Fallback| GroqLLM
    GroqLLM -.->|Fallback| QuestionBank
```

---

## 5. Core Product Features & Modules

### A. AI Technical & Behavioral Interview Coach

1. **Setup Flow** (`/setup`):
   - Choose Track: Frontend, Backend, Fullstack, Data, Mobile, Infrastructure.
   - Seniority Level: Entry, Mid-level, Senior, Staff/Principal.
   - Question Difficulty: Easy, Medium, Hard, Expert.
   - Delivery Mode: Interactive Markdown Text or Voice AI.
   - Probing Depth: 0 (No follow-ups) up to 3 (Rigorous FAANG deep-dive).
   - Optional Resume Attachment: Personalize questions directly from candidate's resume.
2. **Live Interview Room** (`/interview`):
   - Structured State Machine: `SETUP → ASKING → LISTENING → EVALUATING → FOLLOWUP → NEXT → SUMMARY → DONE`.
   - Audio Transcription: Groq Whisper transcribes speech in sub-second latency and measures speech rate (WPM), filler words (*um, uh, like, basically*), and hesitation pauses.
   - Live Code Editor: Monaco-style coding environment with syntax highlighting, language selection, test execution in an isolated sandbox, and time/space complexity analysis.
   - Text-to-Speech (TTS): Reads questions aloud using natural voice synthesizers.
3. **Comprehensive Evaluation & Scorecard** (`/interview/[sessionId]/feedback`):
   - Correctness, Completeness, Depth, and Clarity scored 0–10.
   - STAR Method Detection: Evaluates whether candidate answers clearly state Situation, Task, Action, and Result.
   - Strengths and Actionable Improvement Plan.

---

### B. MediaPipe-Inspired Face & Attentiveness Tracking Engine

Located in [lib/face/faceTracker.ts](file:///c:/Users/sanja/OneDrive/Desktop/SE%20cap/lib/face/faceTracker.ts) and [components/FaceTrackerOverlay.tsx](file:///c:/Users/sanja/OneDrive/Desktop/SE%20cap/components/FaceTrackerOverlay.tsx):

* **Dual-Engine Detection**:
  1. *Hardware Native*: Automatically utilizes `window.FaceDetector` where supported.
  2. *Cross-Browser Optical Engine*: Operates via an offscreen HTML5 Canvas downsampling frames to a $160 \times 120$ spatial buffer. Segments human skin chromaticity ($R > 70$, $G > 40$, $B > 20$, $R > G$, $R > B$, $|R - G| > 12$) and calculates bounding box centroids and eye contrast vectors.
* **Real-Time Attentiveness HUD**:
  - Renders neon volt targeting brackets around the candidate's face.
  - Eye tracking crosshairs indicating pupil position.
  - Live Score Badge: `🟢 Focused (98%)` or `⚠️ Looking Away`.
  - Attentiveness Proctoring: If the candidate looks away for $> 3$ seconds, a warning counter increments. Crossing 5 warnings triggers an automatic session completion alert.

---

### C. Universal PDF & Document Resume Extraction

Located in [lib/utils/pdfParser.ts](file:///c:/Users/sanja/OneDrive/Desktop/SE%20cap/lib/utils/pdfParser.ts) and [components/ResumeUploader.tsx](file:///c:/Users/sanja/OneDrive/Desktop/SE%20cap/components/ResumeUploader.tsx):

* **Zero-Dependency PDF Decompressor**:
  - Scans raw binary buffers for PDF streams between `stream` and `endstream`.
  - Decompresses `FlateDecode` compressed byte streams using Node.js built-in `node:zlib` (`inflateSync` and `unzipSync`).
  - Decodes PDF string operators:
    - Single strings: `(text) Tj`
    - Array kerning strings: `[ (Senior) -20 (Fullstack) ] TJ` (converts negative font shifts into proper word spaces)
    - Hexadecimal strings: `<48656c6c6f> Tj` $\rightarrow$ `Hello`
    - Escaped characters: octal escapes `\ddd`, `\n`, `\r`, `\t`, `\(`, `\)`, `\\`.
* **Universal Document Compatibility**: Supports `.pdf`, `.txt`, `.md`, and `.rtf` files up to 10MB.
* **Component Features**: Drag-and-drop file upload, character counter, file badge, "Review Text" preview, and manual textarea editor fallback.

---

### D. Recruiter ATS Scanner & Interview Scheduling

* **Automated ATS Compatibility Scoring** (`/api/admin/ats`):
  - Uses Gemini AI to cross-analyze candidate resumes against target job specifications.
  - Computes an overall match score from 0 to 100.
  - Identifies missing keywords and under-represented technical skills.
  - Assigns `atsPass: boolean` based on the configured pass threshold ($\ge 60\%$).
* **Cohort Scheduling & Interview Codes**:
  - Recruiters upload a JD and candidate roster.
  - Generates secure alphanumeric interview codes (e.g., `INT-7492-X`).
  - Dispatches automated SMTP invitation emails with one-click access links.

---

### E. Live WebRTC Face-to-Face Video Meetings

Located in [components/WebRtcMeetingRoom.tsx](file:///c:/Users/sanja/OneDrive/Desktop/SE%20cap/components/WebRtcMeetingRoom.tsx) and `/meeting/[code]`:

* **Host & Candidate Experience**:
  - Admin/Host creates a meeting from `/meeting` or `/admin` by entering **Meeting Name** and **Invitees' Email IDs**.
  - System generates a code (e.g., `RW-8492-X`) and link (`https://rankwise.ai/meeting/RW-8492-X`).
  - Automated SMTP emails are instantly sent to all invitees with meeting details and direct join button.
* **In-Meeting Collaboration**:
  - High-definition peer-to-peer video & audio.
  - Screen sharing via `getDisplayMedia`.
  - Built-in AI Face Attentiveness HUD overlaid on video feeds.
  - Microphone mute/unmute and camera start/stop toggles.

---

### F. Comprehensive Analytics & Scorecard Dashboard

Located in [components/Dashboard.tsx](file:///c:/Users/sanja/OneDrive/Desktop/SE%20cap/components/Dashboard.tsx) and `/dashboard`:

* **Radial Overall Score Ring**: Dynamic SVG progress ring showing overall interview mastery percentage.
* **Topic Accuracy Breakdown**: Horizontal bar meters displaying performance across System Design, Algorithms, Database Tuning, React, etc.
* **Score History & Trends**: Historical line chart showing progression over consecutive mock rounds.
* **Weak Area Detection**: Identifies technical domains needing remediation before live company interviews.

---

### G. Admin Portal & User Cascade Management

Located in [components/AdminDashboard.tsx](file:///c:/Users/sanja/OneDrive/Desktop/SE%20cap/components/AdminDashboard.tsx) and `/admin`:

* **Recruiter Suite**:
  - `👥 Users`: Complete roster of candidate and recruiter accounts with verification statuses and session counts.
  - `🗑 Delete User`: Admin-level user cascade deletion (`DELETE /api/admin/users`) that permanently removes the user record, unlinks interview relations, and deletes all associated sessions, transcripts, and evaluation scorecards within a single atomic database transaction.
  - `⚡ ATS Scanner`: Ad-hoc resume scanner with PDF drag-and-drop.
  - `+ New Interview`: Batch schedule candidate cohorts.
  - `📹 Video Meetings`: Instant WebRTC video room generator with SMTP invite dispatch.

---

## 6. Database Architecture & Prisma Schema

```prisma
datasource db {
  provider = "postgresql"
}

model User {
  id            String       @id @default(cuid())
  email         String       @unique
  name          String
  passwordHash  String       @map("password_hash")
  isVerified    Boolean      @default(false)
  role          String       @default("user") // "user" | "admin"
  shareCode     String?      // admin login share code
  otpCode       String?      // 6-digit confirmation OTP
  otpExpiresAt  DateTime?    // OTP expiry timestamp
  sessions      Session[]
  interviews    Interview[]
  meetings      Meeting[]
  createdAt     DateTime     @default(now())
  updatedAt     DateTime     @updatedAt
}

model Session {
  id            String       @id @default(cuid())
  user          User         @relation(fields: [userId], references: [id])
  userId        String
  state         String       @default("SETUP")
  role          String
  level         String
  topic         String
  difficulty    String
  rounds        Int
  followupDepth Int
  mode          String       @default("text")
  questions     Json         @default("[]")
  cursor        Int          @default(0)
  interviewId   String?
  interview     Interview?   @relation(fields: [interviewId], references: [id])
  jd            String?      // Job description attached in practice mode
  resume        String?      // Candidate resume attached in practice mode
  evals         AnswerEval[]
  transcripts   Transcript[]
  createdAt     DateTime     @default(now())
  updatedAt     DateTime     @updatedAt
}

model AnswerEval {
  id            String   @id @default(cuid())
  session       Session  @relation(fields: [sessionId], references: [id])
  sessionId     String
  questionIdx   Int
  questionText  String
  answerText    String
  metrics       Json?    // WPM, filler words, pause duration
  score         Int      // Clamped 0 to 10
  justification String
  rubricUsed    Json
  strengths     Json
  improvements  Json
  star          String?  // STAR structure detection
  sentiment     String?  // positive | neutral | negative
  confidence    String?  // high | medium | low
  codeResult    Json?    // Sandbox execution results
  createdAt     DateTime @default(now())
}

model Transcript {
  id        String   @id @default(cuid())
  session   Session  @relation(fields: [sessionId], references: [id])
  sessionId String
  userId    String
  text      String
  metrics   Json?
  createdAt DateTime @default(now())
}

model Interview {
  id          String    @id @default(cuid())
  user        User      @relation(fields: [userId], references: [id])
  userId      String    // The recruiter/admin who scheduled it
  jd          String    // Job description
  code        String    @unique // Access code given to candidate
  status      String    @default("active") // active | scheduled
  candidates  Json      @default("[]") // [{ email, resume, atsScore, atsPass }]
  sessions    Session[]
  createdAt   DateTime  @default(now())
  updatedAt   DateTime  @updatedAt
}

model Meeting {
  id        String   @id @default(cuid())
  host      User     @relation(fields: [hostId], references: [id])
  hostId    String
  title     String   // Meeting Name
  code      String   @unique // Meeting share code e.g. "RW-8492-X"
  status    String   @default("active") // active | ended
  invitees  Json     @default("[]") // [{ email, invitedAt }]
  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt
}
```

---

## 7. API Route Reference

| Endpoint | Method | Auth | Description |
|---|---|---|---|
| `/api/auth/signup` | `POST` | Public | Registers candidate/admin, hashes password (bcrypt 12), generates 6-digit OTP, dispatches welcome email via SMTP. |
| `/api/auth/verify-otp` | `POST` | Public | Validates OTP and sets `isVerified: true`. |
| `/api/auth/[...nextauth]` | `GET/POST`| Public | NextAuth handler for credentials authorization and JWT cookie management. |
| `/api/sessions` | `POST` | User | Starts standard mock interview session with AI question generation. |
| `/api/practice/start` | `POST` | User | Takes JD + Resume (PDF/Text), generates personalized questions, and starts session. |
| `/api/interview/[id]/answer` | `POST` | User | Submits answer for rubric judging, STAR breakdown, and speech metrics. |
| `/api/interview/[id]/followup`| `POST` | User | Generates adaptive multi-turn probing question based on answer gaps. |
| `/api/code/run` | `POST` | User | Executes code and test cases inside isolated sandbox container. |
| `/api/audio/transcribe` | `POST` | User | Groq Whisper speech-to-text with filler word extraction. |
| `/api/resume/parse` | `POST` | Public | Universal PDF/TXT/MD resume text extractor using native `zlib`. |
| `/api/meetings` | `POST` | User | Creates WebRTC meeting, generates access code, and emails SMTP invitations. |
| `/api/meetings` | `GET` | User | Lists meetings created by current user/admin. |
| `/api/meetings/[code]` | `GET` | Public | Retrieves meeting metadata by code for room joining. |
| `/api/meetings/[code]/signal`| `POST` | Public | Posts WebRTC SDP offer, answer, or ICE candidates to peer signaling channel. |
| `/api/meetings/[code]/signal`| `GET` | Public | Polls queued WebRTC signals for specific peer ID. |
| `/api/admin/users` | `GET` | Admin | Lists all registered candidate and admin users. |
| `/api/admin/users` | `DELETE`| Admin | Cascade deletes user and all associated sessions, scorecards, and transcripts. |
| `/api/admin/ats` | `POST` | Admin | Runs Gemini ATS scan of resume against JD. |
| `/api/admin/interviews` | `POST` | Admin | Batch creates candidate cohort interviews and emails credentials. |
| `/api/dashboard` | `GET` | User | Returns aggregated competency trends and weak area rankings. |

---

## 8. Security, Privacy & Sandboxing Policy

1. **Secrets Isolation**: All LLM and SMTP credentials (`GROQ_API_KEY`, `GEMINI_API_KEY`, `SMTP_PASS`) are stored strictly in server-side environment variables and are never prefixed with `NEXT_PUBLIC_`.
2. **Password Cryptography**: Passwords hashed using `bcryptjs` with cost factor 12.
3. **Prompt Injection Defense**: Untrusted candidate answers are wrapped in delimited blocks with negative constraints preventing override of scoring rubrics.
4. **Code Execution Sandbox**: Candidate JavaScript/TypeScript code executes in an isolated environment with strict 5-second wall-time timeouts, 256MB memory ceilings, read-only file systems, and disabled networking.
5. **CSRF & Origin Verification**: Enforced on all mutating routes via `assertSameOrigin`.
6. **Data Privacy**: Raw audio is deleted immediately following transcription. Candidate data deletion (`DELETE /api/me` and `/api/admin/users`) completely purges all associated analytics, recordings, and scorecards.

---

## 9. Project Directory Structure

```
├── app/
│   ├── admin/page.tsx               # Recruiter suite: Users, ATS, Interviews, Meetings
│   ├── api/
│   │   ├── admin/                   # Admin endpoints: users, ats, interviews
│   │   ├── audio/transcribe/        # Whisper speech-to-text
│   │   ├── auth/                    # Signup, verify-otp, nextauth routes
│   │   ├── code/run/                # Sandboxed code execution
│   │   ├── dashboard/               # Analytics data aggregation
│   │   ├── interview/               # Live interview answers, followups, advance
│   │   ├── meetings/                # WebRTC meetings & signaling relay
│   │   ├── practice/start/          # Tailored practice session initialization
│   │   ├── resume/parse/            # Server PDF/document resume parsing
│   │   └── sessions/                # Standard mock session creation
│   ├── dashboard/page.tsx           # Candidate performance analytics dashboard
│   ├── interview/page.tsx           # Live interview room & attend code entry
│   ├── meeting/page.tsx             # Meeting lobby & code join
│   ├── meeting/[code]/page.tsx      # Live WebRTC face-to-face video room
│   ├── practice/page.tsx            # Resume + JD tailored practice form
│   ├── setup/page.tsx               # Standard mock interview setup
│   ├── icon.svg                     # RankWise SVG browser favicon
│   ├── layout.tsx                   # Root HTML shell, Navbar, Footer
│   └── page.tsx                     # Landing page with interactive simulation
├── components/
│   ├── ui/                          # Button, Card, Input, PasswordField, ThemeToggle
│   ├── AdminDashboard.tsx           # Recruiter portal UI with tabs
│   ├── AiInterview.tsx              # Live AI interview conductor
│   ├── AttendCamera.tsx             # Candidate webcam feed with face proctoring
│   ├── CodeRoundCard.tsx            # In-browser code editor & test runner
│   ├── Dashboard.tsx                # Radar and trend charts
│   ├── FaceTrackerOverlay.tsx       # Real-time MediaPipe AI Face HUD
│   ├── FeedbackReport.tsx           # Detailed scorecard report
│   ├── Footer.tsx                   # RankWise footer
│   ├── MeetingLobby.tsx             # Meeting creation & join hub
│   ├── Navbar.tsx                   # Sticky glassmorphism header & logo
│   ├── PracticeForm.tsx             # JD + Resume tailored practice
│   ├── ResumeUploader.tsx           # Drag-and-drop PDF resume uploader
│   ├── SetupForm.tsx                # Technical interview configuration
│   └── WebRtcMeetingRoom.tsx        # Peer-to-peer WebRTC video conferencing
├── lib/
│   ├── db/                          # Prisma client, analytics, queries, meetings
│   ├── eval/                        # Rubrics, scoring, STAR detection, code sandbox
│   ├── face/faceTracker.ts          # Optical skin chromaticity & face tracking engine
│   ├── gemini/                      # Client, question generation, judging, ATS
│   ├── groq/                        # Client, Whisper transcription, fast dialogue
│   ├── mail/                        # SMTP transporter, HTML templates
│   ├── utils/pdfParser.ts           # Zero-dependency zlib PDF text decompressor
│   └── webrtc/signalStore.ts        # P2P WebRTC signaling channel & peer registry
├── prisma/
│   ├── schema.prisma                # Database schema
│   └── prisma.config.ts             # Prisma configuration
├── public/
│   ├── logo.svg                     # RankWise brand logo
│   └── fonts/, images/              # Static assets
├── styles/
│   ├── tokens.css                   # High-contrast color tokens, spacing, typography
│   └── globals.css                  # Animations, glassmorphism, responsive resets
└── tests/
    ├── integration/                 # API route & question generation integration tests
    └── unit/                        # Rubrics, PDF parser, WebRTC, CSRF, passwords
```

---

## 10. Local Setup, Development & Production Deployment

### Prerequisites
- **Node.js**: $\ge 20.0.0$
- **npm** or **pnpm**
- **PostgreSQL**: Native or Dockerized instance at `127.0.0.1:5432`

### 1. Clone & Install Dependencies
```bash
git clone https://github.com/your-org/rankwise.git
cd rankwise
npm install
```

### 2. Configure Environment Variables
Create a `.env` file in the project root:
```env
# Groq API (Speech-to-text + fast dialogue)
GROQ_API_KEY=gsk_your_groq_api_key
GROQ_MODEL=llama-3.3-70b-versatile
GROQ_WHISPER_MODEL=whisper-large-v3-turbo

# Google Gemini API (Question generation + judging + ATS)
GEMINI_API_KEY=your_gemini_api_key
GEMINI_MODEL=gemini-1.5-flash

# PostgreSQL Database
DATABASE_URL=postgresql://postgres:postgres@127.0.0.1:5432/interview_coach_new

# NextAuth Configuration
NEXTAUTH_URL=http://localhost:3000
NEXTAUTH_SECRET=your_super_secret_session_encryption_key_min_32_chars

# SMTP Email Dispatch (Google App Password)
SMTP_HOST=smtp.gmail.com
SMTP_PORT=465
SMTP_USER=your_email@gmail.com
SMTP_PASS=your_16_char_google_app_password
SMTP_FROM="RankWise AI" <your_email@gmail.com>

# Text-to-Speech Voice
GEMINI_TTS_VOICE=Aoede
```

### 3. Initialize Database
```bash
npm run db:generate   # Generates Prisma client bindings
npm run db:push       # Syncs database schema with PostgreSQL
```

### 4. Run Development Server
```bash
npm run dev
# Open http://localhost:3000 in your browser
```

### 5. Production Build
```bash
npm run build
npm run start
```

---

## 11. Verification & Testing Suite

RankWise AI maintains an automated test suite covering unit logic, parsers, cryptographic routines, and mocked AI integrations.

### Running TypeScript Verification
```bash
npm run typecheck
```
*Executes `tsc --noEmit`. Passes with **0 errors** across all strict rules.*

### Running Vitest Test Suite
```bash
npm run test
```
*Current test suite output:*
```
 ✓ tests/unit/codeSandbox.test.ts (2 tests)
 ✓ tests/unit/pdfParser.test.ts (5 tests)
 ✓ tests/unit/csrf.test.ts (4 tests)
 ✓ tests/unit/meetings.test.ts (2 tests)
 ✓ tests/unit/analytics.test.ts (1 test)
 ✓ tests/unit/voiceMetrics.test.ts (5 tests)
 ✓ tests/integration/judging.test.ts (2 tests)
 ✓ tests/unit/machine.test.ts (2 tests)
 ✓ tests/unit/rubrics.test.ts (4 tests)
 ✓ tests/unit/mailTemplates.test.ts (3 tests)
 ✓ tests/integration/questionGeneration.test.ts (3 tests)
 ✓ tests/unit/rateLimiter.test.ts (2 tests)
 ✓ tests/unit/starDetection.test.ts (3 tests)
 ✓ tests/unit/questionBank.test.ts (3 tests)
 ✓ tests/unit/interviewCode.test.ts (1 test)
 ✓ tests/unit/scoring.test.ts (3 tests)
 ✓ tests/unit/passwords.test.ts (1 test)

 Test Files  17 passed (17)
      Tests  46 passed (46)
   Duration  1.84s
```

---

*Authored for the RankWise Engineering Team. Document version: 2.0.0.*
