# FIDELITY.md — 1:1 Figma↔Code Coverage Matrix

Working doc for the full fidelity pass (Fable 5). **Sole writer: main agent.**
Figma `tKpG96nxUo71nYIktnGAw0` · deep link = `https://www.figma.com/design/tKpG96nxUo71nYIktnGAw0/Document?node-id=<id with - for :>`
Baseline of pre-pass uncommitted work: stash tag `fidelity-baseline` (`c43c98f6`).
Status flow: `pending → audited → fixed → verified-rendered` | `N-A`.

## Palette repaint table (Phase 0b — system colors only)
| From (warm) | To (neutral) | Role | Count |
|---|---|---|---|
| #F8F7F2 | #FFFFFF | ground | 166 |
| #FCFBF7 | #FFFFFF | chip/hotspot bg | 21 |
| #FBFAF6 | #FFFFFF | light text on dark + hotspot frames | 23 |
| #F3F1EC | #F4F4F4 | placeholder outer ground | 124 |
| #EDECE7 | #F0F0F0 | stray placeholder | 1 |
| #E1DED7 | #E3E3E3 | placeholder inner (de-facto) | 248 |
| #E0DBD4 | #F0F0F0 | placeholder (token doc) | 15 |
| #DBD9D4 | #D9D9D9 | placeholder mid | 30 |
| #D1CFC7 | #CFCFCF | placeholder thumb | 56 |
| #C7C2BA | #E2E2E2 | line | 410 |
| #B2B0A8 | #B5B5B5 | disabled | 9 |
| #6B6961 | #6E6E6E | muted | 977 |
| #4D4A45 | #444444 | ink-soft | 267 |
| #474540 | #444444 | ink-soft stray | 6 |
| #1B1A18 | #111111 | ink | 1657 |

**KEEP (never repaint):** `#6E2E2B` oxblood signal · `#FFFFFF`/`#000000` · garment swatches `#1A1A1A` `#1A1A1C` `#525252` `#DBD4C7` (+named `swatch-*` instances) · photography stand-ins `#9E968A` `#AD946B` `#2E3852` + warm tail on large photo rects.

## Type-ramp extension (Phase 1 — from production audit)
Existing: eyebrow 10 · meta 11 · label 12 · wordmark 13 · body 15 · title 22 · heading 28 · display 32.
Add tokens (≥10 uses): **ui 13** (formalize; 639×) · **support 14** (149×) · **md 16** (81×) · **icon 18** (17×) · **subtitle 20** (10×) · **title-lg 26** (14×) · **wordmark-lg 36** (12×) · **display-lg 44** · **wordmark-xl 140** (footer). Tracking add: 2/4/6/10%.
One-offs → documented brackets: 24, 30, 34 (quote), 54, 56, 64 ("404"). 13.5 (addresses ×39) → token `address 13.5px` exact.

## Matrix

### Atoms (Components / Atoms — page 62:2) — owner: main (Phase 1)
| Node | Name | Code artifact | Status |
|---|---|---|---|
| 63:4 | chip | snippets/chip.liquid | pending |
| 63:8 | swatch | snippets/swatch.liquid + _swatches.css | pending |
| 65:8 | button (SET: Primary/Secondary) | snippets/button.liquid + _buttons.css | pending |
| 65:20 | hotspot | snippets/hotspot.liquid (owner: G) | pending |
| 67:8 | size-chip (SET: Default/Selected/SoldOut) | snippets/size-chip.liquid + _product.css .vp-chip | pending |

### Molecules/Organisms — Product (page 146:2)
| Node | Name | Code artifact | Owner | Status |
|---|---|---|---|---|
| 19:51 | card/desktop | snippets/product-card.liquid + _product-card.css | main P1 | pending |
| 19:65 | card/mobile | snippets/product-card.liquid | main P1 | pending |
| 63:11 | swatch-row | product-card swatch row | main P1 | pending |
| 68:4 | size-selector | variant-picker-option.liquid | A | pending |
| 68:27 | accordion-row (SET) | product-detail-form accordions + _product.css .pdp-acc | A | pending |
| 43:4 / 43:46 | curated-row/products D/M | sections/featured-products.liquid | F | pending |
| 45:68 / 45:88 | curated-row/brands D/M | **NET-NEW** sections/curated-brands.liquid | F | pending |

### Navigation (page 146:3) — owner: main (Phase 3)
| Node | Name | Code artifact | Status |
|---|---|---|---|
| 19:5 / 19:18 | nav D/M | sections/header.liquid + _header.css | pending |
| 125:82 | nav-dropdown/mens | header mega-menu | pending |
| 154:2 | nav-dropdown/brands | header mega-menu | pending |
| 126:82 | menu-modal/mobile | sections/mobile-menu.liquid | pending |
| 19:27 / 19:39 | filter-row D/M | main-collection filter bar (owner: B) | pending |
| 68:30 | breadcrumbs | snippets/product-breadcrumb.liquid (owner: A) | pending |
| 272:2 / 272:6 | announcement-bar D/M | sections/announcement-bar.liquid | pending |

### Modals (page 146:4)
| Node | Name | Code artifact | Owner | Status |
|---|---|---|---|---|
| 69:78 / 70:86 | filter-panel D/M | main-collection filter panel | B | pending |
| 69:150 | sort-menu | main-collection sort | B | pending |

### Editorial components (page 146:5)
| Node | Name | Code artifact | Owner | Status |
|---|---|---|---|---|
| 121:84 / 121:91 | hero-split D/M | sections/split-hero.liquid | F | pending |
| 122:82 / 140:81 | hero-feature D/M | sections/editorial-feature.liquid | F | pending |
| 44:68 / 44:88 | curated-row/editorial D/M | sections/journal-row.liquid | E | pending |
| 46:68 / 46:100 | footer D/M | sections/footer.liquid + _footer.css | main P3 | pending |
| 68:38 | hotspot-card | snippets/lookbook-image.liquid card | G | pending |

### Pages
| Node | Name | Code artifact | Owner | Status |
|---|---|---|---|---|
| 47:68 / 48:162 | Homepage D/M | templates/index.json + home sections | F | pending |
| 13:2 / 17:2 | Main PLP D/M | sections/main-collection.liquid | B | pending |
| 15:2 / 18:2 | Brand PLP D/M | main-collection is_brand variant | B | pending |
| 36:160 / 40:202 | PDP D/M | main-product + product-detail-* | A | pending |
| 291:806 / 291:874 | Sold-out PDP D/M | product-detail-form sold-out state | A | pending |
| 51:243 / 52:320 | Lookbook D/M | sections/lookbook.liquid | G | pending |
| 294:993 / 294:1088 | Journal article D/M | sections/main-article.liquid | E | pending |
| 295:993 / 295:1163 | Brand landing D/M | main-collection brand hero | B | pending |
| 233:683 / 233:841 | 404 D/M | sections/main-404.liquid | H | pending |
| 234:687 / 234:715 | Sign in D/M | sections/main-login.liquid | D | pending |
| 234:739 / 234:772 | Register D/M | sections/main-register.liquid | D | pending |
| 238:687 / 238:761 | Account Orders D/M | sections/main-account.liquid | D | pending |
| 238:823 / 238:893 | Account Details D/M | sections/main-addresses.liquid | D | pending |
| 239:687 / 239:773 | View order D/M | sections/main-order.liquid | D | pending |
| 237:687 / 237:863 | Wishlist D/M | **NET-NEW** main-wishlist + page.wishlist.json | H | pending |
| 244:824 / 244:902 | Order confirmation D/M | — checkout-owned (Basic plan) | — | N-A |

### Overlays & states (pages 146:10 + 146:12)
| Node | Name | Code artifact | Owner | Status |
|---|---|---|---|---|
| 360:32 / 360:59 | Search idle/results D | **NET-NEW** search overlay (header) | main P3 | pending |
| 361:32 / 361:48 | Search idle/results M | search overlay mobile | main P3 | pending |
| 49:241 / 49:284 | Cart drawer overlay D/M | sections/ajax-cart.liquid | C | pending |
| 356:6 / 356:53 | Cart empty D/M | ajax-cart empty state | C | pending |
| 34:160 | Size guide modal | snippets/size-guide.liquid | A | pending |
| 290:762 | Sold-out card states | product-card sold-out | main P1 | pending |
| 141:98 | PLP filter open | main-collection filter panel open | B | pending |
| 159:33 | card hover (sizes) | product-card hover overlay | main P1 | pending |
| 272:11 | Announcement demo | announcement-bar | main P3 | pending |
| 357:186 / 359:177 | PLP zero results D/M | main-collection empty | B | pending |
| 357:2 / 359:20 | Wishlist empty D/M | main-wishlist empty | H | pending |
| 363:32 / 363:53 | Sign-in error D/M | main-login form.errors | D | pending |
| 363:73 | Register error D | main-register form.errors | D | pending |
| 364:56 | ATC failed D | PDP error state | A | pending |

### Foundations
| Node | Name | Code artifact | Owner | Status |
|---|---|---|---|---|
| 136:2 | Foundations spec frame | _styles/app.css @theme (+ spec labels updated post-repaint) | main P0b/P1 | pending |

### Archive (page 146:11) — N-A by definition
50:241 / 50:275 (menu modal overlay old) · 9:2 (validation) · 60:2 (old card) — superseded; menu-modal master is 126:82.

## Data checklist (Phase 4 — needs storefront password)
- Sold-out product handle: TBD · Brand collection: our-legacy · Article: TBD (blogs/journal) · Zero-results: /collections/all?filter.v.option.size=IMPOSSIBLE · Search query: "overshirt" · Wishlist empty: fresh localStorage.

## Escalation logs
- TOKEN-GAP: (collected from wave reports)
- SHARED-CHANGE: (collected from wave reports)
