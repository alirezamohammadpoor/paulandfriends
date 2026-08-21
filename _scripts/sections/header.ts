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
    this.setupBrandHoverImages()
  }

  // Brands dropdown: hovering a brand link crossfades the image column to that
  // brand's approved campaign image (snippets/brand-image-map). Last hover wins;
  // loads are token-guarded so a slow image never stomps a newer hover.
  setupBrandHoverImages() {
    this.qsa('.header-dropdown').forEach(dropdown => {
      const swap = dropdown.querySelector('[data-brand-image-swap]') as HTMLImageElement | null
      if (!swap) return
      const caption = dropdown.querySelector('[data-brand-caption]') as HTMLElement | null
      const cta = dropdown.querySelector('[data-brand-cta]') as HTMLAnchorElement | null
      let token = 0
      dropdown.querySelectorAll<HTMLAnchorElement>('[data-brand-image]').forEach(link => {
        link.addEventListener('mouseenter', () => {
          const url = link.dataset.brandImage
          if (!url || swap.src === url) return
          const my = ++token
          const img = new Image()
          img.onload = () => {
            if (my !== token) return
            swap.src = url
            swap.classList.remove('opacity-0')
            // caption + CTA follow the image so the column always reads as one brand
            if (caption) caption.textContent = link.textContent?.trim() || ''
            if (cta) cta.href = link.href
          }
          img.src = url
        })
      })
    })
  }

  // Close a hover dropdown once a link inside it is clicked, so it doesn't linger
  // over the next page after Taxi navigates in place (cursor stays put → :hover sticks).
  // Inline styles override the group-hover utilities. They are re-armed only when the
  // pointer re-enters the top-level trigger label — NOT on navItem mouseleave: hiding the
  // dropdown itself makes Chrome fire mouseleave (hit-test falls through to <main>) while
  // the 200ms visibility transition is still "visible", which un-hid it and let :hover reopen it.
  setupDropdownDismiss() {
    this.qsa('.header-dropdown').forEach(dropdown => {
      const navItem = dropdown.parentElement
      const trigger = navItem?.querySelector(':scope > a')
      if (!navItem || !trigger) return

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
      trigger.addEventListener('mouseenter', reset)
    })
  }

  onNavigateIn(e: TaxiNavigateInEvent) {
    const currentPath = new URL(e.detail.to.finalUrl).pathname
    const links = this.qsa('nav a') as HTMLAnchorElement[]

    links.forEach(link => setAriaCurrent(link, currentPath))
  }  
}
