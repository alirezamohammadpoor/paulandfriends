# Paul & Friends — Build Plan

Atomic, review-gated build of the theme from the Figma. Small → big. Every unit clears the Definition of Done and **human review on the live preview** before it's committed.

## Approach
Local dev only for now (see KICKOFF). One Figma node → one component → one commit. Mobile-first, accessible, on real store data — from the start.

## Phases (small → big)
**0 · Foundations** — *first; everything depends on it.* Figma Foundations → Tailwind v4 `@theme` tokens: palette (black/white + oxblood `#6E2E2B`), type scale, spacing (16/8) + grid, breakpoints, motion. Base reset + typography.

**1 · Atoms** — button (primary/secondary), size-chip (default/selected/sold-out), field/input, swatch, NEW chip, breadcrumb, icons.

**2 · Molecules** — product card (4:5), size-selector, accordion-row, search field, quantity adjuster, form rows.

**3 · Organisms** — header + mega-menu, mobile menu, footer, cart drawer, filter/sort panel, PDP gallery, editorial hotspot.

**4 · Pages** — Home → PLP (collection) → PDP (product) → Editorial/lookbook → Search → Cart → Account → 404. Empty + error states per surface.

## Definition of Done (per component)
- [ ] Matches the Figma node — incl. states (hover / focus / active / disabled / sold-out / empty / error)
- [ ] Bound to real Shopify data (live catalogue, not placeholders)
- [ ] Responsive, mobile-first
- [ ] Accessible — keyboard, visible focus, ARIA via `@/core/utils/a11y`, contrast, reduced-motion
- [ ] Clean `npm run build`, no console errors, component/section cleanup wired
- [ ] Lighthouse at the section/page review (atoms roll up into the first page that uses them)
- [ ] Human review on `shopify theme dev` → commit

## Decisions
- Theme-editor schema: **minimal** for now (structure only); expand settings/blocks later.
- Loading / skeletons: skipped. Sold-out / empty / error states: in scope.
- Branches: local `main` only for now; staging/prod deferred.

## Coverage tracker — full Figma spec

**Engine note:** saniadmina sections (header, footer, ajax-cart, main-collection, main-product, main-search, main-account/login/register/order/addresses, article/blog, hero-split) are **restyled** to P&F + wired to the snippets below — not rebuilt from zero. P&F-specific snippets are new.

### Phase 0 — Foundations ✅
- [x] Tokens → `_styles/app.css` @theme (color / type / tracking / font / aspect)
- [x] Styleguide review surface → `sections/main-styleguide.liquid` + `/pages/styleguide`

### Phase 1 — Atoms → `snippets/`
- [x] button — `button.liquid`
- [ ] chip (NEW / SALE / gender) — `chip.liquid`
- [ ] swatch — `swatch.liquid`
- [ ] size-chip (default / selected / sold-out) — `size-chip.liquid`
- [ ] hotspot — `hotspot.liquid`
- [ ] price — `price.liquid`
- [ ] icons — `icon-*.liquid` (search, cart, account, close, plus, minus, chevron, slash)

### Phase 2 — Molecules → `snippets/`
- [ ] product card (4:5, D/M, hover→sizes) — `product-card.liquid` (+ `swatch-row.liquid`)
- [ ] size-selector — `size-selector.liquid`
- [ ] accordion-row — `accordion-row.liquid`
- [ ] breadcrumbs — `breadcrumbs.liquid`
- [ ] hotspot-card — `hotspot-card.liquid`
- [ ] curated-row (products / brands / editorial) — section(s)
- [ ] search field · quantity-adjuster (restyle engine)

### Phase 3 — Organisms → `sections/`
- [ ] header: nav/desktop + mens/brands dropdowns + announcement-bar
- [ ] mobile menu (menu-modal)
- [ ] footer (editorial, oversized wordmark)
- [ ] cart drawer (ajax-cart)
- [ ] filter-row + filter-panel (D/M) + sort-menu (in main-collection)
- [ ] PDP gallery + sticky ATC + shop-the-look (in main-product)
- [ ] hero-split / hero-feature

### Phase 4 — Templates / pages
- [ ] Home → `index.json` (hero + curated rows + editorial)
- [ ] PLP main + brand (brand-bio band) → `collection.json` (+ suffix)
- [ ] PDP canonical + sold-out → `product.json`
- [ ] Search idle/results → `search.json`
- [ ] Cart → `cart.json` (+ global drawer)
- [ ] Lookbook → `page.lookbook.json`
- [ ] Brand landing → collection suffix
- [ ] Journal: blog + article → `blog.json`, `article.json`
- [ ] Account: login · register · orders · details(addresses) · order · wishlist · confirmation → `customers/*`
- [ ] 404 → `404.json`
- [ ] States: empty (cart/wishlist/zero-results) · error (form/ATC) · sold-out · size-guide modal

**DoD per surface:** matches Figma node + states · real Shopify data · responsive (mobile-first) · a11y (focus / ARIA / contrast / reduced-motion) · clean build · Lighthouse + human review at the end.

---

## Build status — implemented end-to-end ✅

All phases built on the engine, restyled to the P&F system, **build-green** (`npm run build`, 0 errors, ~49 KB CSS). Uncommitted in the working tree for review.

- **Foundations** — `@theme` tokens + `/pages/styleguide`
- **Atoms** — button · chip · size-chip · hotspot · swatch
- **Molecules** — product card · variant chips · swatch row · accordions · quantity adjuster · section header
- **Organisms** — header (+ mega-menu dropdowns) · footer (oversized wordmark) · cart drawer · mobile menu · announcement bar · filter row + panel + sort
- **Pages** — home · PLP (+ brand-landing variant) · PDP (+ size-guide modal) · search · 404 · collections index · related ("Wear it with") · account ×8 · editorial (article / blog / page) · lookbook (shoppable hotspots)

**Polish / P2** (first-pass — tune once previewed live): mega-menu + size-guide positioning, search-expand-left animation, dedicated sold-out PDP layout, brand-bio metaobjects (rich brand copy), graded-photography pass. `/cart` page stays blank by design (the drawer is the cart).

**Review:** `shopify theme dev --store=paulandfriends.myshopify.com` → home / collections / products / cart / account, plus `/pages/styleguide`.
