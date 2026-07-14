import { BREAKPOINTS } from '@/core/breakpointsController'
import { fetchDom } from '@/core/utils/dom'
import type { ThemeEditorSectionUnloadEvent } from '@/types/shopify'

import ResultsSection from '@/sections/results'
import ResultsDisplay from '@/components/results/resultsDisplay'
import FilterCount from '@/components/results/filterCount'

export default class CollectionSection extends ResultsSection {
  static TYPE = 'collection'

  baseUrl: string
  filterCount: FilterCount
  scrim: HTMLElement | null | undefined
  onScrimClick: () => void
  filterGroups: HTMLDetailsElement[]
  mdQuery: MediaQueryList
  onMdChange: () => void
  onFilterSubmit: (e: Event) => void
  onContainerClick: (e: MouseEvent) => void
  filterAbort: AbortController | null
  filterToggleEl: HTMLDetailsElement | null | undefined
  onFilterToggle: (() => void) | undefined
  filterbarEl: HTMLElement | null | undefined
  filterCloseTimer: number

  constructor(container: HTMLElement) {
    super(container)

    this.baseUrl = container.getAttribute('data-collection-url') || window.location.pathname
    this.filterCount = new FilterCount(container, this.id, this.baseUrl)
    this.filterAbort = null

    // Clicking the desktop backdrop closes the expand-down filter panel
    const filter = this.qs('.collection-filter') as HTMLDetailsElement | undefined
    this.scrim = this.qs('[data-filter-scrim]') as HTMLElement | undefined
    this.onScrimClick = () => { if (filter) filter.open = false }
    this.scrim?.addEventListener('click', this.onScrimClick)

    // Mobile: filter groups open collapsed; desktop keeps them expanded (server-rendered `open`).
    this.filterGroups = this.qsa('.collection-panel__groups > details') as HTMLDetailsElement[]
    this.mdQuery = window.matchMedia(`(min-width: ${BREAKPOINTS.md}px)`)
    this.onMdChange = this.applyFilterGroupState.bind(this)
    this.mdQuery.addEventListener('change', this.onMdChange)
    this.applyFilterGroupState()

    // Filter panel — relocate out of the narrow left flex column so it renders as a full-width,
    // in-flow accordion that pushes the grid down (Figma ref) instead of an absolute overlay.
    // Native <details> hide no longer applies once moved, so we mirror open state to data-open.
    this.filterToggleEl = filter
    this.filterbarEl = this.qs('.collection-filterbar') as HTMLElement | undefined
    this.filterCloseTimer = 0
    const filterPanel = this.qs('.collection-panel--filter') as HTMLElement | undefined
    const barContainer = this.qs('.collection-filterbar .container') as HTMLElement | undefined
    if (filter && filterPanel && barContainer) {
      const chips = this.qs('[data-filter-chips]')
      if (chips && chips.parentElement === barContainer) barContainer.insertBefore(filterPanel, chips)
      else barContainer.appendChild(filterPanel)
      this.onFilterToggle = () => {
        const open = filter.open
        filterPanel.setAttribute('data-open', open ? 'true' : 'false')
        // Hold the bar's stacking lift above the header for the WHOLE drawer lifecycle. The drawer
        // + backdrop are position:fixed but stack inside the bar (`relative z-2`), so releasing the
        // lift the instant [open] clears would drop the still-animating 450ms close behind the
        // header — the leak. Set it on open; on close keep it until the slide-out finishes.
        if (this.filterbarEl) {
          window.clearTimeout(this.filterCloseTimer)
          if (open) this.filterbarEl.setAttribute('data-drawer-active', 'true')
          else this.filterCloseTimer = window.setTimeout(() => this.filterbarEl?.setAttribute('data-drawer-active', 'false'), 460)
        }
      }
      filter.addEventListener('toggle', this.onFilterToggle)
      this.onFilterToggle()
    }

    // In-place filtering — Apply / Sort / chip-remove / Clear update the grid without a full reload.
    // (Sort + chip + clear links carry data-taxi-ignore so Taxi doesn't navigate; we AJAX instead,
    //  falling back to a native navigation if JS is unavailable.)
    this.onFilterSubmit = this.handleFilterSubmit.bind(this)
    this.onContainerClick = this.handleContainerClick.bind(this)
    this.container.addEventListener('submit', this.onFilterSubmit)
    this.container.addEventListener('click', this.onContainerClick)
  }

  // Drawer accordion — all groups start collapsed; the user expands (multiple allowed).
  applyFilterGroupState() {
    this.filterGroups.forEach(d => { d.open = false })
  }

  handleFilterSubmit(e: Event) {
    const form = (e.target as HTMLElement)?.closest('[data-filter-form]') as HTMLFormElement | null
    if (!form) return

    e.preventDefault()

    const params = new URLSearchParams()
    new FormData(form).forEach((v, k) => { if (typeof v === 'string' && v) params.append(k, v) })
    const url = params.toString() ? `${this.baseUrl}?${params}` : this.baseUrl

    this.closeDetails('.collection-filter')
    this.applyFilterUrl(url)
  }

  handleContainerClick(e: MouseEvent) {
    const link = (e.target as HTMLElement)?.closest('a[data-filter-remove], a[data-filter-clear], .collection-sort a') as HTMLAnchorElement | null
    if (!link) return

    const href = link.getAttribute('href')
    if (!href) return

    e.preventDefault()

    let target = href
    if (link.closest('.collection-sort')) {
      // Merge the chosen sort into the CURRENT params so active filters are preserved
      const sortBy = new URL(href, window.location.origin).searchParams.get('sort_by')
      const u = new URL(window.location.href)
      if (sortBy) u.searchParams.set('sort_by', sortBy)
      target = u.pathname + u.search
      this.closeDetails('.collection-sort')
    }
    if (link.matches('[data-filter-clear]')) this.closeDetails('.collection-filter')

    this.applyFilterUrl(target)
  }

  closeDetails(selector: string) {
    const d = this.qs(selector) as HTMLDetailsElement | undefined
    if (d) d.open = false
  }

  async applyFilterUrl(url: string) {
    this.filterAbort?.abort()
    this.filterAbort = new AbortController()
    const signal = this.filterAbort.signal

    const fetchUrl = new URL(url, window.location.origin)
    fetchUrl.searchParams.set('section_id', this.id)

    // fetchDom swallows fetch/HTTP errors and resolves to undefined (it never throws), so the
    // failure fallback lives here: navigate on a genuine failure, stay put on an abort (a newer
    // filter superseded this one).
    const dom = await fetchDom(fetchUrl, signal)
    if (!dom) {
      if (!signal.aborted) window.location.href = url
      return
    }

    const newSection = dom.getElementById(this.parentId) || dom.querySelector(`[data-section-id="${this.id}"]`)
    if (!newSection) { window.location.href = url; return }

    // 1. Product grid — fade-swap (reuses the same path as search / load-more)
    const newResults = newSection.querySelector<HTMLElement>(ResultsDisplay.SELECTOR)
    if (newResults) this.resultsDisplay.replace(newResults)

    // 2. Filter form internals (groups / checkboxes / active badges / Apply count). Swapping
    //    innerHTML keeps the <form> element (so FilterCount's change listener survives) and the
    //    parent <details> open state.
    const liveForm = this.qs('[data-filter-form]')
    const newForm = newSection.querySelector('[data-filter-form]')
    if (liveForm && newForm) {
      liveForm.innerHTML = newForm.innerHTML
      // Re-query the FilterCount's cached count/submit nodes — they were orphaned by the swap.
      this.filterCount.refresh()
    }

    // 3. Active-filter chips grid (insert / replace / remove)
    this.syncChips(newSection)

    // 4. Sort options — replace the <ul> only so the <details> element survives
    const liveSortUl = this.qs('.collection-sort ul')
    const newSortUl = newSection.querySelector('.collection-sort ul')
    if (liveSortUl && newSortUl) liveSortUl.innerHTML = newSortUl.innerHTML

    // 5. Counts (sr-only source + centre label + mobile header)
    const count = newSection.querySelector('[data-results-count]')?.textContent?.trim()
    if (count) this.qsa('[data-results-count], [data-filter-count]').forEach(el => { el.textContent = count })

    // 6. Keep the URL shareable / refreshable. replaceState (not push) avoids fighting Taxi's
    //    popstate-driven router; trade-off is the back button leaves the collection rather than
    //    stepping back through filter states.
    history.replaceState({}, '', url)

    // 7. Re-apply the mobile group collapse — the form innerHTML swap replaced the <details> groups.
    this.filterGroups = this.qsa('.collection-panel__groups > details') as HTMLDetailsElement[]
    this.applyFilterGroupState()
  }

  syncChips(newSection: Element | Document) {
    const liveChips = this.qs('[data-filter-chips]')
    const newChips = newSection.querySelector('[data-filter-chips]')

    if (newChips) {
      const clone = newChips.cloneNode(true) as HTMLElement
      if (liveChips) liveChips.replaceWith(clone)
      else this.qs('.collection-filterbar .container')?.appendChild(clone)
    }
    else if (liveChips) {
      liveChips.remove()
    }
  }

  onUnload(e: ThemeEditorSectionUnloadEvent) {
    this.scrim?.removeEventListener('click', this.onScrimClick)
    if (this.filterToggleEl && this.onFilterToggle) this.filterToggleEl.removeEventListener('toggle', this.onFilterToggle)
    this.mdQuery?.removeEventListener('change', this.onMdChange)
    this.container.removeEventListener('submit', this.onFilterSubmit)
    this.container.removeEventListener('click', this.onContainerClick)
    this.filterAbort?.abort()
    window.clearTimeout(this.filterCloseTimer)
    this.filterCount?.destroy()
    super.onUnload(e)
  }
}
