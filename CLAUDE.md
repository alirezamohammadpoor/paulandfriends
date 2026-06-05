# Paul & Friends — Liquid theme

Shopify Online Store 2.0 theme for **Paul & Friends**, a premium Stockholm multi-brand menswear retailer (speculative portfolio rebuild). Built on the **cadaver-2.0** architecture: TypeScript (Vite), Tailwind v4, Taxi.js page transitions, GSAP. Catalogue lives at `paulandfriends.myshopify.com`.

## Figma deep-links (ALWAYS include when reporting changes)

When I report any Figma change, I **must include a deep-link to each affected node**. This is a required part of the user's review workflow — not optional, and it applies even during autonomous/auto runs.

- File key: `tKpG96nxUo71nYIktnGAw0`
- Link format: `https://www.figma.com/design/tKpG96nxUo71nYIktnGAw0/Document?node-id=<NODE>`
- Node id → URL: swap the colon for a dash (`43:4` → `43-4`).

Give one link per node touched, labelled with its component/screen name. When there are several, group them (Components vs Pages). Include links for nodes I deliberately left unchanged too when they're relevant to the discussion.

## Build workflow

- **One component at a time.** Design → Liquid per Figma node; never whole-page in a single pass. Build to the node, verify, commit, next.
- **Hybrid base.** This repo is the cadaver-2.0 engine. Port proven section/JS patterns from the **saniadmina** repo (`~/Developer/saniadmina`, the user's own) as reference — restyled to P&F's minimal system, not copy-pasted.
- **Branches:** `main` (production) / `staging` / `feature/*`. See `KICKOFF.md`.
- **Design system:** black/white minimal; one functional accent = muted oxblood `#6E2E2B` (errors/signals only). Empty states = message + CTA, no arrows.
- **Review gate:** never run `git commit` or open a PR without explicit approval. Local edits, builds, and the dev server are fine.

## Commands

```bash
npm run dev      # Vite watch (dev: sourcemaps, no minify) → assets/app.bundle.js + .css
npm run build    # Production build (terser, drops console.log)
shopify theme dev --store=paulandfriends.myshopify.com   # run alongside; first run = browser auth
```

`@/` maps to `_scripts/`. Use it for all internal imports.

---

## Theme architecture (cadaver-2.0)

### Initialization (`_scripts/app.ts`)
1. `BreakpointsController` → `window.app.breakpointsController`
2. A `SectionManager` registers **global** sections (header, footer, mobile menu, AJAX cart)
3. Taxi.js starts with `BaseRenderer` as default; `window.app.taxi` is set

### Two-tier section system
- **Global sections** (registered in `app.ts`) persist across navigations.
- **Page sections** (registered in `BaseRenderer.onEnter()`) are torn down and re-init per page.
- `SectionManager` queries `[data-section-type="<TYPE>"]` and instantiates the matching class; in the theme editor it also routes `shopify:section:*` events to the right instance.

### BaseSection (`_scripts/sections/base.ts`)
- `static TYPE` must match `data-section-type`; the Liquid element needs `data-section-id="{{ section.id }}"` + `data-section-type="<TYPE>"`.
- `this.container`, `this.id`, `this.type` set automatically.
- Listens to `taxi.navigateOut/In/End`; override for nav-aware behavior.
- `onUnload()` → `doComponentCleanup(this)` recursively destroys child `BaseComponent`s.
- Settings: `{ watchIntersection?, intersectionOptions? }`.

### BaseComponent (`_scripts/components/base.ts`)
- `static TYPE`; `SELECTOR` derived as `[data-component="${TYPE}"]`; DOM needs `data-component="<TYPE>"`.
- Define `destroy()` only for resources not auto-cleaned (outside listeners, observers, GSAP timelines, timeouts) — and always call `super.destroy()` last.
- Settings (don't reimplement): `watchResize` → `onResize`, `watchBreakpoint` → `onBreakpointChange`, `watchScroll` → `onScroll`, `watchCartUpdate` → `onCartUpdate`, `watchIntersection` → `onIntersection`.

### Conventions
- **Scoped queries:** use `qs`/`qsa` (on Section + Component) — they don't traverse into nested `[data-component]`. Prefer over `document.querySelector`.
- **Selectors / classes:** declare as plain objects at the top of each file (`selectors`, `classes`).
- **CSS state = attributes:** prefer ARIA hooks (`[aria-expanded="true"]`, `[aria-hidden="false"]`) over `.is-open`/`.is-active`. Only add classes for non-state styling.
- **ARIA:** never set aria- directly — use `@/core/utils/a11y` (`setAriaFlag`, `setAriaState`, `setAriaCurrent`, `setLinkAriaCurrent`).

### `_scripts` layout
`app.ts` (entry) · `sections/` (one per Shopify section, minimal logic) · `components/` (reusable interactive UI) · `renderers/` (Taxi; `base.ts` = page-section lifecycle) · `transitions/` (`page.ts`) · `core/` (utils, controllers, APIs) · `types/`.

### Core utilities
- `@/core/utils` — `isThemeEditor`, `debounce`, `clamp`, `getQueryParams`, `prefersPointer`, `isTouch`…
- `@/core/utils/event` — `dispatch(name, detail)`; `@/core/utils/a11y` — aria + `prefersReducedMotion`; plus `dom`, `string`, `currency`, `image`.
- `@/core/breakpointsController` (xs/sm/md/lg/xl/xxl, Tailwind defaults) · `@/core/cartAPI` (AJAX cart; fires `cartAPI.update/add/change/remove`) · `@/core/sectionManager` · `@/core/lazyImageController` (`img.lazy-image`) · `@/core/gsap` (import gsap from here; `slideDown/Up`, `fadeIn/Out`, custom easings).

### `window.app` (typed in `_scripts/types/window.d.ts`)
`taxi` · `breakpointsController` · `lazyImageController` · `routes` (cart/search/account…) · `strings` (addToCart, soldOut…) · `klaviyo`.

### Snippets / editor
- `snippets/drawer.liquid` — `origin` param `'left'|'right'` → `drawer--left/right`.
- Theme editor: `SectionManager` routes `onSectionSelect/Deselect/Reorder`, `onBlockSelect/Deselect`, `onUnload`; Taxi nav disabled in-editor (`data-taxi-ignore`).
