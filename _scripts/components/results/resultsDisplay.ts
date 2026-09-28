import { BREAKPOINTS } from '@/core/breakpointsController'
import gsap from '@/core/gsap'
import { prefersReducedMotion } from '@/core/utils/a11y'

import BaseComponent from '@/components/base'
import ProductCard from '@/components/product/productCard'
import A11yStatus from '@/components/a11y/a11yStatus'

const selectors = {
  list: 'ul',
  more: 'a[data-more]',
  shown: '[data-results-shown]'
}

const classes = {
  entering: 'is-entering',
  in: 'is-in'
}

// Load-more entrance stagger (see _collection.css). Rows past the cap arrive together —
// beyond ~8 the delay costs more than the stagger reads.
const ENTER_STAGGER_MS = 40
const ENTER_STAGGER_CAP = 8

interface ResultsDisplaySettings {
  onMoreIntersection?: (entries: IntersectionObserverEntry[]) => void
  onReplaceStart?: (resultsDisplay: ResultsDisplay) => void
  onReplaceComplete?: (resultsDisplay: ResultsDisplay) => void
}

export default class ResultsDisplay extends BaseComponent {
  static TYPE = 'results-display'

  settings: ResultsDisplaySettings
  productCards: ProductCard[]
  list: HTMLUListElement | null
  a11yStatus: A11yStatus | null
  more: HTMLAnchorElement | undefined
  moreObserver: IntersectionObserver | null
  manualMore: boolean
  replacementTl: gsap.core.Timeline | null
  moreRaf: number | null

  constructor(el: HTMLElement, options: ResultsDisplaySettings = {}) {
    super(el)

    this.settings = {
      ...options
    }

    this.productCards = []

    this.list = null
    this.a11yStatus = null
    this.more = null
    this.moreObserver = null
    this.manualMore = false
    this.replacementTl = null
    this.moreRaf = null

    this.onMoreIntersection = this.onMoreIntersection.bind(this)
    this.onMoreClick = this.onMoreClick.bind(this)

    this.setup()
  }

  setup() {
    this.productCards = this.qsa(ProductCard.SELECTOR).map(el => new ProductCard(el))

    this.list = this.qs(selectors.list) as HTMLUListElement | null
    this.more = this.qs(selectors.more) as HTMLAnchorElement | undefined
    this.manualMore = this.el.hasAttribute('data-more-manual')

    if (this.more) {
      if (this.manualMore) {
        // Click-to-load (P&F PLP): fetch + append the next page on click, not on scroll
        this.more.addEventListener('click', this.onMoreClick)
      }
      else {
        const rootMargin = window.innerWidth < BREAKPOINTS.md ? '1000px' : `${Math.max(window.innerHeight*2, 1500)}px`

        this.moreObserver = new IntersectionObserver(this.onMoreIntersection, {
          root: null,
          rootMargin,
          threshold: 0.1
        })

        // Prevent immediate triggering (teardown may null these before the frame runs → guard + cancel)
        this.moreRaf = requestAnimationFrame(() => {
          if (this.moreObserver && this.more) this.moreObserver.observe(this.more)
        })
      }
    }

    this.a11yStatus = A11yStatus.generate(this.el)  
  }

  teardown() {
    this.productCards.forEach(card => card.destroy())
    this.productCards = []

    this.list = null

    this.more?.removeEventListener('click', this.onMoreClick)
    this.more = null

    this.moreObserver?.disconnect()
    this.moreObserver = null

    if (this.moreRaf) { cancelAnimationFrame(this.moreRaf); this.moreRaf = null }

    this.a11yStatus?.el?.remove()
    this.a11yStatus?.destroy()
    this.a11yStatus = null
  }

  destroy() {
    this.replacementTl?.kill()
    this.replacementTl = null

    this.teardown()

    super.destroy()
  }

  // Replace the entire contents of the results display
  replace(dom: HTMLElement | undefined) {
    if (!this.validateDom(dom)) return

    // Kill any in-flight replace so overlapping filter actions don't run two timelines at once
    // (and the previous onComplete can't swap its now-stale DOM into the grid).
    this.replacementTl?.kill()
    this.replacementTl = gsap.timeline({ paused: true })

    this.replacementTl.to(this.el, {
      duration: 0.4,
      opacity: 0,
      ease: 'power2.out',
      onStart: () => {
        this.settings.onReplaceStart?.(this)
      },
      onComplete: () => {
        this.teardown()
        this.el.innerHTML = dom.innerHTML
        this.setup()

        gsap.set(this.el, { clearProps: true })

        this.settings.onReplaceComplete?.(this)
      }
    })

    this.replacementTl.to(this.el, {
      duration: 1,
      delay: 0.25,
      opacity: 1,
      ease: 'power2.in'
    })

    this.replacementTl.play()
  }

  add(dom: HTMLElement | undefined) {
    if (!this.validateDom(dom)) return

    const newList = dom.querySelector(selectors.list)
    const newItems = newList ? [...newList.children] : []

    // Add all items to the list
    if (newItems.length) {
      const fragment = document.createDocumentFragment()

      newItems.forEach(el => {      
        fragment.append(el) // el === <li>
        
        const card = el.querySelector(ProductCard.SELECTOR) as HTMLElement

        if (card) {
          this.productCards.push(new ProductCard(card))
        }
      })

      const animate = !prefersReducedMotion()

      if (animate) {
        newItems.forEach((el: HTMLElement, i) => {
          el.classList.add(classes.entering)
          el.style.transitionDelay = `${Math.min(i, ENTER_STAGGER_CAP) * ENTER_STAGGER_MS}ms`
        })
      }

      this.list.append(fragment)
      this.a11yStatus.text = `${newItems.length} items loaded`

      if (animate) this.playEntrance(newItems as HTMLElement[])

      // "Showing X of Y" is server-rendered for the first page only — keep X in step with the grid
      const shown = this.qs(selectors.shown)
      if (shown) shown.textContent = String(this.list.children.length)

      // Replace the "more" link if it exists
      const newMore = dom.querySelector(selectors.more) as HTMLAnchorElement | undefined

      if (this.more && newMore) {
        this.more.href = newMore.href
      }
      else {
        this.onNoMoreResults()
      }
    }    
  }

  // Two frames so the appended rows paint in their start state before .is-in transitions
  // them; each row sheds the classes + inline delay once it lands, so nothing lingers
  // (a leftover delay would lag any later transition on the row).
  playEntrance(items: HTMLElement[]) {
    requestAnimationFrame(() => requestAnimationFrame(() => {
      items.forEach(el => {
        el.addEventListener('transitionend', (e: TransitionEvent) => {
          if (e.target !== el) return
          el.classList.remove(classes.entering, classes.in)
          el.style.transitionDelay = ''
        }, { once: true })

        el.classList.add(classes.in)
      })
    }))
  }

  onNoMoreResults() {
    this.more?.remove()
    this.more = null

    this.moreObserver?.disconnect()
    this.moreObserver = null
  }  

  onMoreIntersection(entries: IntersectionObserverEntry[]) {
    if (!this.more) return // Prevent a race condition

    this.settings.onMoreIntersection?.(entries)
  }

  onMoreClick(e: MouseEvent) {
    e.preventDefault()

    // Reuse the intersection callback path with a synthetic "intersecting" entry
    this.onMoreIntersection([{ isIntersecting: true, target: this.more } as unknown as IntersectionObserverEntry])
  }
}