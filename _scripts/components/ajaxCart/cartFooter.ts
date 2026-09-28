import BaseComponent from '@/components/base'
import type { CartAPIEvent } from '@/core/cartAPI'

const selectors = {
  submit: '[type="submit"]',
  subtotalPrice: '[data-subtotal-price]'
}


export default class CartFooter extends BaseComponent {
  static TYPE = 'cart-footer'

  submit: HTMLButtonElement
  subtotalPrices: HTMLElement[]

  constructor(el: HTMLElement) {
    super(el, {
      watchCartUpdate: true,
    })

    this.submit = this.qs(selectors.submit) as HTMLButtonElement
    // The price renders in the subtotal row AND inside the checkout label ("Continue to checkout — €505")
    this.subtotalPrices = Array.from(this.qsa(selectors.subtotalPrice)) as HTMLElement[]
  }

  onCartUpdate(e: CartAPIEvent) {
    const { cart } = e.detail

    this.subtotalPrices.forEach(el => {
      el.textContent = cart.items_subtotal_price_formatted
    })

    if (cart.items.length === 0) {
      this.submit.setAttribute('disabled', 'true')
      this.submit.setAttribute('aria-disabled', 'true')
    }
    else {
      this.submit.removeAttribute('disabled')
      this.submit.removeAttribute('aria-disabled')
    }
  }
}