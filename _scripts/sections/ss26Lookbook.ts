import BaseSection from '@/sections/base'
import CartAPI from '@/core/cartAPI'
import { toAriaBoolean } from '@/core/utils/a11y'

const selectors = {
  trigger: '[data-look-trigger]',
  drawer: '[data-look-drawer]',
  panel: '[data-look-drawer-panel]',
  backdrop: '[data-look-drawer-backdrop]',
  close: '[data-look-drawer-close]',
  lookPanel: '[data-look-panel]',
  item: '[data-look-item]',
  add: '[data-look-add]',
  sizeHint: '[data-look-size-hint]',
  variant: '[data-look-variant]',
  addAll: '[data-look-add-all]',
  hotspot: '.ss26-hotspot'
}

// One-shot hotspot beat on first view (see _ss26.css) — 90ms apart within a look
const HOTSPOT_STAGGER_MS = 90

// SS26 lookbook — Figma 753:341. Shop-the-look drawer: right drawer ≥md, bottom
// sheet below (pure CSS). Size chips are always visible and select (aria-pressed);
// "Add to cart" commits the selected variant; "Add all" adds each product's first
// available variant. Triggers = bottom-right badge on every look image.
export default class SS26LookbookSection extends BaseSection {
  static TYPE = 'ss26-lookbook'

  drawer: HTMLElement | null
  hotspotObserver: IntersectionObserver | null
  #onClick: (e: MouseEvent) => void
  #onKeydown: (e: KeyboardEvent) => void

  constructor(container: HTMLElement) {
    super(container)

    this.drawer = this.qs(selectors.drawer) as HTMLElement | null

    this.#onClick = (e: MouseEvent) => this.handleClick(e)
    this.#onKeydown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && this.isOpen) this.close()
    }
    this.container.addEventListener('click', this.#onClick)
    document.addEventListener('keydown', this.#onKeydown)

    this.hotspotObserver = null
    this.observeHotspots()
  }

  // Each dot beats once when it first scrolls into view, staggered by its order within
  // its own look image. Reduced motion is handled in CSS (the animation is dropped).
  observeHotspots() {
    const hotspots = this.qsa(selectors.hotspot) as HTMLElement[]
    if (!hotspots.length || !('IntersectionObserver' in window)) return

    hotspots.forEach(el => {
      const siblings = [...(el.parentElement?.querySelectorAll(selectors.hotspot) ?? [])]
      el.style.setProperty('--beat-delay', `${Math.max(0, siblings.indexOf(el)) * HOTSPOT_STAGGER_MS}ms`)
    })

    this.hotspotObserver = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (!entry.isIntersecting) return
        entry.target.classList.add('is-revealed')
        this.hotspotObserver?.unobserve(entry.target)
      })
    }, { threshold: 1 })

    hotspots.forEach(el => this.hotspotObserver!.observe(el))
  }

  get isOpen() {
    return this.drawer?.getAttribute('aria-hidden') === 'false'
  }

  handleClick(e: MouseEvent) {
    const t = e.target as HTMLElement

    const trigger = t.closest(selectors.trigger) as HTMLElement | null
    if (trigger) {
      this.open(trigger.dataset.lookTrigger || '0')
      return
    }
    if (!this.drawer) return

    if (t.closest(selectors.close) || t === this.drawer.querySelector(selectors.backdrop)) {
      this.close()
      return
    }

    const variantBtn = t.closest(selectors.variant) as HTMLButtonElement | null
    if (variantBtn && !variantBtn.disabled) {
      this.selectVariant(variantBtn)
      return
    }

    const addBtn = t.closest(selectors.add) as HTMLButtonElement | null
    if (addBtn) {
      this.addSelected(addBtn)
      return
    }

    const addAll = t.closest(selectors.addAll) as HTMLElement | null
    if (addAll) {
      this.addAll(addAll)
    }
  }

  open(index: string) {
    if (!this.drawer) return
    this.drawer.querySelectorAll(selectors.lookPanel).forEach(p => {
      p.classList.toggle('hidden', (p as HTMLElement).dataset.lookPanel !== index)
    })
    this.drawer.setAttribute('aria-hidden', toAriaBoolean(false))
    this.drawer.classList.remove('pointer-events-none')
    document.body.classList.add('overflow-hidden')
  }

  close() {
    if (!this.drawer) return
    this.drawer.setAttribute('aria-hidden', toAriaBoolean(true))
    this.drawer.classList.add('pointer-events-none')
    document.body.classList.remove('overflow-hidden')
  }

  // Chip click = select (multi-size only; One Size chips are static/pressed).
  // Re-arms an "Added" button and clears any no-size nudge.
  selectVariant(btn: HTMLButtonElement) {
    const item = btn.closest(selectors.item) as HTMLElement
    const chips = item.querySelectorAll(selectors.variant) as NodeListOf<HTMLButtonElement>
    if (chips.length > 1) {
      chips.forEach(c => c.setAttribute('aria-pressed', toAriaBoolean(c === btn)))
    }
    item.querySelector(selectors.sizeHint)?.classList.replace('text-ink', 'text-muted')
    this.resetAdd(item)
  }

  async addSelected(btn: HTMLButtonElement) {
    const item = btn.closest(selectors.item) as HTMLElement
    const selected = item.querySelector(`${selectors.variant}[aria-pressed="true"]`) as HTMLButtonElement | null
    if (!selected) {
      // no size picked — nudge: helper goes ink
      item.querySelector(selectors.sizeHint)?.classList.replace('text-muted', 'text-ink')
      return
    }
    try {
      btn.classList.add('opacity-40', 'pointer-events-none')
      await CartAPI.addItems([Number(selected.dataset.lookVariant)], { silentAdd: true })
      btn.textContent = 'Added'
      btn.classList.remove('opacity-40', 'underline')
      btn.classList.add('text-muted')
      // stays "Added" (and inert) until another chip is picked; drawer stays open
    } catch (err) {
      console.error(err)
      btn.classList.remove('opacity-40', 'pointer-events-none')
    }
  }

  resetAdd(item: HTMLElement) {
    const add = item.querySelector(selectors.add) as HTMLButtonElement | null
    if (!add || add.textContent !== 'Added') return
    add.textContent = 'Add to cart'
    add.classList.remove('text-muted', 'pointer-events-none')
    add.classList.add('underline')
  }

  async addAll(btn: HTMLElement) {
    const ids = (btn.dataset.lookAddAll || '').split(',').map(Number).filter(Boolean)
    if (!ids.length) return
    const label = btn.querySelector('[data-label]') as HTMLElement | null
    try {
      btn.classList.add('opacity-60', 'pointer-events-none')
      if (label) label.textContent = 'Adding…'
      await CartAPI.addItems(ids, { silentAdd: true })
      if (label) label.textContent = 'Added'
      // stay open
    } catch (err) {
      console.error(err)
      if (label) label.textContent = 'Add all'
    } finally {
      btn.classList.remove('opacity-60', 'pointer-events-none')
    }
  }

  onUnload(e: Parameters<BaseSection['onUnload']>[0]) {
    this.container.removeEventListener('click', this.#onClick)
    document.removeEventListener('keydown', this.#onKeydown)
    document.body.classList.remove('overflow-hidden')
    this.hotspotObserver?.disconnect()
    this.hotspotObserver = null
    super.onUnload(e)
  }
}
