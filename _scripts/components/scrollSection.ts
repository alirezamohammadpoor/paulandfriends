import BaseComponent from '@/components/base'

const selectors = {
  scrollContainer: '[data-scroll-container]',
  prevBtn: '[data-scroll-prev]',
  nextBtn: '[data-scroll-next]',
}

export default class ScrollSection extends BaseComponent {
  static TYPE = 'scroll-section'

  private scrollEl: HTMLElement | null
  private prevBtn: HTMLElement | null
  private nextBtn: HTMLElement | null

  constructor(el: HTMLElement) {
    super(el)

    this.scrollEl = el.querySelector(selectors.scrollContainer)
    this.prevBtn = el.querySelector(selectors.prevBtn)
    this.nextBtn = el.querySelector(selectors.nextBtn)

    if (!this.scrollEl) return

    this.handleClick = this.handleClick.bind(this)
    this.handleScroll = this.handleScroll.bind(this)

    this.prevBtn?.addEventListener('click', this.handleClick)
    this.nextBtn?.addEventListener('click', this.handleClick)
    this.scrollEl.addEventListener('scroll', this.handleScroll, { passive: true })

    this.updateColors()
  }

  private handleClick(e: Event) {
    if (!this.scrollEl) return
    const btn = e.currentTarget as HTMLElement
    const isPrev = btn.hasAttribute('data-scroll-prev')
    const firstCard = this.scrollEl.querySelector<HTMLElement>(':scope > *')
    const amount = firstCard ? firstCard.offsetWidth + 8 : this.scrollEl.offsetWidth * 0.25
    this.scrollEl.scrollBy({ left: isPrev ? -amount : amount, behavior: 'smooth' })
    setTimeout(() => this.updateColors(), 350)
  }

  private handleScroll() {
    this.updateColors()
  }

  private updateColors() {
    if (!this.scrollEl || !this.prevBtn || !this.nextBtn) return
    const atStart = this.scrollEl.scrollLeft <= 8
    const atEnd = this.scrollEl.scrollLeft + this.scrollEl.offsetWidth >= this.scrollEl.scrollWidth - 8
    this.prevBtn.classList.toggle('opacity-30', atStart)
    this.prevBtn.classList.toggle('pointer-events-none', atStart)
    this.nextBtn.classList.toggle('opacity-30', atEnd)
    this.nextBtn.classList.toggle('pointer-events-none', atEnd)
  }

  destroy() {
    this.prevBtn?.removeEventListener('click', this.handleClick)
    this.nextBtn?.removeEventListener('click', this.handleClick)
    this.scrollEl?.removeEventListener('scroll', this.handleScroll)
    super.destroy()
  }
}
