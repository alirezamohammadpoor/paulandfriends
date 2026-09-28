import BaseSection from '@/sections/base'
import ProductCarousel from '@/components/productCarousel'

export default class JournalRowSection extends BaseSection {
  static TYPE = 'journal-row'

  carousel: ProductCarousel | undefined

  constructor(container: HTMLElement) {
    super(container)

    // The Liquid marks the row up as a peek carousel below md (a static grid from
    // md, via `data-carousel-static-md`) — without this section nothing starts it.
    const carouselEl = this.qs(ProductCarousel.SELECTOR)

    if (carouselEl) {
      this.carousel = new ProductCarousel(carouselEl)
    }
  }
}
