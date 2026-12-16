# AGENTS.md — VOVELLE Workspace Instructions

This repository follows the rules defined in [GEMINI.md](./GEMINI.md), business specifications in [docs/NGHIEP_VU.md](./docs/NGHIEP_VU.md), and engineering workflows in [docs/WORKFLOW.md](./docs/WORKFLOW.md).

## Quick Commands
- `npm run dev` — Start full-stack Next.js app (Frontend + REST API + SQLite DB) on `http://localhost:3000`
- `npm run build` — Production build + TypeScript validation
- `npm run start` — Serve production build
- `npm run db:seed` — Initialize / re-seed SQLite database (`data/vovelle.db`)
- `npm run test:api` — Run automated pricing & full-stack API verification suite

## Directory Map
- `.agents/skills/` — Installed workspace skills (`playwright-cli`, `ponytail*`, `omniroute`, `graphify`, `agent-skills-spec`, Anthropic skills, and `vovelle-workflow`)
- `.agents/rules/` — Modular workspace rules
- `docs/NGHIEP_VU.md` — Full Business Requirements Document (BRD), pricing rules, ERD, API contracts
- `docs/WORKFLOW.md` — Development, vibe-coding, QA, and release workflows
- `src/app/` — Next.js App Router pages & REST API route handlers
- `src/components/` — Reusable responsive storefront, cart drawer, buy box, checkout, and admin components
- `src/lib/` — SQLite database layer (`db.ts`), pricing engine (`pricing.ts`), auth (`auth.ts`), types (`types.ts`)
- `public/images/` — VOVELLE brand logo assets and bespoke studio product visuals
