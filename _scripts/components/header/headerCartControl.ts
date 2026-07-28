import BaseComponent from '@/components/base'
import { prefersReducedMotion } from '@/core/utils/a11y'
import type { CartAPIEvent } from '@/core/cartAPI'

const selectors = {
  count: '[data-count]'
}

const classes = {
  hasItems: 'has-items'
}

export default class HeaderCartControl extends BaseComponent {
  static TYPE = 'header-cart-control'

  counts: HTMLElement[]

  constructor(el: HTMLElement) {
    super(el, {
      watchCartUpdate: true,
    })

    this.counts = this.qsa(selectors.count) as HTMLElement[]
  }

  onCartUpdate(e: CartAPIEvent) {
    const { cart } = e.detail

    const previous = this.counts[0]?.innerText
    const next = cart.item_count.toString()

    this.counts.forEach(c => { c.innerText = next })
    this.el.classList.toggle(classes.hasItems, cart.item_count > 0)

    // Subtle bump when the count actually changes (e.g. add to bag) — confirms the cart heard
    // the action. WAAPI keeps it hardware-accelerated and self-cleaning; skipped on reduced motion.
    if (next !== previous && !prefersReducedMotion()) {
      this.counts.forEach(c => c.animate(
        [
          { transform: 'scale(1)' },
          { transform: 'scale(1.22)' },
          { transform: 'scale(1)' }
        ],
        { duration: 260, easing: 'cubic-bezier(0.23, 1, 0.32, 1)' }
      ))
    }
  }
}