// Shared predictive-search engine — predictive fetch + result/recent rendering.
// Used by the desktop header overlay (SearchOverlay) and the mobile search drawer (SearchDrawer).

import { fetchDom } from '@/core/utils/dom'

export const RECENT_KEY = 'pf:recent-searches'
export const RV_KEY = 'pf:recently-viewed'
export const RECENT_MAX = 3
export const MIN_QUERY = 2

// Shared data-attribute hooks for the search form/panel internals.
export const SEARCH_SELECTORS = {
  form: '[data-search-form]',
  input: '[data-search-input]',
  close: '[data-search-close]',
  idle: '[data-search-idle]',
  results: '[data-search-results]',
  recentWrap: '[data-search-recent-wrap]',
  recent: '[data-search-recent]'
}

export type SuggestProduct = {
  title: string
  url: string
  vendor: string
  price: string
  featured_image?: { url: string }
}

export type SuggestCollection = {
  title: string
  url: string
}

export type SuggestQuery = {
  text: string
  url: string
}

// Result image with a Shopify CDN srcset, so each layout (5-col overlay, 2-col drawer,
// thumbnail row) downloads the width it shows instead of one fixed size.
function resultImg(url: string, widths: number[], sizes: string): string {
  const src = (w: number) => esc(`${url}${url.includes('?') ? '&' : '?'}width=${w}`)
  const srcset = widths.map(w => `${src(w)} ${w}w`).join(', ')
  return `<img src="${src(widths[Math.floor(widths.length / 2)])}" srcset="${srcset}" sizes="${sizes}" alt="" class="w-full h-full object-cover" loading="lazy">`
}

export function debounce<T extends (...args: never[]) => void>(fn: T, wait: number) {
  let t: ReturnType<typeof setTimeout>
  return (...args: Parameters<T>) => {
    clearTimeout(t)
    t = setTimeout(() => fn(...args), wait)
  }
}

function esc(s: string) {
  return s.replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c] as string))
}

function money(price: string) {
  const n = Number(price)
  if (Number.isNaN(n)) return esc(price)
  return `${n.toLocaleString('sv-SE', { maximumFractionDigits: 0 })}&nbsp;kr`
}

export async function fetchPredictive(q: string, signal: AbortSignal): Promise<{ products: SuggestProduct[]; collections: SuggestCollection[]; queries: SuggestQuery[] }> {
  const base = window.app?.routes?.predictive_search_url || '/search/suggest'
  const params = new URLSearchParams({
    q,
    'resources[type]': 'query,product,collection',
    'resources[limit]': '10',
    'resources[options][unavailable_products]': 'last'
  })

  const res = await fetch(`${base}.json?${params}`, { signal })
  if (!res.ok) return { products: [], collections: [], queries: [] }

  const data = await res.json()
  return {
    products: data?.resources?.results?.products || [],
    collections: data?.resources?.results?.collections || [],
    queries: data?.resources?.results?.queries || []
  }
}

// Predictive caps at 10 results with no total — fetch the true product count for "View all N".
export async function fetchTotal(q: string, signal: AbortSignal): Promise<number | null> {
  const res = await fetch(`/search?q=${encodeURIComponent(q)}&type=product&view=count`, { signal })
  if (!res.ok) return null
  const total = parseInt((await res.text()).trim(), 10)
  return Number.isNaN(total) ? null : total
}

type RenderOpts = { limit?: number; columns?: number; brandsFirst?: boolean }

function sectionLabel(text: string, withSeparator: boolean): string {
  return `<p class="text-meta text-muted${withSeparator ? ' mt-7 pt-6 border-t border-line' : ''}">${text}</p>`
}

function productsHeader(q: string, withSeparator: boolean): string {
  return `<div class="flex items-baseline justify-between gap-4${withSeparator ? ' mt-7 pt-6 border-t border-line' : ''}">
    <p class="text-meta text-muted">Products</p>
    <a href="/search?q=${encodeURIComponent(q)}&type=product" class="shrink-0 text-meta text-ink underline underline-offset-4 decoration-1 hover:text-muted transition-colors" data-search-view-all>View all products</a>
  </div>`
}

function productsBlock(q: string, products: SuggestProduct[], limit: number, columns: number, withSeparator: boolean): string {
  const out = [productsHeader(q, withSeparator)]

  if (columns === 2) {
    // Drawer: 2-col stacked cards (image on top), bigger imagery, more results
    out.push('<div class="grid grid-cols-2 gap-x-3 gap-y-5 mt-4">')
    for (const p of products.slice(0, limit)) {
      const img = p.featured_image?.url
      out.push(`
        <a href="${esc(p.url)}" class="group/r block">
          <span class="block aspect-[4/5] bg-placeholder overflow-hidden">${img ? resultImg(img, [200, 300, 400, 600], '50vw') : ''}</span>
          <span class="block mt-2">
            ${p.vendor ? `<span class="block text-eyebrow uppercase tracking-label text-ink-soft truncate">${esc(p.vendor)}</span>` : ''}
            <span class="block text-label text-ink group-hover/r:text-muted transition-colors truncate">${esc(p.title)}</span>
            <span class="block text-label text-ink mt-0.5">${money(p.price)}</span>
          </span>
        </a>`)
    }
    out.push('</div>')
  }
  else {
    // Overlay: compact horizontal rows (thumbnail beside name)
    out.push('<div class="mt-4 space-y-5">')
    for (const p of products.slice(0, limit)) {
      const img = p.featured_image?.url
      out.push(`
        <a href="${esc(p.url)}" class="flex items-start gap-4 group/r">
          <span class="block w-10 h-12 bg-placeholder overflow-hidden shrink-0">${img ? resultImg(img, [40, 80, 120], '40px') : ''}</span>
          <span class="block min-w-0">
            ${p.vendor ? `<span class="block text-eyebrow uppercase tracking-label text-ink-soft truncate">${esc(p.vendor)}</span>` : ''}
            <span class="block text-body-lg text-ink group-hover/r:text-muted transition-colors truncate">${esc(p.title)}</span>
            <span class="block text-ui text-ink mt-0.5">${money(p.price)}</span>
          </span>
        </a>`)
    }
    out.push('</div>')
  }

  return out.join('')
}

function collectionsBlock(collections: SuggestCollection[], withSeparator: boolean): string {
  const out = [sectionLabel('Brands &amp; categories', withSeparator)]
  out.push('<div class="mt-3 space-y-0.5">')
  for (const c of collections.slice(0, 4)) {
    out.push(`<a href="${esc(c.url)}" class="block text-body-lg text-ink hover:text-muted transition-colors py-0.5">${esc(c.title)}</a>`)
  }
  out.push('</div>')
  return out.join('')
}

export function renderResultsHTML(q: string, products: SuggestProduct[], collections: SuggestCollection[], opts: RenderOpts = {}): string {
  const { limit = 3, columns = 1, brandsFirst = false } = opts
  const rows: string[] = []

  if (!products.length && !collections.length) {
    rows.push(`<p class="text-body-lg text-muted">Nothing found for &ldquo;${esc(q)}&rdquo;.</p>`)
  }
  else if (brandsFirst) {
    if (collections.length) rows.push(collectionsBlock(collections, false))
    if (products.length) rows.push(productsBlock(q, products, limit, columns, collections.length > 0))
  }
  else {
    if (products.length) rows.push(productsBlock(q, products, limit, columns, false))
    if (collections.length) rows.push(collectionsBlock(collections, products.length > 0))
  }

  return rows.join('')
}

// ── Desktop overlay renderers (Figma 621:505) — rail = SUGGESTIONS + BRANDS & CATEGORIES,
// main = PRODUCTS as PLP-style cards + "View all N results". The mobile drawer keeps
// renderResultsHTML above; these are overlay-only. ──

export function renderRailResultsHTML(queries: SuggestQuery[], collections: SuggestCollection[]): string {
  const out: string[] = []

  if (queries.length) {
    out.push('<div><p class="text-meta text-muted">Suggestions</p><div class="mt-3 space-y-2">')
    for (const s of queries.slice(0, 4)) {
      out.push(`<a href="${esc(s.url)}" class="block text-body-lg text-ink hover:text-muted transition-colors">${esc(s.text)}</a>`)
    }
    out.push('</div></div>')
  }

  if (collections.length) {
    out.push(`<div${queries.length ? ' class="mt-6"' : ''}><p class="text-meta text-muted">Brands &amp; categories</p><div class="mt-3 space-y-2">`)
    for (const c of collections.slice(0, 4)) {
      out.push(`<a href="${esc(c.url)}" class="block text-body-lg text-ink hover:text-muted transition-colors">${esc(c.title)}</a>`)
    }
    out.push('</div></div>')
  }

  return out.join('')
}

// Card caption classes copied verbatim from snippets/product-card.liquid (desktop values —
// the overlay is lg-only). If the PLP card changes, change these with it.
export function renderMainResultsHTML(q: string, products: SuggestProduct[]): string {
  if (!products.length) {
    return `<p class="text-body-lg text-muted">Nothing found for &ldquo;${esc(q)}&rdquo;.</p>`
  }

  const out: string[] = []
  out.push(`<div class="flex items-baseline justify-between gap-4">
    <p class="text-meta text-muted">Products</p>
    <a href="/search?q=${encodeURIComponent(q)}&type=product" class="shrink-0 text-meta text-ink underline underline-offset-4 decoration-1 hover:text-muted transition-colors" data-search-view-all>View all results</a>
  </div>`)

  out.push('<div class="grid grid-cols-5 gap-x-4 mt-4">')
  for (const p of products.slice(0, 5)) {
    const img = p.featured_image?.url
    out.push(`
      <a href="${esc(p.url)}" class="block group/r">
        <span class="block aspect-product bg-placeholder overflow-hidden">${img ? resultImg(img, [200, 300, 400, 600], '20vw') : ''}</span>
        <span class="block pt-[15px]">
          ${p.vendor ? `<span class="block text-[9px] uppercase tracking-label text-ink truncate">${esc(p.vendor)}</span>` : ''}
          <span class="block text-ui text-ink leading-snug mt-[5px] truncate group-hover/r:underline">${esc(p.title)}</span>
          <span class="block text-label text-ink leading-none mt-2">${money(p.price)}</span>
        </span>
      </a>`)
  }
  out.push('</div>')

  return out.join('')
}

// ── Recently-viewed cards (pf:recently-viewed handles → real PLP cards via the
// product-card-ajax section). Shared by the overlay and the mobile drawer. ──

export function getViewedHandles(limit: number): string[] {
  let handles: string[] = []
  try { handles = JSON.parse(localStorage.getItem(RV_KEY) || '[]') } catch { handles = [] }
  if (!Array.isArray(handles)) handles = []
  return handles.filter(Boolean).slice(0, limit)
}

export async function fetchProductCardsHTML(handles: string[], signal?: AbortSignal): Promise<string[]> {
  const cards = await Promise.all(
    handles.map(async handle => {
      try {
        const dom = await fetchDom(`/products/${handle}?section_id=product-card-ajax`, signal)
        const card = dom?.querySelector('[data-component="product-card"]') as HTMLElement | null
        return card ? card.outerHTML : ''
      } catch {
        return ''
      }
    })
  )
  return cards.filter(Boolean)
}

export function getRecent(): string[] {
  try { return JSON.parse(localStorage.getItem(RECENT_KEY) || '[]') } catch { return [] }
}

export function renderRecentHTML(items: string[]): string {
  return items
    .map(t => `<a href="/search?q=${encodeURIComponent(t)}" class="block text-body-lg text-ink hover:text-muted transition-colors py-0.5">${esc(t)}</a>`)
    .join('')
}

export function rememberSearch(term: string): void {
  const t = term.trim()
  if (!t) return
  let items = getRecent()
  items = [t, ...items.filter(i => i.toLowerCase() !== t.toLowerCase())].slice(0, RECENT_MAX)
  localStorage.setItem(RECENT_KEY, JSON.stringify(items))
}
