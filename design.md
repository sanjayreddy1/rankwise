# design.md — Next-Gen AI Interview Coach Design System

## 1. Palette & Modern Aesthetic
The design system pairs the core high-contrast brand tokens with glassmorphism, depth, and micro-interactions.

| Token | Role | Usage |
|---|---|---|
| `--navy` (`#061B3D`) | Brand Foundation | Primary dark surface, text in light mode, brand contrast |
| `--navy-dark` (`#030D1E`) | Deep Midnight Surface | High-end dark mode canvas background |
| `--sky` (`#A8D7F7`) | Secondary & Atmospheric | Accents, badges, subtle gradients, secondary text |
| `--volt` (`#D4F400`) | Electric AI Accent | Primary CTA buttons, active state indicators, score highlights |
| `--emerald` (`#10B981`) | Pass / High Competency | High scores (≥8), low filler rates, passed test cases |
| `--rose` (`#F43F5E`) | Critical / Growth Areas | Low scores, high filler rates, attentiveness warnings |

### Glassmorphism & Depth
- **Glass cards:** `backdrop-filter: blur(16px); background: var(--card-bg);`
- **Soft ambient shadows:** `box-shadow: 0 6px 20px rgba(6, 27, 61, 0.09)` (light) / `0 8px 24px rgba(0,0,0,0.5)` (dark)
- **Radii:** Rounded corners: 8px (small), 14px (cards/inputs), 9999px (pills/badges).

## 2. Typography
- **Headings & UI:** `Inter`, -apple-system, sans-serif (800 for hero, 700 for headings, 600 for labels).
- **Code & Timers:** `JetBrains Mono`, ui-monospace, monospace.
- Fluid heading clamp sizing: `font-size: clamp(32px, 5vw, 54px)` for responsive impact.

## 3. Global Navigation & Layout
- **Navbar (`components/Navbar.tsx`):** Sticky frosted glass top bar with AI Sparkle brand icon, route links (Dashboard, Practice, Start Interview, Attend Code, Admin Portal), dark/light mode toggle, and candidate session avatar.
- **Footer (`components/Footer.tsx`):** Quick links and system status badge.

## 4. Core Features & Screen Flows
1. **Landing Hero (`components/Hero.tsx`):**
   - High-converting headline with gradient text.
   - Live interactive simulation card showcasing real-time question prompt, STAR breakdown, and cadence metrics.
   - Quick action buttons (Start Mock Interview, Attend Code, Sign In).
2. **Setup Lab (`components/SetupForm.tsx`):**
   - Visual role picker chips (Frontend, Backend, Fullstack, Data, Mobile, Infra).
   - Seniority level selector (Entry, Mid, Senior, Staff).
   - Quick topic pills (System Design, Distributed Caching, React, SQL Tuning, etc.).
   - Interactive Delivery Mode cards (🎙️ Voice & Attentive AI vs 💬 Interactive Text).
3. **Live AI Interview Room (`components/AiInterview.tsx`):**
   - Top session status bar with Question X of Y counter, progress bar, digital elapsed timer, and safe exit.
   - Integrated camera feed with real-time attentiveness / face monitoring.
   - Question prompt with difficulty badge and STAR guide accordion.
   - Answer workspace with Whisper AI voice recorder, live waveform frequency bars, and text editor.
   - In-browser Code IDE with syntax simulation and live test harness runner.
   - Seamless streaming follow-up question generation via Gemini AI.
4. **Candidate Analytics Dashboard (`components/Dashboard.tsx`):**
   - Readiness radial progress ring with animated SVG stroke.
   - Recharts performance trend chart over time.
   - Interactive domain competency bars with expand/collapse study recommendations.
   - Filler word cadence chart and target improvement areas list.
   - Scheduled recruiter interviews with one-click code access.
5. **Scorecard & Feedback Report (`components/FeedbackReport.tsx`):**
   - Executive score gauge with hiring recommendation verdict.
   - Aggregate delivery metrics (WPM, pauses, filler rate).
   - Core demonstrated strengths & 3-step action roadmap.
   - Question-by-question accordion deep dive with STAR compliance notes.
6. **Recruiter & Admin Suite (`components/AdminDashboard.tsx`):**
   - In-browser ATS Resume Scanner with keyword analysis and match scoring.
   - Multi-candidate interview code scheduling with automated email invites.
