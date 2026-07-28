import { getQueryParams } from '@/core/utils'
import type { LiteCart } from '@/types/shopify'
import type { CartAPIEvent } from '@/core/cartAPI'
import CartAPI from '@/core/cartAPI'

import BaseSection from '@/sections/base'
import AJAXCart from '@/components/ajaxCart'

const selectors = {
  cartJson: '[data-cart-json]',
  cartCount: '[data-cart-count]'
}

export default class AJAXCartSection extends BaseSection {
  static TYPE = 'ajax-cart'

  ajaxCart: AJAXCart

  private onCartUpdateBound: (e: Event) => void

  constructor(container: HTMLElement) {
    super(container)

    const cartJsonEl = this.qs(selectors.cartJson)

    if (!cartJsonEl?.textContent) {
      throw new Error('Cart JSON element not found')
    }

    const cartData: LiteCart = JSON.parse(cartJsonEl.textContent)

    this.ajaxCart = new AJAXCart(this.qs(AJAXCart.SELECTOR), cartData)

    // Keep the drawer header "Bag (N)" count live (Figma 49:243) — nothing else writes it
    this.onCartUpdateBound = (e: Event) => {
      const { cart } = (e as CartAPIEvent).detail
      // container.querySelector, NOT the scoped qs — the count sits inside the ajax-cart
      // component boundary, which scoped queries deliberately refuse to cross.
      const countEl = this.container.querySelector(selectors.cartCount)
      if (countEl) countEl.textContent = String(cart.item_count)
    }
    window.addEventListener(CartAPI.EVENTS.UPDATE, this.onCartUpdateBound)

    // If redirected from the cart, show the ajax cart after a short delay
    if (getQueryParams().cart) {
      this.open({ delay: true })
    }
  }

  onUnload() {
    window.removeEventListener(CartAPI.EVENTS.UPDATE, this.onCartUpdateBound)
    super.onUnload()
  }

  open({ delay = false } = {}) {
    setTimeout(() => {
      this.ajaxCart.open()
    }, (delay ? 500 : 0))
  }

  close() {
    this.ajaxCart.close()
  }

  onSectionSelect() {
    this.open()
  }

  onSectionDeselect() {
    this.close()
  }

  onNavigateOut() {
    this.close()
  }

  onNavigateIn() {
    if (getQueryParams().cart) {
      this.open({ delay: true })
    } 
  }
}
