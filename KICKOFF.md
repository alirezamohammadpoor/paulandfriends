# Paul & Friends — Theme Build Kickoff

## Base
**Hybrid:** cadaver-2.0 engine (this repo's foundation) + port proven patterns from **saniadmina** (`~/Developer/saniadmina`, the user's own repo) — restyled to P&F, not copy-pasted.

Stack: TypeScript (Vite, `@/` → `_scripts/`), Tailwind v4, Taxi.js, GSAP, Embla.

## Store
`paulandfriends.myshopify.com` (basic plan). Catalogue migrated from WooCommerce:
- **829 products** (variants sorted by size; correct multi-system sizing), **2.8k images** (Admin-API uploaded)
- **61 collections** (type + brand, auto-populating smart collections)
- **10 pages** (7 editorial lookbooks + FAQ / Contact / Shipping)
- **Nav:** header = Mens · Brands · Editorials · New Arrivals · Sale; footer = Shop · Customer Care · Account
- Pending merchant settings: **currency → SEK**; rotate the Admin API token used for migration.

## Branch strategy
Solo local development for now — work on `main`, **one Figma node per commit**. The `staging` / production-theme split is deferred until there's something to deploy (then: `main` → production theme, `staging` → preview).

## Build cadence (Gate 3)
**Figma → Liquid one component at a time.** Build to the node, verify against the Figma, commit, next. Never whole-page in one pass.

## First run
```bash
npm install
npm run dev                                            # Vite watch → assets/app.bundle.{js,css}
shopify theme dev --store=paulandfriends.myshopify.com # separate terminal; first run = browser auth
```
The CLI login + store connect happen on first `theme dev` (interactive).

## Port-from-saniadmina checklist
cadaver already provides: `BaseComponent`/`SectionManager`/Taxi core, ajax-cart, drawer, tabs, quantity-adjuster, lazy images.
Adapt from saniadmina as we reach each surface (reference + restyle):
- [ ] Predictive/instant search — Figma: field expands left, reuses the dropdown
- [ ] Collection grid + filter/sort + load-more — Figma PLP
- [ ] PDP: gallery, size/variant selector, accordion stack — Figma PDP
- [ ] Mega-menu (brand columns) + mobile menu — Figma nav
- [ ] Editorial / lookbook with hotspots — Figma lookbook
- [ ] Account (orders, details, addresses) + wishlist
- [ ] Cart drawer — Figma cart
- [ ] Empty + error states (message + CTA, no arrows; oxblood `#6E2E2B` for signals)

## Design system
Black / white minimal. One functional accent: muted oxblood `#6E2E2B` (errors/signals only). Empty states = message + CTA, no arrows. Type tokens TBD (font parked).

## Review gate
No `git commit` / no PR without an explicit "go". Local edits, builds, and the dev server need no sign-off.
