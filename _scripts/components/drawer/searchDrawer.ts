import Drawer from '@/components/drawer'
import { BREAKPOINTS } from '@/core/breakpointsController'
import {
  SEARCH_SELECTORS,
  MIN_QUERY,
  debounce,
  fetchPredictive,
  fetchTotal,
  renderResultsHTML,
  getRecent,
  renderRecentHTML,
  rememberSearch
} from '@/components/search/predictiveSearch'

// Mobile search drawer (right-origin, like the cart). Reuses the shared predictive engine.
// maxBreakpoint: md → auto-closes on desktop, where the inline header search takes over.
export default class SearchDrawer extends Drawer {
  static TYPE = 'search-drawer'

  form: HTMLFormElement | null
  input: HTMLInputElement | null
  idle: HTMLElement | null
  results: HTMLElement | null
  recentWrap: HTMLElement | null
  recent: HTMLElement | null

  private abort: AbortController | null = null
  private onInput: () => void
  private onResultClick: (e: MouseEvent) => void

  constructor(el: HTMLElement) {
    super(el, { maxBreakpoint: BREAKPOINTS.md })

    this.form = this.qs(SEARCH_SELECTORS.form) as HTMLFormElement | null
    this.input = this.qs(SEARCH_SELECTORS.input) as HTMLInputElement | null
    this.idle = this.qs(SEARCH_SELECTORS.idle) as HTMLElement | null
    this.results = this.qs(SEARCH_SELECTORS.results) as HTMLElement | null
    this.recentWrap = this.qs(SEARCH_SELECTORS.recentWrap) as HTMLElement | null
    this.recent = this.qs(SEARCH_SELECTORS.recent) as HTMLElement | null

    this.form?.addEventListener('submit', () => rememberSearch(this.input?.value || ''))

    this.onInput = debounce(() => this.onQuery(), 220)
    this.input?.addEventListener('input', this.onInput)

    // Close the drawer when a result / suggestion link is tapped (Taxi navigates in place).
    this.onResultClick = (e: MouseEvent) => {
      if ((e.target as HTMLElement).closest('[data-search-results] a, [data-search-idle] a')) this.close()
    }
    this.el.addEventListener('click', this.onResultClick)
  }

  open() {
    super.open()
    this.renderRecent()
    this.showIdle()
    this.input?.focus()
  }

  close() {
    super.close()
    if (this.input) this.input.value = ''
    this.showIdle()
  }

  showIdle() {
    if (this.idle) this.idle.hidden = false
    if (this.results) this.results.hidden = true
  }

  async onQuery() {
    if (!this.input || !this.results) return

    const q = this.input.value.trim()
    if (q.length < MIN_QUERY) {
      this.showIdle()
      return
    }

    this.abort?.abort()
    this.abort = new AbortController()
    const signal = this.abort.signal

    try {
      const { products, collections } = await fetchPredictive(q, signal)
      this.results.innerHTML = renderResultsHTML(q, products, collections, { limit: 10, columns: 2, brandsFirst: true })
      this.results.querySelector('[data-search-view-all]')?.addEventListener('click', () => rememberSearch(q))
      if (this.idle) this.idle.hidden = true
      this.results.hidden = false
      this.updateTotal(q, signal)
    } catch (e) {
      if ((e as Error).name !== 'AbortError') console.error(e)
    }
  }

  async updateTotal(q: string, signal: AbortSignal) {
    try {
      const total = await fetchTotal(q, signal)
      if (total === null || !this.results) return
      const link = this.results.querySelector('[data-search-view-all]')
      if (link) link.textContent = `View all ${total} product${total === 1 ? '' : 's'}`
    } catch (e) {
      if ((e as Error).name !== 'AbortError') console.error(e)
    }
  }

  renderRecent() {
    if (!this.recentWrap || !this.recent) return
    const items = getRecent()
    if (!items.length) {
      this.recentWrap.hidden = true
      return
    }
    this.recent.innerHTML = renderRecentHTML(items)
    this.recentWrap.hidden = false
  }

  destroy() {
    this.input?.removeEventListener('input', this.onInput)
    this.el.removeEventListener('click', this.onResultClick)
    this.abort?.abort()
    super.destroy()
  }
}
