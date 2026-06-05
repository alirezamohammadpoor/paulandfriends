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

## Coverage tracker
Node link + Liquid file per row; filled as we build.

| Phase | Component | Figma node | Liquid | Status |
|-------|-----------|-----------|--------|--------|
| 0 | Foundations / tokens | Foundations | `_styles/` | ⬜ |
| 1 | Button | — | — | ⬜ |
| 1 | Size-chip | — | — | ⬜ |
| 2 | Product card | — | `snippets/` | ⬜ |
