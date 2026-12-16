---
name: vovelle-workflow
description: >-
  Project-specific end-to-end development, e-commerce pricing verification, and
  Playwright visual QA workflow for the VOVELLE full-stack storefront. Use when
  adding features, fixing bugs, testing checkout/admin flows, or verifying
  desktop and mobile layouts in d:\HUANSHOP.
---

# VOVELLE Project Workflow Skill

Follow this runbook whenever modifying or verifying the VOVELLE full-stack storefront.

## 1. Pre-Change Checklist
1. Read `docs/NGHIEP_VU.md` for pricing invariants, database schema, and API contracts.
2. Apply `ponytail` discipline: identify every caller before editing shared logic (`src/lib/pricing.ts`, `src/lib/db.ts`, `src/lib/auth.ts`).
3. Keep all monetary calculations server-authoritative.

## 2. Build & API Verification
```powershell
npm run build
npm run test:api
```

## 3. Desktop & Mobile Browser QA (`playwright-cli`)
```powershell
# Desktop verification (1440x900)
playwright-cli open http://localhost:3000
playwright-cli resize 1440 900
playwright-cli console error
playwright-cli screenshot --filename=verify-desktop.png

# Mobile verification (390x844)
playwright-cli resize 390 844
playwright-cli eval "document.documentElement.scrollWidth <= window.innerWidth"
playwright-cli screenshot --filename=verify-mobile.png
playwright-cli close
```

## 4. Architecture Sync
When adding major routes or modules, run `graphify` on `src/` to refresh architectural dependency insights.
