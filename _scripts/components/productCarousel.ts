import EmblaCarousel, { EmblaCarouselType, EmblaOptionsType } from 'embla-carousel'
import { WheelGesturesPlugin } from 'embla-carousel-wheel-gestures'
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

// Mobile shows ONE whole card, so a single slide is the only case that can never
// overflow — skip Embla rather than init a carousel that cannot move. Above that,
// Embla's own containScroll turns dragging off whenever the slides happen to fit.
const MIN_SLIDES = 1

// Whole cards in view, read from the CSS custom property that also drives slide
// width (_product-carousel.css) — one source of truth. The fractional peek lives in
// `--pc-peek` and is deliberately NOT part of a page step: a press moves by whole
// cards, and the slice is an affordance, not a position.
const CARDS_PROPERTY = '--pc-cards'

// Journal-row opt-in: carousel below md, static grid at and above it.
const STATIC_MD_ATTRIBUTE = 'data-carousel-static-md'
const MD_BREAKPOINT = 768

export default class ProductCarousel extends BaseComponent {
  static TYPE = 'product-carousel'

  viewport: HTMLElement | undefined
  slides: HTMLElement[]
  productCards: ProductCard[]
  controls: HTMLElement | undefined
  prevButton: HTMLButtonElement | undefined
  nextButton: HTMLButtonElement | undefined
  emblaApi: EmblaCarouselType | undefined
  staticAboveMd: boolean

  constructor(el: HTMLElement) {
    super(el, { watchBreakpoint: true })

    this.viewport = this.qs(selectors.viewport)
    this.slides = this.qsa(selectors.slide)

    // The cards belong to the carousel, not the section — the section's scoped qsa
    // stops at this component's boundary, so nothing else will instantiate them.
    // doComponentCleanup (via super.destroy) walks this array and destroys each one.
    this.productCards = this.qsa(ProductCard.SELECTOR).map((cardEl: HTMLElement) => new ProductCard(cardEl))

    this.controls = this.qs(selectors.controls)
    this.prevButton = this.qs(selectors.prev) as HTMLButtonElement | undefined
    this.nextButton = this.qs(selectors.next) as HTMLButtonElement | undefined
    this.staticAboveMd = this.el.hasAttribute(STATIC_MD_ATTRIBUTE)

    if (!this.viewport) {
      console.warn('ProductCarousel: viewport not found')
      return
    }

    this.prevButton?.addEventListener('click', this.onPrev)
    this.nextButton?.addEventListener('click', this.onNext)

    this.initEmbla()
  }

  /**
   * At and above md the journal row is a plain grid: its track is `display: contents`,
   * so there is no box for Embla to measure or transform. Every other carousel runs
   * at every width.
   */
  get shouldRunEmbla(): boolean {
    if (this.slides.length <= MIN_SLIDES) return false

    return !this.staticAboveMd || window.innerWidth < MD_BREAKPOINT
  }

  initEmbla() {
    if (this.emblaApi || !this.viewport || !this.shouldRunEmbla) return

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

    // Embla's core only listens for drags, so a two-finger trackpad swipe or
    // shift+wheel did nothing. The plugin maps horizontal-dominant wheel gestures
    // onto the same snapping drag; vertical wheel still scrolls the page, and it
    // has no effect on touch.
    this.emblaApi = EmblaCarousel(this.viewport, options, [WheelGesturesPlugin()])

    this.emblaApi.on('init', this.updateControls)
    this.emblaApi.on('select', this.updateControls)
    this.emblaApi.on('reInit', this.updateControls)
    this.emblaApi.on('resize', this.updateControls)

    this.updateControls()
  }

  destroyEmbla() {
    if (!this.emblaApi) return

    // Embla clears its own listeners, including the ones registered in initEmbla.
    this.emblaApi.destroy()
    this.emblaApi = undefined

    // Controls ship hidden and are only ever unhidden by updateControls; put them
    // back so a torn-down carousel never leaves two dead buttons behind.
    if (this.controls) this.controls.hidden = true
  }

  onBreakpointChange() {
    if (!this.staticAboveMd) return

    if (this.shouldRunEmbla) {
      this.initEmbla()
    }
    else {
      this.destroyEmbla()
    }
  }

  /**
   * Whole cards in view at the current breakpoint, from the CSS custom property.
   * Already an integer by construction; floored anyway so a stray fractional value
   * in the stylesheet can never produce a fractional page step.
   */
  get visibleCount(): number {
    const raw = parseFloat(getComputedStyle(this.el).getPropertyValue(CARDS_PROPERTY))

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

    this.destroyEmbla()

    super.destroy()
  }
}
