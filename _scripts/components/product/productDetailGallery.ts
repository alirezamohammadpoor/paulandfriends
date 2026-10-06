import EmblaCarousel, { EmblaCarouselType } from 'embla-carousel'
import BaseComponent from '@/components/base'
import A11yStatus from '@/components/a11y/a11yStatus'
import { toAriaBoolean } from '@/core/utils/a11y'

const selectors = {
  pagination: '[data-pagination]',
}

const DESKTOP_MQ = '(min-width: 64rem)'

export default class ProductDetailGallery extends BaseComponent {
  static TYPE = 'product-detail-gallery'

  color: string
  productTitle: string
  isActive: boolean
  emblaNode: HTMLElement | undefined
  emblaViewport: HTMLElement | undefined
  slides: HTMLElement[]
  dots: HTMLElement[]
  pagination: HTMLElement | undefined
  slideshowDisabled: boolean
  emblaA11yStatus: A11yStatus | undefined
  emblaApi: EmblaCarouselType | undefined
  io: IntersectionObserver | undefined
  desktopMq: MediaQueryList
  deferredLoaded = false

  constructor(el: HTMLElement) {
    super(el)

    this.color = this.dataset.color
    this.productTitle = this.dataset.productTitle
    this.isActive = this.el.getAttribute('aria-current') === 'true'

    this.emblaNode = this.qs('.embla')
    this.emblaViewport = this.qs('.embla__viewport')
    this.slides = this.qsa('.embla__slide')
    this.desktopMq = window.matchMedia(DESKTOP_MQ)

    if (!this.emblaNode) {
      console.warn('ProductDetailGallery: Embla node not found')
      return
    }

    this.pagination = this.qs(selectors.pagination)
    this.dots = this.qsa('[data-dot]')
    this.slideshowDisabled = this.slideCount <= 1

    this.emblaA11yStatus = A11yStatus.generate(this.emblaNode)

    // Embla drives the mobile swipe carousel; disabled from lg up, where CSS stacks
    // the slides into a vertical scrolling column with a sticky thumbnail rail.
    this.emblaApi = EmblaCarousel(this.emblaViewport, {
      loop: this.slideCount > 1,
      watchDrag: !this.slideshowDisabled,
      breakpoints: {
        [DESKTOP_MQ]: { active: false },
      },
    })

    const onSelect = () => this.updateCounter()
    this.emblaApi.on('init', onSelect)
    this.emblaApi.on('reInit', onSelect)
    this.emblaApi.on('select', onSelect)

    // Highlight the thumbnail of the slide in view. Works for the mobile carousel
    // (only the on-screen slide intersects) and the desktop stack (slide crossing centre).
    this.io = new IntersectionObserver(
      entries => {
        entries.forEach(entry => {
          if (entry.isIntersecting) {
            this.setActiveThumb(this.slides.indexOf(entry.target as HTMLElement))
          }
        })
      },
      { rootMargin: '-45% 0px -45% 0px', threshold: 0 }
    )
    this.slides.forEach(slide => this.io!.observe(slide))

    this.dots.forEach(dot => dot.addEventListener('click', this.onDotClick.bind(this)))

    // Slides after the first ship with data-src/data-srcset (see product-detail-gallery-slide)
    // so the mobile carousel doesn't download them alongside the LCP image. Desktop stacks
    // the slides vertically, where native loading="lazy" works, so swap them in straight away.
    const loadDeferred = this.loadDeferredImages.bind(this)
    if (this.desktopMq.matches || document.readyState === 'complete') {
      loadDeferred()
    }
    else {
      window.addEventListener('load', loadDeferred, { once: true })
      this.emblaApi.on('pointerDown', loadDeferred)
      this.desktopMq.addEventListener('change', loadDeferred, { once: true })
    }
  }

  loadDeferredImages() {
    if (this.deferredLoaded) return
    this.deferredLoaded = true

    const imgs = this.qsa('img[data-srcset], img[data-src]') as HTMLImageElement[]
    imgs.forEach(img => {
      const { srcset, src } = img.dataset
      if (srcset) img.srcset = srcset
      if (src) img.src = src
      img.removeAttribute('data-srcset')
      img.removeAttribute('data-src')
    })
  }

  onDotClick(e: MouseEvent) {
    const idx = +((e.currentTarget as HTMLElement).dataset.dot ?? 0)

    if (this.desktopMq.matches) {
      this.slides[idx]?.scrollIntoView({ behavior: 'smooth', block: 'start' })
      return
    }

    this.emblaApi?.scrollTo(idx)
  }

  get slideCount() {
    return this.slides?.length ?? 0
  }

  setActiveThumb(idx: number) {
    if (idx < 0) return

    this.dots.forEach(dot => {
      const active = +(dot.dataset.dot ?? -1) === idx
      if (active) dot.setAttribute('aria-current', toAriaBoolean(true))
      else dot.removeAttribute('aria-current')
    })
  }

  updateCounter() {
    const idx = this.emblaApi?.selectedScrollSnap() ?? 0
    const total = this.emblaApi?.scrollSnapList().length ?? this.slideCount

    if (this.pagination) {
      this.pagination.innerHTML = `${idx + 1} / ${total}`
    }

    if (this.emblaA11yStatus) {
      let msg = `Image ${idx + 1} of ${total} for ${this.productTitle}`
      if (this.color) msg = `${msg} in ${this.color}`
      this.emblaA11yStatus.text = msg
    }
  }

  // Per-colour galleries: only the selected colour's gallery is shown (aria-current).
  activate() {
    if (this.isActive) return

    const imgs = this.qsa('img') as HTMLImageElement[]
    imgs.forEach(img => img.setAttribute('loading', 'eager'))
    this.loadDeferredImages()

    this.el.setAttribute('aria-current', 'true')
    this.emblaApi?.reInit()
    this.emblaApi?.scrollTo(0, true)
    this.updateCounter()
    this.isActive = true
  }

  deactivate() {
    this.el.removeAttribute('aria-current')
    this.isActive = false
  }

  destroy() {
    this.io?.disconnect()
    this.emblaApi?.destroy()

    super.destroy()
  }
}
