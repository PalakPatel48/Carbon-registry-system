# Workspace

## Overview

Blockchain-based Blue Carbon Registry — a full-stack web application for managing carbon offset projects using the POPI (Proof of Public Involvement) algorithm with blockchain hash simulation (SHA-256).

## Stack

- **Monorepo tool**: pnpm workspaces
- **Node.js version**: 24
- **Package manager**: pnpm
- **TypeScript version**: 5.9
- **API framework**: Express 5
- **Database**: PostgreSQL + Drizzle ORM
- **Validation**: Zod (`zod/v4`), `drizzle-zod`
- **API codegen**: Orval (from OpenAPI spec)
- **Build**: esbuild (CJS bundle)
- **Frontend**: React + Vite + TailwindCSS + shadcn/ui + Recharts

## Blue Carbon Registry Features

- **Stakeholder Management**: Register companies, NGOs, and communities; verify stakeholders
- **Project Management**: CRUD for carbon projects (mangrove, seagrass, coastal types)
- **MRV Data**: Submit/retrieve measurement data with SHA-256 blockchain hash simulation
- **POPI Voting**: Stakeholders vote to confirm/flag projects; auto-status calculation:
  - ≥70% confirm → project becomes `verified`
  - ≥30% flag → project becomes `flagged`
  - Otherwise → `active`
- **Dashboard**: Overview stats — total projects, carbon captured (tCO2e), stakeholders, votes

## Structure

```text
artifacts-monorepo/
├── artifacts/
│   ├── api-server/         # Express API server (all routes)
│   └── blue-carbon-registry/  # React + Vite frontend
├── lib/
│   ├── api-spec/           # OpenAPI spec + Orval codegen config
│   ├── api-client-react/   # Generated React Query hooks
│   ├── api-zod/            # Generated Zod schemas from OpenAPI
│   └── db/                 # Drizzle ORM schema + DB connection
├── scripts/
│   └── src/seed.ts         # Database seeding script
```

## Database Schema

- `stakeholders` — name, type (company/NGO/community), email, verified flag
- `projects` — project info, carbon offset type, status, carbon captured
- `project_stakeholders` — many-to-many join table
- `mrv_data` — measurement data with SHA-256 hash
- `popi_votes` — confirm/flag votes with SHA-256 hash

## API Endpoints

- `POST /api/users/register` — Register stakeholder
- `GET /api/users` — List stakeholders
- `GET /api/users/:id` — Get stakeholder
- `PUT /api/users/:id/verify` — Verify stakeholder
- `POST /api/projects` — Create project
- `GET /api/projects` — List projects (filter by status)
- `GET /api/projects/:id` — Get project
- `PUT /api/projects/:id` — Update project
- `POST /api/projects/:id/mrv` — Submit MRV data
- `GET /api/projects/:id/mrv` — Get MRV data
- `POST /api/projects/:id/vote` — Submit POPI vote
- `GET /api/projects/:id/votes` — List votes
- `GET /api/projects/:id/votes/summary` — Vote summary
- `GET /api/stats` — Dashboard stats

## Running

- API: `pnpm --filter @workspace/api-server run dev`
- Frontend: `pnpm --filter @workspace/blue-carbon-registry run dev`
- Seed: `pnpm --filter @workspace/scripts run seed`
- Codegen: `pnpm --filter @workspace/api-spec run codegen`
- DB push: `pnpm --filter @workspace/db run push`
