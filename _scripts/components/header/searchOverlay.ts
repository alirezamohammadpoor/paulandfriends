import BaseComponent from '@/components/base'
import { toAriaBoolean } from '@/core/utils/a11y'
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

export default class SearchOverlay extends BaseComponent {
  static TYPE = 'search-overlay'

  form: HTMLFormElement
  input: HTMLInputElement
  closeBtn: HTMLButtonElement
  panel: HTMLElement
  idle: HTMLElement
  results: HTMLElement
  recentWrap: HTMLElement
  recent: HTMLElement
  header: HTMLElement | null
  toggle: HTMLElement | null

  private onDocClick: (e: MouseEvent) => void
  private onKeydown: (e: KeyboardEvent) => void
  private abort: AbortController | null = null

  constructor(el: HTMLElement) {
    super(el)

    this.form = this.qs(SEARCH_SELECTORS.form) as HTMLFormElement
    this.input = this.qs(SEARCH_SELECTORS.input) as HTMLInputElement
    this.closeBtn = this.qs(SEARCH_SELECTORS.close) as HTMLButtonElement
    this.panel = this.qs('[data-search-panel]') as HTMLElement
    this.idle = this.qs(SEARCH_SELECTORS.idle) as HTMLElement
    this.results = this.qs(SEARCH_SELECTORS.results) as HTMLElement
    this.recentWrap = this.qs(SEARCH_SELECTORS.recentWrap) as HTMLElement
    this.recent = this.qs(SEARCH_SELECTORS.recent) as HTMLElement
    this.header = this.el.closest('header')
    this.toggle = this.qs('[data-search-toggle]') as HTMLElement | null

    this.toggle?.addEventListener('click', () => (this.isOpen ? this.close() : this.open()))
    this.closeBtn.addEventListener('click', () => this.close())
    this.form.addEventListener('submit', () => rememberSearch(this.input.value))
    this.input.addEventListener('input', debounce(() => this.onQuery(), 220))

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
    this.idle.hidden = false
    this.results.hidden = true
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
      const { products, collections } = await fetchPredictive(q, signal)
      this.results.innerHTML = renderResultsHTML(q, products, collections)
      this.results.querySelector('[data-search-view-all]')?.addEventListener('click', () => rememberSearch(q))
      this.idle.hidden = true
      this.results.hidden = false
      this.updateTotal(q, signal)
    } catch (e) {
      if ((e as Error).name !== 'AbortError') console.error(e)
    }
  }

  async updateTotal(q: string, signal: AbortSignal) {
    try {
      const total = await fetchTotal(q, signal)
      if (total === null) return
      const link = this.results.querySelector('[data-search-view-all]')
      if (link) link.textContent = `View all ${total} product${total === 1 ? '' : 's'}`
    } catch (e) {
      if ((e as Error).name !== 'AbortError') console.error(e)
    }
  }

  renderRecent() {
    const items = getRecent()
    if (!items.length) {
      this.recentWrap.hidden = true
      return
    }
    this.recent.innerHTML = renderRecentHTML(items)
    this.recentWrap.hidden = false
  }

  destroy() {
    document.removeEventListener('click', this.onDocClick)
    document.removeEventListener('keydown', this.onKeydown)
    this.abort?.abort()
    super.destroy()
  }
}
