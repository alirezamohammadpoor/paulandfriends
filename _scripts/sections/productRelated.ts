import type { ThemeEditorSectionUnloadEvent } from '@/types/shopify'
import { fetchDom } from '@/core/utils/dom'
import { toAriaBoolean } from '@/core/utils/a11y'

import BaseSection from '@/sections/base'
import ProductCard from '@/components/product/productCard'

const RV_KEY = 'pf:recently-viewed'

const selectors = {
  grid: '[data-cross-grid]',
  tab: '[data-tab]'
}

// Cross-sell band. `outfit` mode is server-rendered "Wear it with" (curated).
// `standard` mode toggles a server-rendered "Related" grid with a lazily
// fetched "Recently viewed" grid (handles read from localStorage). PLP-style
// grid — no scroller.
export default class ProductRelatedSection extends BaseSection {
  static TYPE = 'product-related'

  mode: string
  currentHandle: string
  cardUrlBase: string
  grid: HTMLElement | null | undefined
  tabs: HTMLElement[]
  productCards: ProductCard[]
  relatedHTML: string
  recentHTML: string | null
  #abortController: AbortController | null

  constructor(container: HTMLElement) {
    super(container)

    this.mode = this.container.getAttribute('data-mode') || 'standard'
    this.currentHandle = this.container.getAttribute('data-current-handle') || ''
    this.cardUrlBase = (this.container.getAttribute('data-card-url-base') || '/').replace(/\/$/, '')
    this.recentHTML = null
    this.#abortController = null
    this.tabs = []
    this.onTabClick = this.onTabClick.bind(this)

    this.grid = this.qs(selectors.grid) as HTMLElement | undefined
    this.productCards = this.instantiateCards()
    this.relatedHTML = this.grid?.innerHTML ?? ''

    if (this.mode === 'standard') {
      this.tabs = this.qsa(selectors.tab)
      this.tabs.forEach(t => t.addEventListener('click', this.onTabClick))
    }
  }

  instantiateCards(): ProductCard[] {
    if (!this.grid) return []
    return this.qsa(ProductCard.SELECTOR, this.grid as HTMLElement).map(el => new ProductCard(el))
  }

  destroyCards() {
    this.productCards.forEach(c => c.destroy())
    this.productCards = []
  }

  onTabClick(e: Event) {
    const tab = e.currentTarget as HTMLElement
    if (tab.getAttribute('aria-selected') === 'true') return

    this.tabs.forEach(t => {
      const active = t === tab
      t.classList.toggle('is-active', active)
      t.setAttribute('aria-selected', toAriaBoolean(active))
    })

    if (tab.getAttribute('data-tab') === 'recent') this.showRecent()
    else this.swap(this.relatedHTML)
  }

  async showRecent() {
    if (this.recentHTML === null) {
      this.recentHTML = await this.fetchRecent()
    }
    this.swap(
      this.recentHTML ||
        '<p class="col-span-full text-ui text-muted py-6">Nothing viewed yet — pieces you look at will show up here.</p>'
    )
  }

  swap(html: string) {
    if (!this.grid) return
    this.destroyCards()
    this.grid.innerHTML = html
    this.productCards = this.instantiateCards()
  }

  async fetchRecent(): Promise<string> {
    let handles: string[] = []
    try {
      const raw = localStorage.getItem(RV_KEY)
      handles = raw ? JSON.parse(raw) : []
    } catch {
      handles = []
    }
    if (!Array.isArray(handles)) handles = []
    handles = handles.filter(h => h && h !== this.currentHandle).slice(0, 4)
    if (!handles.length) return ''

    this.#abortController?.abort()
    this.#abortController = new AbortController()
    const signal = this.#abortController.signal

    const cards = await Promise.all(
      handles.map(async handle => {
        try {
          const dom = await fetchDom(`${this.cardUrlBase}/products/${handle}?section_id=product-card-ajax`, signal)
          const card = dom?.querySelector(ProductCard.SELECTOR) as HTMLElement | null
          return card ? card.outerHTML : ''
        } catch {
          return ''
        }
      })
    )
    return cards.filter(Boolean).join('')
  }

  onUnload(e: ThemeEditorSectionUnloadEvent) {
    this.#abortController?.abort()
    this.#abortController = null
    this.tabs.forEach(t => t.removeEventListener('click', this.onTabClick))
    this.destroyCards()

    super.onUnload(e)
  }
}
