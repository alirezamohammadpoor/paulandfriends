import EmblaCarousel, { EmblaCarouselType, EmblaOptionsType } from 'embla-carousel'
import BaseComponent from '@/components/base'
import ProductCard from '@/components/product/productCard'
import { prefersReducedMotion } from '@/core/utils/a11y'

const selectors = {
  viewport: '[data-carousel-viewport]',
  slide: '[data-carousel-slide]',
  controls: '[data-carousel-controls]',
  prev: '[data-carousel-prev]',
  next: '[data-carousel-next]',
}

// The narrowest breakpoint shows 2 cards, so 2 or fewer slides can never overflow
// at any width — skip Embla entirely rather than init a carousel that cannot move.
// Above that, Embla's own containScroll turns dragging off whenever the slides fit
// (4 cards at desktop fill the row exactly), so this is the only guard needed.
const MIN_SLIDES = 2

// Slides visible per view, read from the CSS custom property that also drives slide
// width (_product-carousel.css) — one source of truth. 2.15 on mobile floors to 2.
const PER_VIEW_PROPERTY = '--pc-per-view'

export default class ProductCarousel extends BaseComponent {
  static TYPE = 'product-carousel'

  viewport: HTMLElement | undefined
  slides: HTMLElement[]
  productCards: ProductCard[]
  controls: HTMLElement | undefined
  prevButton: HTMLButtonElement | undefined
  nextButton: HTMLButtonElement | undefined
  emblaApi: EmblaCarouselType | undefined

  constructor(el: HTMLElement) {
    super(el)

    this.viewport = this.qs(selectors.viewport)
    this.slides = this.qsa(selectors.slide)

    // The cards belong to the carousel, not the section — the section's scoped qsa
    // stops at this component's boundary, so nothing else will instantiate them.
    // doComponentCleanup (via super.destroy) walks this array and destroys each one.
    this.productCards = this.qsa(ProductCard.SELECTOR).map((cardEl: HTMLElement) => new ProductCard(cardEl))

    this.controls = this.qs(selectors.controls)
    this.prevButton = this.qs(selectors.prev) as HTMLButtonElement | undefined
    this.nextButton = this.qs(selectors.next) as HTMLButtonElement | undefined

    if (!this.viewport) {
      console.warn('ProductCarousel: viewport not found')
      return
    }

    // Controls ship hidden; they stay hidden unless Embla reports a scrollable track.
    if (this.slides.length <= MIN_SLIDES) return

    const options: EmblaOptionsType = {
      align: 'start',
      containScroll: 'trimSnaps',
      dragFree: false,
      loop: false,
      // Drag stays 1:1 with the finger. Button presses step a whole page instead —
      // see onPrev/onNext.
      slidesToScroll: 1,
      // Focus watching is the other keyboard path: tabbing into a card that is
      // off-screen scrolls it into view.
      watchFocus: true,
      duration: prefersReducedMotion() ? 0 : 25,
    }

    this.emblaApi = EmblaCarousel(this.viewport, options)

    this.emblaApi.on('init', this.updateControls)
    this.emblaApi.on('select', this.updateControls)
    this.emblaApi.on('reInit', this.updateControls)
    this.emblaApi.on('resize', this.updateControls)

    this.prevButton?.addEventListener('click', this.onPrev)
    this.nextButton?.addEventListener('click', this.onNext)

    this.updateControls()
  }

  /**
   * Slides in view at the current breakpoint, from the CSS custom property.
   * Floors so the mobile 2.15 (2 cards + a peek) steps by the 2 whole cards.
   */
  get visibleCount(): number {
    const raw = parseFloat(getComputedStyle(this.el).getPropertyValue(PER_VIEW_PROPERTY))

    return Number.isFinite(raw) && raw >= 1 ? Math.floor(raw) : 1
  }

  /**
   * Step a full page and clamp to the trimmed snap list, so a press near either end
   * lands on the first/last snap instead of overshooting into a non-existent index.
   */
  scrollByPage(direction: number) {
    if (!this.emblaApi) return

    const lastSnap = this.emblaApi.scrollSnapList().length - 1
    const target = this.emblaApi.selectedScrollSnap() + (direction * this.visibleCount)

    this.emblaApi.scrollTo(Math.max(0, Math.min(target, lastSnap)))
  }

  onPrev = () => this.scrollByPage(-1)

  onNext = () => this.scrollByPage(1)

  /**
   * Real `disabled` at each end (not an opacity trick — the colour comes from the
   * disabled token via the `disabled:` variant), and the whole control group is
   * removed from the page when there is nothing to scroll, so a carousel that fits
   * never shows two dead buttons.
   */
  updateControls = () => {
    if (!this.emblaApi || !this.controls) return

    const canPrev = this.emblaApi.canScrollPrev()
    const canNext = this.emblaApi.canScrollNext()

    this.controls.hidden = !canPrev && !canNext

    if (this.prevButton) this.prevButton.disabled = !canPrev
    if (this.nextButton) this.nextButton.disabled = !canNext
  }

  destroy() {
    this.prevButton?.removeEventListener('click', this.onPrev)
    this.nextButton?.removeEventListener('click', this.onNext)

    // Embla clears its own listeners, including the ones registered above.
    this.emblaApi?.destroy()
    this.emblaApi = undefined

    super.destroy()
  }
}
