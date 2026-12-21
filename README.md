# Bayan Academy – Educational Examination & Certification Platform

منصة **أكاديمية بيان** لإدارة اختبارات تأهيل معلمات اللغة العربية لغير الناطقين بها (بالتعاون مع *British Center for Languages*)، تشمل التسجيل، القبول، الاختبارات الإلكترونية الموقوتة، التصحيح التلقائي واليدوي، وإصدار الشهادات المعتمدة والتحقق العلني منها.

## Tech Stack
- **Frontend & Backend:** Next.js 15 (App Router), TypeScript, Tailwind CSS v4
- **Database & ORM:** PostgreSQL + Prisma ORM
- **Authentication & RBAC:** Signed `HttpOnly` JWT sessions (`jose`) + `bcryptjs` with automatic role-based redirection (`SUPER_ADMIN`, `EXAMINER`, `COORDINATOR`, `CANDIDATE`)
- **Documents & Data:** `html-to-image` + `jspdf` (A4 PDF & PNG certificates), `xlsx` (Excel import/export)
- **Arabic RTL Typography:** `@fontsource/ibm-plex-sans-arabic` bundled locally

## Local Setup

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Configure environment variables:**
   Copy `.env.example` to `.env` and fill in your PostgreSQL connection string and a strong `JWT_SECRET`:
   ```bash
   cp .env.example .env
   ```

3. **Run Prisma migrations and seed initial structure:**
   ```bash
   npx prisma generate
   npx prisma migrate deploy
   npm run db:seed
   ```
   > Set `SEED_ADMIN_PASSWORD`, `SEED_EXAMINER_PASSWORD`, `SEED_COORDINATOR_PASSWORD`, and optionally `SEED_DEMO_CANDIDATES=true` in `.env` before running `db:seed`.

4. **Start the development server:**
   ```bash
   npm run dev
   ```

## Production Deployment (Vercel + PostgreSQL)

1. Provision a managed PostgreSQL database (e.g., Neon, Supabase, or Vercel Postgres).
2. Configure the following environment variables in Vercel Project Settings:
   - `DATABASE_URL` — PostgreSQL connection string (`sslmode=require`)
   - `JWT_SECRET` — strong random 32+ character secret (`openssl rand -base64 32`)
   - `NEXT_PUBLIC_APP_URL` — production site URL
3. Deploy using `vercel.json`, which executes `npm run vercel-build` (`prisma generate && prisma migrate deploy && next build`).
4. Run initial database seed against your production `DATABASE_URL` once with your chosen `SEED_ADMIN_PASSWORD`.

## Architecture & Routes
- `/` — Public batch registration landing page
- `/login` — Unified email / file-number login with automatic DB role detection
- `/access/[token]` — Personalized candidate exam access link
- `/dashboard`, `/dashboard/account` — Student dashboard & profile
- `/exam/[attemptId]` — Timed examination interface with auto-save & question navigator
- `/results/[attemptId]` — Result breakdown & approval status
- `/certificate/[serial]` — Official certificate preview with A4 PDF & PNG export
- `/verify/[serial]` — Public certificate verification registry
- `/admin` — Super Admin control center (candidates, exam builder, grading, certificates, academy settings, staff RBAC)
- `/examiner` — Examiner dashboard (exam management & manual essay grading)
- `/coordinator` — Coordinator dashboard (candidate admissions & access links)
