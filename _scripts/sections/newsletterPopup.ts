import BaseSection from '@/sections/base'
import NewsletterForm from '@/components/newsletterForm'
import { isThemeEditor } from '@/core/utils'
import { toAriaBoolean } from '@/core/utils/a11y'
import { ThemeEditorSectionUnloadEvent } from '@/types/shopify'

const selectors = {
  close: '[data-popup-close]'
}

const STORAGE_KEY = 'pf-newsletter-popup'
const SNOOZE_DAYS = 30
const SUCCESS_HIDE_DELAY = 2600 // let the success morph land before the card leaves

export default class NewsletterPopupSection extends BaseSection {
  static TYPE = 'newsletter-popup'

  newsletterForm: NewsletterForm | null = null

  #showTimeoutId: ReturnType<typeof setTimeout> | null = null
  #hideTimeoutId: ReturnType<typeof setTimeout> | null = null
  #onSubmit: ((e: SubmitEvent) => void) | null = null
  #onClose: (() => void) | null = null
  #onKeydown: ((e: KeyboardEvent) => void) | null = null

  constructor(container: HTMLElement) {
    super(container)

    const closeBtn = this.qs(selectors.close)
    const newsletterFormEl = this.qs(NewsletterForm.SELECTOR)

    if (newsletterFormEl) {
      this.newsletterForm = new NewsletterForm(newsletterFormEl)

      // Cosmetic subscribe (speculative store): validate + success morph, no network,
      // nothing stored beyond the local "seen" flag.
      const form = this.newsletterForm.form
      this.#onSubmit = (e: SubmitEvent) => {
        e.preventDefault()
        if (!form.checkValidity()) {
          form.reportValidity()
          return
        }
        this.newsletterForm.onSubscribeSuccess()
        this.#store({ done: true })
        this.#hideTimeoutId = setTimeout(() => this.hide(), SUCCESS_HIDE_DELAY)
      }
      form.addEventListener('submit', this.#onSubmit)
    }

    if (closeBtn) {
      this.#onClose = () => this.dismiss()
      closeBtn.addEventListener('click', this.#onClose)
    }

    this.#onKeydown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && this.container.contains(document.activeElement)) {
        this.dismiss()
      }
    }
    this.container.addEventListener('keydown', this.#onKeydown)

    if (isThemeEditor()) {
      // Always visible in the editor so the section can be styled
      this.show()
    } else if (!this.#isSuppressed()) {
      const delay = (parseInt(this.dataset.delay, 10) || 8) * 1000
      this.#showTimeoutId = setTimeout(() => this.show(), delay)
    }
  }

  show() {
    this.container.setAttribute('aria-hidden', toAriaBoolean(false))
    this.container.removeAttribute('inert')
  }

  hide() {
    this.container.setAttribute('aria-hidden', toAriaBoolean(true))
    this.container.setAttribute('inert', '')
  }

  dismiss() {
    this.hide()
    this.#store({ until: Date.now() + SNOOZE_DAYS * 24 * 60 * 60 * 1000 })
  }

  #isSuppressed(): boolean {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY)
      if (!raw) return false
      const state = JSON.parse(raw)
      return state.done === true || (typeof state.until === 'number' && state.until > Date.now())
    } catch {
      return false
    }
  }

  #store(state: { done?: boolean; until?: number }) {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
    } catch {
      // Storage unavailable (private mode) — popup just reappears next visit
    }
  }

  onUnload(e: ThemeEditorSectionUnloadEvent) {
    if (this.#showTimeoutId) clearTimeout(this.#showTimeoutId)
    if (this.#hideTimeoutId) clearTimeout(this.#hideTimeoutId)
    if (this.#onSubmit) this.newsletterForm?.form.removeEventListener('submit', this.#onSubmit)
    if (this.#onKeydown) this.container.removeEventListener('keydown', this.#onKeydown)
    this.newsletterForm?.destroy()

    super.onUnload(e)
  }
}
