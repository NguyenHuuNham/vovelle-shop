# VOVELLE — Full-Stack Nocturnal Pet-Tech E-Commerce Storefront

Full-stack e-commerce storefront & operations platform engineered for **Desktop & Mobile** with Next.js 15 App Router, TypeScript, Tailwind CSS v4, dual-engine **Netlify PostgreSQL (`@netlify/database`) / local SQLite (`node:sqlite`)**, Admin Storefront CMS, Live Support Chat, and Encrypted QR Payment Settings.

**Live Production Demo**: https://vovelle-shop.netlify.app

## Features
- **Nocturnal Luxury Storefront (100% English · Desktop & Mobile)**: Announcement carousel, sticky header, predictive search (`⌘K / Ctrl+K`), hero with interactive wing switcher, 5-feature trust bar, multi-edition wing showcase, interactive Buy Box with studio gallery + mix-and-match bundles (1 / 2 / 3 / 4 Collars) + automatic Free Goodie Bag unlock + Order Bumps (`Shipping Protection`, `Priority Processing`), sticky purchase bar, comparison matrix, daylight spotlight, customer reviews + live review submission, FAQ accordions, newsletter, and legal policy pages.
- **Full-Stack E-Commerce & Payment Engine**: Dual-engine PostgreSQL / SQLite database with server-authoritative bundle & promo pricing (`VOVELLE10`, `WELCOME5`, `HOLIDAY15`), persistent cart drawer, transactional checkout with stock deduction, PayPal QR / Bank Transfer QR / Custom Wallet QR / Card checkout, order receipt & proof upload, public Order Tracking (`/track-order`), and customer accounts (`scrypt` password hashing + `HttpOnly` sessions).
- **Hidden Admin Operations Dashboard (`/admin`)**:
  - Stealth sign-in via `/account` (no public Admin links, no credential hints or password autofill).
  - **Orders & Dispatch**: Payment verification (`Confirm Payment`, receipt proof lightbox), order approval, packing, carrier & tracking dispatch, cancel + auto-restock.
  - **Live Support Chat**: Real-time two-way customer support inbox synced with the floating storefront widget and automated order status notifications.
  - **Products & Pricing Studio**: Edit flagship product details, dynamic server-side bundle pricing, add/edit/delete variants with direct image upload, and manage gallery media.
  - **Theme & Banners Customizer**: One-click color theme presets, custom color pickers, logo uploaders, announcement banner slides, hero/spotlight copy, FAQs, and 11 section visibility switches.
  - **Payments & QR Manager**: Configure PayPal QR, Bank Transfer QR, Custom Wallet QR, and Card toggle with AES-256-GCM encryption at rest (`PAYMENT_SETTINGS_SECRET`) and scoped checkout delivery.
- **Installed Agent Skills (`.agents/skills/`)**: `playwright-cli`, `ponytail*`, `omniroute`, `graphify`, `agent-skills-spec` + `anthropics/skills`, plus project workflow `vovelle-workflow`, rules (`GEMINI.md`, `AGENTS.md`), and specs (`docs/NGHIEP_VU.md`, `docs/WORKFLOW.md`).

## Quick Start (Local Development)
```bash
npm install
# Optional local dev environment variables (.env.local — never commit!)
# SEED_ADMIN_EMAIL=admin@local.dev
# SEED_ADMIN_PASSWORD=your-strong-local-password
# PAYMENT_SETTINGS_SECRET=your-32-char-random-secret
npm run dev
```
Open `http://localhost:3000`. The local SQLite database initializes automatically at `data/vovelle.db` (ignored by Git).

## Verification Commands
```bash
npm run build      # Production build & TypeScript validation
npm run test:api   # End-to-end API, pricing, checkout & tracking verification
```
