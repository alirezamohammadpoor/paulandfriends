import { Renderer } from '@unseenco/taxi'
import type { RendererProps } from '@/types/taxi'

import SectionManager from '@/core/sectionManager'

import ScrollSection from '@/components/scrollSection'
import FeaturedProducts from '@/sections/featuredProducts'
import Article from '@/sections/article'
import Blog from '@/sections/blog'
import Collection from '@/sections/collection'
import JournalRow from '@/sections/journalRow'
import Product from '@/sections/product'
import ProductRelated from '@/sections/productRelated'
import Search from '@/sections/search'
import SS26Lookbook from '@/sections/ss26Lookbook'

const redirect = (url: string) => {
  setTimeout(() => {
    window.app?.taxi ? window.app.taxi.navigateTo(url) : (window.location.href = url)
  }, 50)
}

export default class BaseRenderer extends Renderer {
  sectionManager: SectionManager | null

  constructor(properties: RendererProps) {
    super(properties)
  }

  /**
   * Taxi's cached-renderer lifecycle can hand update()/remove() an entry whose
   * _DOM was never built: a hover-prefetch resolving mid-navigation overwrites
   * the clicked navigation's cache entry with one that skipped createDom().
   * Stock update() then dereferences null inside taxi's promise chain, the
   * rejection is swallowed, isTransitioning never resets, and every navigation
   * is dead until refresh. createDom() is idempotent (no-ops when _DOM exists),
   * and remove() on an already-empty wrapper has nothing to do.
   */
  update() {
    this.createDom()
    super.update()
  }

  remove() {
    if (this.wrapper.firstElementChild) {
      super.remove()
    }
  }

  // NOTE: If initialLoad is defined, "onEnter" will not be called for sections that exist on page load
  // initialLoad() {

  // }

  onEnter() {   
    // this.redirectIfNecessary() // <- Can't run this here or taxi will throw an error

    // Taxi re-uses renderer instances when navigating between cache'd pages
    // Create the section renderer onEnter rather than in the constructor to make sure we have a fresh one each time
    this.sectionManager = new SectionManager();

    [
      FeaturedProducts,
      Article,
      Blog,
      Collection,
      JournalRow,
      Product,
      ProductRelated,
      Search,
      SS26Lookbook
    ].forEach(section => {
      this.sectionManager.register(section)
    })

    document.querySelectorAll<HTMLElement>(ScrollSection.SELECTOR).forEach(el => new ScrollSection(el))
  }

  onEnterCompleted() {
     // run after the transition.onEnter has fully completed
     this.redirectIfNecessary()
  }

  onLeave() {
    // run before the transition.onLeave method is called
    // if (this.sectionManager) {
    //   this.sectionManager.destroy()
    //   this.sectionManager = null
    // }
  }

  /**
   * This method is called by the page transition class and
   * waits for all section onRendererLeaveStart methods to complete before allowing the main page transition to proceed.
   * 
   * @param {number} transitionDuration - Duration of the main page transition in seconds
   * @returns {Promise<void>}
   * 
   * @remarks
   * - Not inherited from the base Taxi Renderer class - this is a custom method
   * - Called from transition.onLeave method to coordinate section-level animations
   */
  async onLeaveStart(transitionDuration: number) : Promise<void> {
    if (!this.sectionManager || this.sectionManager.instances.length === 0) return
    
    const results = await Promise.allSettled(
      this.sectionManager.instances.map(section => section.onRendererLeaveStart(transitionDuration))
    )
    
    results.forEach((result, index) => {
      if (result.status === 'rejected') {
        console.warn(`Section ${index} onRendererLeaveStart failed:`, result.reason)
      }
    })
  }  

  onLeaveCompleted() {
    // run after the transition.onleave has fully completed
    if (this.sectionManager) {
      this.sectionManager.destroy()
      this.sectionManager = null
    }    
  }

  redirectIfNecessary() {
    if (window.location.pathname === '/cart') {
      redirect('/?cart')
    }
  }  
}