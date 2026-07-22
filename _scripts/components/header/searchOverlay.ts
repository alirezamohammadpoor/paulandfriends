import BaseComponent from '@/components/base'
import { toAriaBoolean } from '@/core/utils/a11y'
import { fetchDom } from '@/core/utils/dom'
import ProductCard from '@/components/product/productCard'
import {
  SEARCH_SELECTORS,
  RECENT_KEY,
  MIN_QUERY,
  debounce,
  fetchPredictive,
  fetchTotal,
  renderRailResultsHTML,
  renderMainResultsHTML,
  getRecent,
  renderRecentHTML,
  rememberSearch
} from '@/components/search/predictiveSearch'

const RV_KEY = 'pf:recently-viewed'
const RV_LIMIT = 5

const selectors = {
  panel: '[data-search-panel]',
  railIdle: '[data-search-rail-idle]',
  railResults: '[data-search-rail-results]',
  popularWrap: '[data-search-popular-wrap]',
  clear: '[data-search-clear]',
  viewed: '[data-search-viewed]',
  viewedGrid: '[data-search-viewed-grid]',
  mainResults: '[data-search-main-results]',
  toggle: '[data-search-toggle]'
}

// Desktop search overlay — input over the LEFT header half, full-bleed panel below
// (Figma 611:488 idle / 621:505 results). Idle: RECENT searches (POPULAR fallback) +
// RECENTLY VIEWED as real PLP cards fetched via the product-card-ajax section, so the
// styling can never drift from the grid. Typed: SUGGESTIONS + BRANDS & CATEGORIES in
// the rail, PRODUCTS cards + "View all N results" in the main column.
export default class SearchOverlay extends BaseComponent {
  static TYPE = 'search-overlay'

  form: HTMLFormElement
  input: HTMLInputElement
  closeBtn: HTMLButtonElement
  panel: HTMLElement
  railIdle: HTMLElement
  railResults: HTMLElement
  recentWrap: HTMLElement
  recent: HTMLElement
  popularWrap: HTMLElement
  clearBtn: HTMLButtonElement | null
  viewed: HTMLElement
  viewedGrid: HTMLElement
  mainResults: HTMLElement
  header: HTMLElement | null
  toggle: HTMLElement | null

  private onDocClick: (e: MouseEvent) => void
  private onKeydown: (e: KeyboardEvent) => void
  private abort: AbortController | null = null
  private viewedAbort: AbortController | null = null
  private viewedKey = ''
  private viewedCards: ProductCard[] = []

  constructor(el: HTMLElement) {
    super(el)

    this.form = this.qs(SEARCH_SELECTORS.form) as HTMLFormElement
    this.input = this.qs(SEARCH_SELECTORS.input) as HTMLInputElement
    this.closeBtn = this.qs(SEARCH_SELECTORS.close) as HTMLButtonElement
    this.panel = this.qs(selectors.panel) as HTMLElement
    this.railIdle = this.qs(selectors.railIdle) as HTMLElement
    this.railResults = this.qs(selectors.railResults) as HTMLElement
    this.recentWrap = this.qs(SEARCH_SELECTORS.recentWrap) as HTMLElement
    this.recent = this.qs(SEARCH_SELECTORS.recent) as HTMLElement
    this.popularWrap = this.qs(selectors.popularWrap) as HTMLElement
    this.clearBtn = this.qs(selectors.clear) as HTMLButtonElement | null
    this.viewed = this.qs(selectors.viewed) as HTMLElement
    this.viewedGrid = this.qs(selectors.viewedGrid) as HTMLElement
    this.mainResults = this.qs(selectors.mainResults) as HTMLElement
    this.header = this.el.closest('header')
    this.toggle = this.qs(selectors.toggle) as HTMLElement | null

    this.toggle?.addEventListener('click', () => (this.isOpen ? this.close() : this.open()))
    this.closeBtn.addEventListener('click', () => this.close())
    this.form.addEventListener('submit', () => rememberSearch(this.input.value))
    this.input.addEventListener('input', debounce(() => this.onQuery(), 220))
    this.clearBtn?.addEventListener('click', () => this.clearRecent())

    // Close when a result/suggestion link is clicked — Taxi navigates in place, so the
    // overlay would otherwise linger over the next page (same fix as the nav dropdown).
    this.panel.addEventListener('click', e => {
      if ((e.target as HTMLElement).closest('a')) this.close()
    })

    this.onDocClick = (e: MouseEvent) => {
      if (!this.isOpen) return
      const t = e.target as HTMLElement
      if (this.el.contains(t) || t.closest('[data-search-toggle]')) return
      this.close()
    }
    this.onKeydown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && this.isOpen) this.close()
    }
    document.addEventListener('click', this.onDocClick)
    document.addEventListener('keydown', this.onKeydown)
  }

  get isOpen() {
    return this.header?.getAttribute('data-search-open') === 'true'
  }

  open() {
    this.header?.setAttribute('data-search-open', 'true')
    this.panel.setAttribute('aria-hidden', toAriaBoolean(false))
    this.toggle?.setAttribute('aria-expanded', toAriaBoolean(true))
    this.renderRecent()
    this.renderViewed()
    this.showIdle()
    this.input.focus()
  }

  close() {
    this.header?.setAttribute('data-search-open', 'false')
    this.panel.setAttribute('aria-hidden', toAriaBoolean(true))
    if (this.toggle) {
      this.toggle.setAttribute('aria-expanded', toAriaBoolean(false))
      this.toggle.focus()
    }
    this.input.value = ''
    this.showIdle()
  }

  showIdle() {
    this.railIdle.hidden = false
    this.railResults.hidden = true
    this.viewed.hidden = this.viewedGrid.children.length === 0
    this.mainResults.hidden = true
  }

  showResults() {
    this.railIdle.hidden = true
    this.railResults.hidden = false
    this.viewed.hidden = true
    this.mainResults.hidden = false
  }

  async onQuery() {
    const q = this.input.value.trim()
    if (q.length < MIN_QUERY) {
      this.showIdle()
      return
    }

    this.abort?.abort()
    this.abort = new AbortController()
    const signal = this.abort.signal

    try {
      const { products, collections, queries } = await fetchPredictive(q, signal)
      this.railResults.innerHTML = renderRailResultsHTML(queries, collections)
      this.mainResults.innerHTML = renderMainResultsHTML(q, products)
      this.mainResults.querySelector('[data-search-view-all]')?.addEventListener('click', () => rememberSearch(q))
      this.showResults()
      if (products.length) this.updateTotal(q, signal)
    } catch (e) {
      if ((e as Error).name !== 'AbortError') console.error(e)
    }
  }

  async updateTotal(q: string, signal: AbortSignal) {
    try {
      const total = await fetchTotal(q, signal)
      if (total === null) return
      const link = this.mainResults.querySelector('[data-search-view-all]')
      if (link) link.textContent = `View all ${total} result${total === 1 ? '' : 's'}`
    } catch (e) {
      if ((e as Error).name !== 'AbortError') console.error(e)
    }
  }

  renderRecent() {
    const items = getRecent()
    this.recentWrap.hidden = !items.length
    this.popularWrap.hidden = items.length > 0
    if (items.length) this.recent.innerHTML = renderRecentHTML(items)
  }

  clearRecent() {
    try { localStorage.removeItem(RECENT_KEY) } catch { /* unavailable — nothing to clear */ }
    this.renderRecent()
    this.input.focus()
  }

  // Recently viewed — real PLP cards via the Section Rendering API (product-card-ajax),
  // so the card markup/styling is the single server-rendered source of truth.
  // Cached per handle-set; refetched only when the list changes.
  async renderViewed() {
    let handles: string[] = []
    try { handles = JSON.parse(localStorage.getItem(RV_KEY) || '[]') } catch { handles = [] }
    if (!Array.isArray(handles)) handles = []
    handles = handles.filter(Boolean).slice(0, RV_LIMIT)

    const key = handles.join(',')
    if (!handles.length) {
      this.viewedKey = ''
      this.destroyViewedCards()
      this.viewedGrid.innerHTML = ''
      this.viewed.hidden = true
      return
    }
    if (key === this.viewedKey) {
      if (!this.railResults.hidden) return
      this.viewed.hidden = this.viewedGrid.children.length === 0
      return
    }
    this.viewedKey = key

    this.viewedAbort?.abort()
    this.viewedAbort = new AbortController()
    const signal = this.viewedAbort.signal

    try {
      const cards = await Promise.all(
        handles.map(async handle => {
          try {
            const dom = await fetchDom(`/products/${handle}?section_id=product-card-ajax`, signal)
            const card = dom?.querySelector(ProductCard.SELECTOR) as HTMLElement | null
            return card ? card.outerHTML : ''
          } catch {
            return ''
          }
        })
      )
      if (signal.aborted) return
      this.destroyViewedCards()
      this.viewedGrid.innerHTML = cards.filter(Boolean).join('')
      this.viewedCards = (Array.from(this.viewedGrid.querySelectorAll(ProductCard.SELECTOR)) as HTMLElement[]).map(el => new ProductCard(el))
      if (this.railResults.hidden) this.viewed.hidden = this.viewedGrid.children.length === 0
    } catch (e) {
      if ((e as Error).name !== 'AbortError') console.error(e)
    }
  }

  destroyViewedCards() {
    this.viewedCards.forEach(c => c.destroy())
    this.viewedCards = []
  }

  destroy() {
    document.removeEventListener('click', this.onDocClick)
    document.removeEventListener('keydown', this.onKeydown)
    this.abort?.abort()
    this.viewedAbort?.abort()
    this.destroyViewedCards()
    super.destroy()
  }
}
