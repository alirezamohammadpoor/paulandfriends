import BaseComponent from '@/components/base'

const selectors = {
  secondary: '[data-media-secondary] img'
}

const classes = {
  ready: 'is-ready'
}

export default class ProductCard extends BaseComponent {
  static TYPE = 'product-card'

  #secondaryImg: HTMLImageElement | null
  #loaded = false
  #onReveal: () => void

  constructor(el: HTMLElement) {
    // The second image is deferred (data-src) and hidden until .is-ready. Preload it as the
    // card scrolls near the viewport (rootMargin) so the hover crossfade is instant — never
    // on touch devices (the matchMedia gate below), so mobile doesn't pay the bandwidth for
    // a hover it can't perform. pointerenter/focusin stay as immediate fallbacks in case the
    // cursor beats the observer.
    super(el, { watchIntersection: true, intersectionOptions: { rootMargin: '200px' } })

    this.#secondaryImg = this.qs(selectors.secondary) as HTMLImageElement | null
    this.#onReveal = this.#loadSecondary.bind(this)

    if (this.#secondaryImg) {
      this.el.addEventListener('pointerenter', this.#onReveal)
      this.el.addEventListener('focusin', this.#onReveal)
    }
  }

  onIntersection(entries: IntersectionObserverEntry[]) {
    if (entries.some(e => e.isIntersecting)) this.#loadSecondary()
  }

  #loadSecondary() {
    const img = this.#secondaryImg
    if (!img || this.#loaded) return
    if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) return

    this.#loaded = true
    this.el.removeEventListener('pointerenter', this.#onReveal)
    this.el.removeEventListener('focusin', this.#onReveal)

    const container = img.closest('[data-media-secondary]')
    const srcset = img.getAttribute('data-srcset')
    const src = img.getAttribute('data-src')
    if (srcset) img.setAttribute('srcset', srcset)
    if (src) img.setAttribute('src', src)

    const markReady = () => container?.classList.add(classes.ready)
    if (img.complete && img.naturalWidth > 0) markReady()
    else img.addEventListener('load', markReady, { once: true })
  }

  destroy() {
    this.el.removeEventListener('pointerenter', this.#onReveal)
    this.el.removeEventListener('focusin', this.#onReveal)
    super.destroy()
  }
}
