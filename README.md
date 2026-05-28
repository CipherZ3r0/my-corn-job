# NeonCron

[![Next.js](https://img.shields.io/badge/Next.js-16.2.6-black?logo=next.js)](https://nextjs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5-blue?logo=typescript)](https://www.typescriptlang.org/)
[![Prisma](https://img.shields.io/badge/Prisma-7.8-2D3748?logo=prisma)](https://www.prisma.io/)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-Compatible-316192?logo=postgresql)](https://www.postgresql.org/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind%20CSS-v4-38BDF8?logo=tailwindcss)](https://tailwindcss.com/)
[![License](https://img.shields.io/badge/License-Private-lightgrey)](#)

NeonCron is a modern cron job manager built with Next.js App Router, Prisma, and
PostgreSQL. It lets you create, test, run, monitor, and debug scheduled HTTP
jobs from a polished dashboard with per-job logs, live polling, and execution
diagnostics.

## Features

- Create scheduled jobs with cron expressions.
- Choose when the first execution starts: instantly, after 1 minute, after 1
  hour, after 1 day, or after 1 week.
- Test a job endpoint before saving it.
- Trigger a job immediately with Test Run.
- View recent logs on each job card.
- Open a full logs modal for one job.
- Browse a global logs page with live polling.
- Track success, failure, HTTP status, response body, error details, duration,
  and timestamps.
- Edit, pause, and delete jobs from the dashboard.
- Process due jobs through a dedicated cron endpoint.

## Tech Stack

- Next.js 16 App Router
- React 19
- TypeScript
- Prisma ORM
- PostgreSQL / Neon
- Tailwind CSS v4
- Framer Motion
- Lucide React

## Architecture

```mermaid
flowchart TB
  U[User] --> D[Dashboard /]
  U --> L[Logs Page /logs]

  D --> F[Job Form Dialog]
  D --> M[Job Logs Modal]

  F --> APIJ[POST /api/jobs]
  F --> TEST[POST /api/jobs/test]

  D --> APIJLIST[GET /api/jobs]
  D --> APIJOBID[PUT/DELETE /api/jobs/:id]
  D --> APILOGS[GET /api/logs]

  APIJ --> DB[(PostgreSQL)]
  APIJOBID --> DB
  APILOGS --> DB

  CRON[External Scheduler / Manual Trigger] --> PROC[GET /api/cron/process]
  PROC --> EXEC[Shared Job Execution Helper]
  TEST --> EXEC
  EXEC --> DB
  EXEC --> EXT[Target HTTP Endpoint]
  PROC --> DB

  subgraph Shared Core
    EXEC
    DB
  end
```

## How It Works

The app is split into three layers:

1. UI layer: the dashboard, create/edit dialog, logs modal, and logs page.
2. API layer: job CRUD, test-run endpoint, logs endpoint, and cron processor
   endpoint.
3. Shared execution layer: a reusable helper that sends HTTP requests, measures
   duration, normalizes responses, and feeds both the Test Run flow and
   scheduled cron execution.

Cron timing is handled in two phases:

- First run: controlled by the selected start delay when creating a job.
- Future runs: recalculated from the cron expression after each execution.

## Project Structure

```text
src/
  app/
    api/
      cron/process/route.ts   # Processes due cron jobs
      jobs/route.ts           # List and create jobs
      jobs/[id]/route.ts      # Update and delete jobs
      jobs/test/route.ts      # Server-side Test Run endpoint
      logs/route.ts           # Logs API for page/modal views
    logs/page.tsx             # Global logs table page
    page.tsx                  # Main dashboard
  components/
    JobFormDialog.tsx         # Create/edit dialog with Test Run
    JobLogsDialog.tsx         # Per-job logs modal
    NewJobDialog.tsx          # Create button wrapper
  lib/
    job-execution.ts          # Shared execution and cron helpers
    prisma.ts                 # Prisma client
prisma/
  schema.prisma               # CronJob and JobLog models
```

## Prerequisites

- Node.js 20 or newer
- npm 10+ or a compatible package manager
- A PostgreSQL database, such as Neon

## Environment Variables

Create a `.env` file in the project root:

```bash
DATABASE_URL="postgresql://user:password@host:port/database?sslmode=require"
```

If you use Neon, copy the connection string from the Neon console and paste it
into `DATABASE_URL`.

## Setup

1. Install dependencies.

```bash
npm install
```

2. Set your database connection string in `.env`.

3. Apply Prisma schema changes.

```bash
npx prisma migrate dev
```

4. Start the development server.

```bash
npm run dev
```

5. Open the app.

```text
http://localhost:3000
```

## Common Commands

```bash
npm run dev
npm run build
npm run start
npm run lint
npx prisma migrate dev
npx prisma studio
```

## Usage Guide

### Create a job

1. Click `New Job` on the dashboard.
2. Enter a name, schedule, target URL, and HTTP method.
3. Optionally add a JSON payload.
4. Choose when the first run should start.
5. Click `Test Run` to execute the endpoint immediately and inspect the
   response.
6. Save the job.

### View logs

- Each job card shows recent execution logs.
- Click the logs button on a job card to open the full logs modal.
- Visit `/logs` for the global logs table with live polling.

### Process jobs manually

- Use `Force Process` on the dashboard to execute all due jobs right away.

## Logging Model

Each job execution log stores:

- status
- HTTP status
- response body preview
- error message
- execution duration
- timestamp

This makes it easier to diagnose failed endpoints, slow requests, and invalid
cron expressions.

## Runtime Notes

- The cron processor logs job creation, cron parsing, skipped runs, execution
  start/end, next-run recalculation, and failures.
- The shared execution helper is used by both `Test Run` and the scheduled
  processor, so test behavior matches production behavior.
- Cron schedules are recalculated after each execution using the cron expression
  only.

## Deployment Notes

- Make sure the production database matches the Prisma schema before deploying.
- If you add or change log fields, run a Prisma migration and regenerate the
  client.
- In production, protect the cron processor route if it is invoked externally.

## Troubleshooting

- If `Next:` looks incorrect, verify your database timezone, cron expression,
  and the selected first-run delay.
- If a job never runs, check whether `isActive` is enabled and whether `nextRun`
  is in the past.
- If endpoint tests fail, open the logs page and inspect the HTTP status and
  error fields.

## License

Private project. No license has been declared.
