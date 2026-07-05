import { fetchDom } from '@/core/utils/dom'
import { toAriaBoolean } from '@/core/utils/a11y'

const selectors = {
  form: '[data-filter-form]',
  count: '[data-filter-count]',
  resultsCount: '[data-results-count]',
  submit: '[type="submit"]'
}

const DEBOUNCE_MS = 300

/**
 * Live "Apply — N items" count (Figma 69:78). As filters are ticked, fetch the
 * collection section with the pending filter params and read the would-be count
 * (Shopify computes collection.products_count from the URL filter params), then
 * update every [data-filter-count] in the live panel + bar. Reuses the theme's
 * fetchDom + section_id rendering. Stale requests are aborted.
 */
export default class FilterCount {
  container: HTMLElement
  sectionId: string
  baseUrl: string
  form: HTMLFormElement | null
  counts: HTMLElement[]
  submits: HTMLButtonElement[]

  private abort: AbortController | null = null
  private timer: ReturnType<typeof setTimeout> | null = null
  private onChangeBound: () => void

  constructor(container: HTMLElement, sectionId: string, baseUrl: string) {
    this.container = container
    this.sectionId = sectionId
    this.baseUrl = baseUrl

    this.form = container.querySelector(selectors.form)
    this.counts = Array.from(container.querySelectorAll(selectors.count))
    this.submits = this.form ? Array.from(this.form.querySelectorAll(selectors.submit)) : []

    this.onChangeBound = () => this.schedule()

    if (this.form) {
      this.form.addEventListener('change', this.onChangeBound)
    }
  }

  private schedule() {
    if (this.timer) clearTimeout(this.timer)
    this.timer = setTimeout(() => this.update(), DEBOUNCE_MS)
  }

  private async update() {
    if (!this.form) return

    this.abort?.abort()
    this.abort = new AbortController()

    const params = new URLSearchParams()
    new FormData(this.form).forEach((value, key) => {
      if (typeof value === 'string' && value !== '') params.append(key, value)
    })
    params.set('section_id', this.sectionId)

    const url = new URL(`${this.baseUrl}?${params.toString()}`, window.location.origin)

    this.setBusy(true)

    const dom = await fetchDom(url, this.abort.signal)

    // undefined => aborted or network error; leave the current count untouched
    if (dom) {
      const source = dom.querySelector(selectors.resultsCount)
      const next = source?.textContent?.trim()
      if (next) this.counts.forEach(el => { el.textContent = next })
    }

    this.setBusy(false)
  }

  private setBusy(busy: boolean) {
    this.submits.forEach(el => el.setAttribute('aria-busy', toAriaBoolean(busy)))
  }

  /**
   * Re-query counts and submit buttons after the filter form innerHTML has been
   * swapped (collection.ts `applyFilterUrl`). The form element itself survives
   * the swap so the change listener on `this.form` stays live; only the
   * descendant nodes are orphaned.
   */
  refresh() {
    this.counts = Array.from(this.container.querySelectorAll(selectors.count))
    this.submits = this.form ? Array.from(this.form.querySelectorAll(selectors.submit)) : []
  }

  destroy() {
    this.form?.removeEventListener('change', this.onChangeBound)
    this.abort?.abort()
    if (this.timer) clearTimeout(this.timer)
  }
}
