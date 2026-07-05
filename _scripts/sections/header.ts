import { setAriaCurrent } from '@/core/utils/a11y'
import type { TaxiNavigateInEvent } from '@/types/taxi'

import BaseSection from '@/sections/base'
import HeaderCartControl from '@/components/header/headerCartControl'
import SearchOverlay from '@/components/header/searchOverlay'

export default class HeaderSection extends BaseSection {
  static TYPE = 'header'

  headerCartControl: HeaderCartControl
  searchOverlay: SearchOverlay | null = null

  constructor(container: HTMLElement) {
    super(container)

    this.headerCartControl = new HeaderCartControl(this.qs(HeaderCartControl.SELECTOR))

    const overlayEl = this.qs(SearchOverlay.SELECTOR) as HTMLElement | null
    if (overlayEl) {
      this.searchOverlay = new SearchOverlay(overlayEl)
    }

    this.setupDropdownDismiss()
  }

  // Close a hover dropdown once a link inside it is clicked, so it doesn't linger
  // over the next page after Taxi navigates in place (cursor stays put → :hover sticks).
  // Inline styles override the group-hover utilities; cleared on mouseleave so hover works again.
  setupDropdownDismiss() {
    this.qsa('.header-dropdown').forEach(dropdown => {
      const navItem = dropdown.parentElement
      if (!navItem) return

      const hide = () => {
        dropdown.style.opacity = '0'
        dropdown.style.visibility = 'hidden'
        dropdown.style.pointerEvents = 'none'
      }
      const reset = () => {
        dropdown.style.opacity = ''
        dropdown.style.visibility = ''
        dropdown.style.pointerEvents = ''
      }

      navItem.querySelectorAll('a').forEach(a => a.addEventListener('click', hide))
      navItem.addEventListener('mouseleave', reset)
    })
  }

  onNavigateIn(e: TaxiNavigateInEvent) {
    const currentPath = new URL(e.detail.to.finalUrl).pathname
    const links = this.qsa('nav a') as HTMLAnchorElement[]

    links.forEach(link => setAriaCurrent(link, currentPath))
  }  
}
