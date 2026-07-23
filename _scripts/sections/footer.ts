import { setAriaCurrent } from '@/core/utils/a11y'
import type { TaxiNavigateInEvent } from '@/types/taxi'
import { ThemeEditorSectionUnloadEvent } from '@/types/shopify'

import BaseSection from '@/sections/base'

import NewsletterForm from '@/components/newsletterForm'

export default class FooterSection extends BaseSection {
  static TYPE = 'footer'

  newsletterFormEl: HTMLElement
  newsletterForm: NewsletterForm | null

  #onNewsletterSubmit: ((e: SubmitEvent) => void) | null = null

  constructor(container: HTMLElement) {
    super(container)

    this.newsletterFormEl = this.qs(NewsletterForm.SELECTOR)
    this.newsletterForm = null

    if (this.newsletterFormEl) {
      this.newsletterForm = new NewsletterForm(this.newsletterFormEl)

      // Cosmetic subscribe (speculative store): validate + success morph, no network,
      // nothing stored. The success copy promises nothing beyond the moment.
      const form = this.newsletterForm.form
      this.#onNewsletterSubmit = (e: SubmitEvent) => {
        e.preventDefault()
        if (!form.checkValidity()) {
          form.reportValidity()
          return
        }
        this.newsletterForm.onSubscribeSuccess()
      }
      form.addEventListener('submit', this.#onNewsletterSubmit)
    }
  }

  onUnload(e: ThemeEditorSectionUnloadEvent) {
    if (this.#onNewsletterSubmit) this.newsletterForm?.form.removeEventListener('submit', this.#onNewsletterSubmit)
    this.newsletterForm?.destroy()

    super.onUnload(e)
  }

  onNavigateIn(e: TaxiNavigateInEvent) {
    const currentPath = new URL(e.detail.to.finalUrl).pathname
    const links = this.container.querySelectorAll<HTMLAnchorElement>('a')

    links.forEach(link => setAriaCurrent(link, currentPath))
  }
}
