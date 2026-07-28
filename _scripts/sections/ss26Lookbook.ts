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
  sizes: '[data-look-sizes]',
  variant: '[data-look-variant]',
  addAll: '[data-look-add-all]'
}

// SS26 lookbook — Figma 753:341. Shop-the-look drawer: right drawer ≥md, bottom
// sheet below (pure CSS). "+ Add" reveals the inline size row; picking a size adds
// and collapses the row; "Add all" adds each product's first available variant.
export default class SS26LookbookSection extends BaseSection {
  static TYPE = 'ss26-lookbook'

  drawer: HTMLElement | null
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

    const addBtn = t.closest(selectors.add) as HTMLElement | null
    if (addBtn) {
      // reveal this item's size row, swap the affordance away (Figma 756:387)
      const item = addBtn.closest(selectors.item) as HTMLElement
      item.querySelector(selectors.sizes)?.classList.remove('hidden')
      addBtn.classList.add('hidden')
      return
    }

    const variantBtn = t.closest(selectors.variant) as HTMLButtonElement | null
    if (variantBtn && !variantBtn.disabled) {
      this.addVariant(variantBtn)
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
    // reset any revealed size rows
    this.drawer.querySelectorAll(selectors.sizes).forEach(s => s.classList.add('hidden'))
    this.drawer.querySelectorAll(selectors.add).forEach(a => a.classList.remove('hidden'))
  }

  async addVariant(btn: HTMLButtonElement) {
    const item = btn.closest(selectors.item) as HTMLElement
    try {
      btn.classList.add('opacity-40', 'pointer-events-none')
      await CartAPI.addItems([Number(btn.dataset.lookVariant)], { silentAdd: true })
      // confirm + collapse (annotated flow from the size-picker state)
      const sizes = item.querySelector(selectors.sizes) as HTMLElement
      sizes.classList.add('hidden')
      const add = item.querySelector(selectors.add) as HTMLElement | null
      if (add) {
        add.textContent = 'Added'
        add.classList.remove('hidden', 'underline')
        add.classList.add('text-muted', 'pointer-events-none')
      }
      // stay open — the shopper may want more of the look
    } catch (err) {
      console.error(err)
      btn.classList.remove('opacity-40', 'pointer-events-none')
    }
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
    super.onUnload(e)
  }
}
