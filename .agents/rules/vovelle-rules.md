---
name: vovelle-rules
description: Detailed engineering, e-commerce domain, UI/UX, and QA rules for the VOVELLE full-stack storefront.
---

# VOVELLE Storefront Rules

## Rule 1 — 1:1 Functional Fidelity with Reference (`shopstarlight.us`)
Every section and conversion mechanism audited on `shopstarlight.us` MUST exist and work end-to-end:
1. Top announcement bar carousel with prev/next arrows and CTA link.
2. Sticky navigation header with VOVELLE logo, `Home`, `Shop`, `Track Order`, `Contact`, plus Search modal (`Ctrl+K`), Account icon, and Cart drawer trigger with live item badge.
3. Homepage flow: Hero Split → 5-Item Trust Strip → 4-Design Picker Grid (`Red Devil`, `Blue Angel`, `Pink Angel`, `USA`) → Interactive Embedded Buy Box (gallery + swatches + 1/2/3 bundle selector + per-collar mix-and-match dropdowns + trust badges + payment icons) → Verified Reviews Grid → Editorial Gift Spotlight → FAQ Accordion → Dramatic Full-Bleed CTA Banner → Newsletter & Legal Footer.
4. Dedicated Product Page (`/products/vovelle-projector-kit` and alias `/products/pawsgotwings-projector-kit`): Rating header (`14,274+ Happy Owners`), 4-tier Holiday Bundles (`1 / 2 / 3 / 4 Collars`), interactive Order Bumps (`Shipping Protection +$4.99`, `Priority Processing +$4.99`), urgency banner, `What's in the box` & `Will it fit my dog?` accordions, Story Spotlight, Daylight Hardware Spotlight, Side-by-Side Comparison Matrix (`VOVELLE GlowWing` vs `Regular LED Collar`), Customer Reviews + Review Submission Form, Full 9-item FAQ, and Floating Sticky Purchase Bar.
5. Working e-commerce backend: Persistent Cart, Coupon Validation, Full Checkout, Order Confirmation, Live Order Tracking, Account Auth & Order History, Contact Form persistence, Newsletter subscription, All 6 Legal Policy Pages, and Admin Portal (`/admin`).

## Rule 2 — Pricing Engine Consistency
All pricing logic lives exclusively in `src/lib/pricing.ts`:
- Retail compare-at price per collar: `$79.99`
- Tier 1 (`1 Collar`): `$49.99/ea` (Save `$30.00`)
- Tier 2 (`2 Collars`, *Most popular*): `$36.00/ea` (`$72.00` total, Save `$87.98` vs retail / `$27.98` vs single) + **Free Goodie Bag**
- Tier 3 (`3 Collars`, *Best value*): `$34.00/ea` (`$102.00` total, Save `$137.97` vs retail / `$47.97` vs single) + **Free Goodie Bag**
- Tier 4 (`4 Collars`, *Squad pack*): `$32.00/ea` (`$128.00` total, Save `$191.96` vs retail / `$71.96` vs single) + **Free Goodie Bag**
- Optional Add-ons (Order Bumps):
  - `Shipping Protection`: `+$4.99` (compare `$5.99`)
  - `Priority Processing`: `+$4.99`
- Shipping:
  - Standard Tracked Shipping: `FREE ($0.00)`
  - Express Insured Air: `$9.99`

## Rule 3 — Visual Craft & Accessibility
- Avoid AI-template clichés: no noisy borders on every div, no cramped text, high contrast ratios (`>= 4.5:1`), `tabular-nums` on every price & badge.
- Respect `prefers-reduced-motion`.
- Support keyboard navigation (`Escape` closes modals/drawers, focus visible outlines in electric cyan).
- Every `<img>` uses locally hosted high-resolution assets from `public/images/` — zero external hotlinks that can break or 404.
