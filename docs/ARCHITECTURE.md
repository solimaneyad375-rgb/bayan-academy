# Bayan Academy Examination Platform — Technical Architecture & Development Plan

## 1. Visual Design System (Derived from Official Reference Screens)
- **Primary Palette:**
  - Deep Navy: `#173551` (hero/primary surfaces), `#153149` (primary CTA), `#1A3254` (admin sidebar), `#304E6A` / `#314B64` (glass/active accents)
  - Cream & Warm Ivory: `#F5F1E5` / `#F3EFE3` (page canvas), `#FEF8EC` / `#FCFCF4` (certificate surface, inputs, info callouts)
  - Pure White Cards: `#FFFFFF` with hairline borders (`#E7E1D3`) and soft elevation shadows
  - Muted Gold Accent: `#BA9352` / `#B99549` (publish/issue CTAs, certificate borders, official seal)
  - Typography Ink: Dark Navy `#152E47`, Charcoal `#2D3748`, Warm Gray `#767268`
  - Semantic Badges:
    - Success (`ناجحة`, `جاهزة`, `صادرة`): `#EAF4EE` bg / `#236B48` text
    - Warning / Pending (`جديد`, `أدّت الامتحان`, `بانتظار التصحيح`): `#FBF4E4` bg / `#8B6721` text
    - Neutral (`مقبول`): `#F2F0E8` bg / `#4C514B` text
    - Danger (`راسبة`, `مرفوض`): `#FCECEC` bg / `#A93838` text
- **RTL & Typography:** `dir="rtl"` and `lang="ar"` at root, `IBM Plex Sans Arabic` + `Cairo` fonts with `tabular-nums`, proper bidirectional (`dir="ltr"`) handling for English partner names (`British Center for Languages`), email addresses, phone numbers, and verification IDs (`BYN-2026-0418`).
- **Official Brand Asset:** Unmodified circular Bayan Academy logo extracted into `/public/images/bayan-logo.png`.

## 2. Full-Stack Architecture
- **Frontend & Backend:** Next.js App Router (TypeScript) + Tailwind CSS
- **Database:** SQLite (`prisma/dev.db`) managed via Prisma ORM with full relational integrity
- **Authentication & RBAC:** Signed HTTP-only JWT sessions (`jose`) + password hashing (`bcryptjs`) + single-use / personalized candidate exam access tokens
  - Roles: `SUPER_ADMIN` (مديرة الأكاديمية), `EXAMINER` (مشرفة ومصححة), `CANDIDATE` (متقدمة)
- **Domain Modules:**
  1. **Candidate Onboarding & Auth:** Registration form (`/`) -> DB persistence with generated file number (`BYN-YYYY-XXXX`) and secure access link -> Login (`/login`) & Token Portal (`/access/[token]`).
  2. **Student Portal (`/dashboard`, `/exam/[attemptId]`, `/results/[attemptId]`, `/certificate/[serial]`):** Real-time status tracking, timed examination engine with question palette, auto-save, server-side scoring, essay grading status, and downloadable A4 PDF & PNG certificates.
  3. **Public Certificate Verification (`/verify/[serial]`):** Open verification endpoint & page for employers/institutions.
  4. **Admin Control Center (`/admin`, `/admin/candidates`, `/admin/exams`, `/admin/exams/[id]`, `/admin/results`, `/admin/certificates`, `/admin/settings`, `/admin/users`):**
     - Candidate management (approve/reject, Excel/CSV import, custom WhatsApp access link generator, search, status tabs, pagination).
     - Exam builder (3-step wizard, exam settings, MCQ / True-False / Essay question editor, Question Bank reuse, Excel/CSV question import, live preview, publish gate).
     - Results & Grading (KPI analytics, manual essay grading drawer, automatic score recalculation, bulk certificate issuance, Excel export).
     - Academy Settings & RBAC user management.

## 3. Step-by-Step Build Plan
1. **Foundation & Brand Asset:** Scaffold Next.js + Prisma + Tailwind + extract official logo.
2. **Database Schema & Seed:** Model Users, AcademySettings, Exam, Question, CandidateProfile, ExamAttempt, Answer, Certificate; seed realistic Batch 4 dataset.
3. **Auth & REST APIs:** Implement session management, role guards, candidate registration, exam session/auto-save/submission, admin CRUD, Excel import/export, and certificate issuance/verification.
4. **Shared Design System:** Configure RTL Arabic typography, semantic CSS tokens, responsive AppShells (Student & Admin), StatusBadge, StatCard, Logo, Modal, Toast.
5. **Student-Facing Flows:** Build Registration, Login, Student Dashboard, Examination Engine (responsive + timer + question navigator), Results Screen, Certificate Viewer + PDF/PNG export, Public Verification.
6. **Admin Dashboard:** Build Admin Overview, Candidates List, Exam List & 3-Step Exam Builder, Results & Manual Grading, Certificates Registry, Academy Settings, Users & Permissions.
7. **Quality & E2E Verification:** Run TypeScript/lint/production build checks, verify database operations, test student & admin journeys in headless browser across desktop and mobile viewports against the reference screenshots.
