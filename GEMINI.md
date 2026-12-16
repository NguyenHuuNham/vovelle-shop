---
description: VOVELLE Full-Stack E-Commerce Engineering Rules & Guardrails
---

# VOVELLE Project Rules (Antigravity / AI Agent Guidelines)

You are working on **VOVELLE** (`d:\HUANSHOP`), a full-stack e-commerce web application modeled faithfully after `https://shopstarlight.us/` (every section, bundle configurator, order bump, FAQ, review, policy, and checkout flow) and rebranded with the **VOVELLE** nocturnal-luxury design system for both Mobile and Desktop.

## 1. Core Engineering Principles (Ponytail Standard)
- **Smallest complete solution**: Prefer clear, direct TypeScript modules over unnecessary abstraction layers.
- **No dead code or fake stubs**: Every visible button, form, search bar, coupon box, login form, review box, order tracker, and admin action must hit real backend APIs and persist to SQLite (`data/vovelle.db`).
- **Strict TypeScript**: Keep shared domain types in `src/lib/types.ts` and validate all API request payloads on the server before touching the database.

## 2. E-Commerce Pricing & Security Invariants (NEVER VIOLATE)
- **Server-side source of truth for money**: NEVER trust prices, discounts, shipping fees, or totals sent by the browser. Always recalculate bundle tier pricing, Free Goodie Bag eligibility (`totalCollars >= 2`), order bumps (`Shipping Protection +$4.99`, `Priority Processing +$4.99`), and coupon discounts exclusively on the server in `src/lib/pricing.ts`.
- **SQL injection prevention**: Always use parameterized prepared statements via `node:sqlite`. Never interpolate user input into SQL strings.
- **Auth & Sessions**: Hash passwords with Node `crypto.scryptSync` + per-user random salt (`timingSafeEqual` on verify). Store opaque random session tokens in `sessions` table and deliver via `HttpOnly; SameSite=Lax; Path=/` cookies.
- **Admin protection**: All `/api/admin/*` endpoints must verify an authenticated session with `role === 'admin'`.
- **No secrets in client bundles**: Never import `node:sqlite` or server secrets inside `'use client'` files.

## 3. VOVELLE Brand & Responsive UI Rules
- **Brand identity**: Logo assets live in `public/images/vovelle-logo-full.png`, `public/images/vovelle-emblem.png`, and `public/images/favicon.png`.
- **Palette**: Midnight Obsidian `#070514`, Deep Indigo Surface `#100C28`, Elevated Indigo `#19143B`, Ivory Ink `#F5F6FA`, Muted Lavender-Slate `#A4A2C2`, Electric Cyan `#00E5FF`, Magma Orange `#FF6B2B`.
- **Dynamic wing mood**: Selecting `Red Devil`, `Blue Angel`, `Pink Angel`, or `USA` updates the product gallery and ambient stage glow cleanly.
- **Desktop + Mobile parity**:
  - Test every view at **Desktop (`1440×900`)** and **Mobile (`390×844`)**.
  - Zero horizontal overflow (`scrollWidth <= innerWidth`) on mobile.
  - All mobile touch targets must be at least `44px` tall.
  - Product page and homepage buy flow must include a sticky floating purchase bar on scroll so mobile shoppers can always convert in one tap.

## 4. Installed Workspace Skills (`.agents/skills/`)
Leverage the 5 installed skill suites according to the task:
1. **`playwright-cli`** — Headless & visual browser verification across Desktop & Mobile viewports, E2E cart/checkout/admin testing, screenshot audits.
2. **`ponytail` (`ponytail-*`)** — Lean implementation, code review (`/ponytail-review`), repo audit (`/ponytail-audit`), debt tracking (`/ponytail-debt`).
3. **`omniroute`** — Multi-provider LLM gateway & quota-aware routing (45 sub-skills archived in `.agents/vendor-skills/omniroute/`).
4. **`graphify`** — Codebase knowledge graph extraction, architecture queries, and community inspection.
5. **`agent-skills-spec` & Anthropic Skills (`frontend-design`, `webapp-testing`, `skill-creator`, `mcp-builder`, etc.)** — Authoring compliant skills and distinctive frontend UI.

## 5. Verification Gate Before Completing Any Task
1. Run `npm run build` (must exit 0 with zero TypeScript/Next.js build errors).
2. Run API + pricing self-check tests (`npm run test:api`).
3. Verify rendered UI on Desktop (`1440×900`) and Mobile (`390×844`) with `playwright-cli` and check console for zero runtime errors.
