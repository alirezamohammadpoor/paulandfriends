import BaseSection from '@/sections/base'
import ProductCard from '@/components/product/productCard'
import ProductCarousel from '@/components/productCarousel'

export default class FeaturedProductsSection extends BaseSection {
  static TYPE = 'featured-products'

  carousel: ProductCarousel | undefined
  productCards: ProductCard[]

  constructor(container: HTMLElement) {
    super(container)

    // layout: 'carousel' — the carousel component owns the cards inside it. The
    // section's scoped qsa stops at its [data-component] boundary, so the cards
    // are never double-instantiated.
    const carouselEl = this.qs(ProductCarousel.SELECTOR)

    if (carouselEl) {
      this.carousel = new ProductCarousel(carouselEl)
      this.productCards = []
      return
    }

    // layout: 'grid' — unchanged.
    this.productCards = this.qsa(ProductCard.SELECTOR).map((el: HTMLElement) => new ProductCard(el))
  }
}
