import type { LiteVariant } from '@/types/shopify'
import BaseComponent from '@/components/base'
import { getAppString } from '@/core/utils/string'
import { prefersReducedMotion } from '@/core/utils/a11y'

const selectors = {
  label: '[data-label]',
  atcError: '[data-atc-error]'
}

export default class ATCButton extends BaseComponent {
  static TYPE = 'atc-button'

  declare el: HTMLButtonElement;

  tempText: string | null
  label: HTMLElement
  errorEl: HTMLElement | null
  successTimeoutId: ReturnType<typeof setTimeout> | null
  morphTimeoutId: ReturnType<typeof setTimeout> | null

  constructor(el: HTMLButtonElement) {
    super(el)

    this.tempText = null
    this.successTimeoutId = null
    this.morphTimeoutId = null

    this.label = this.qs(selectors.label) as HTMLElement
    this.errorEl = this.el.closest('form')?.querySelector(selectors.atcError) ?? null

    if (!this.label) {
      console.warn('No label found')
    }
  }

  destroy() {
    window.clearTimeout(this.successTimeoutId)
    window.clearTimeout(this.morphTimeoutId)

    super.destroy()
  }

  /**
   * Updates the DOM state of the add to cart button based on the given variant.
   * Label is just "Add to bag" — the price lives under the product title, not in the button.
   *
   * @param variant - LiteVariant object
   */
  update(variant: LiteVariant, complete = true) {
    let isDisabled = true
    let labelText: string

    if (variant) {
      isDisabled = !variant.available
      labelText = variant.available ? 'Add to bag' : 'Sold out — choose another size'
    }
    else if (!complete) {
      // Selection incomplete (e.g. size not chosen yet) — hold ATC behind an explicit choice.
      labelText = 'Select size'
    }
    else {
      // Every option chosen but no such variant exists.
      labelText = getAppString('unavailable', 'Unavailable')
    }

    this.el.disabled = isDisabled
    this.label.textContent = labelText
  }

  // Morph the label to `text` — blur-fade out, swap, fade back in (Emil: mask the swap with blur).
  // Instant under reduced motion.
  setLabel(text: string) {
    if (prefersReducedMotion()) {
      this.label.textContent = text
      return
    }
    window.clearTimeout(this.morphTimeoutId)
    this.el.setAttribute('data-morphing', 'true')
    this.morphTimeoutId = setTimeout(() => {
      this.label.textContent = text
      this.el.setAttribute('data-morphing', 'false')
    }, 140) // matches the blur-fade-out duration in _product.css
  }

  onAddStart() {
    this.errorEl?.setAttribute('hidden', '')
    this.tempText = this.label.textContent // save the original label
    this.setLabel(getAppString('adding', 'Adding...'))
  }

  onAddSuccess() {
    this.setLabel(getAppString('added', 'Added!'))

    this.successTimeoutId = setTimeout(() => {
      this.setLabel(this.tempText)
      this.tempText = null
    }, 1000)
  }

  onAddFail(_error?: Error) {
    this.setLabel(this.tempText)
    this.errorEl?.removeAttribute('hidden') // Figma 364:56 - error line replaces the stock note
  }
}
