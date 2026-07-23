import CartAPI from '@/core/cartAPI'
import KlaviyoAPI from '@/core/klaviyoAPI'
import { toAriaBoolean } from '@/core/utils/a11y'
import type { LiteProduct, LiteVariant } from '@/types/shopify'

import BaseComponent from '@/components/base'
import ProductPrice from '@/components/product/productPrice'
import ATCButton from '@/components/product/atcButton'
import VariantPicker, { type VariantChangeEvent } from '@/components/product/variantPicker'
import ProductInfoModal from '@/components/product/productInfoModal'
import A11yStatus from '@/components/a11y/a11yStatus'

const selectors = {
  form: 'form[action*="/cart/add"]',
  submit: '[type="submit"]',
  productJSON: '[data-product-json]',
  masterSelect: 'select[name="id"]',
  infoModal: ProductInfoModal.SELECTOR,
  colorLinks: '[data-color-links]',
  colorLabel: '[data-color-label]'
}

interface ProductDetailFormSettings {
  onVariantChange?: (e: VariantChangeEvent) => void
  enableHistoryState?: boolean
}

export default class ProductDetailForm extends BaseComponent {
  static TYPE = 'product-detail-form'

  settings: ProductDetailFormSettings
  submitInProgress: boolean
  form: HTMLFormElement
  masterSelect: HTMLSelectElement
  product: LiteProduct
  price: ProductPrice
  atcButton: ATCButton
  variantPicker: VariantPicker
  infoModal: ProductInfoModal | null
  a11yStatus: A11yStatus

  #onInfoTriggerClick: (e: Event) => void
  #onFormSubmitBound: (e: SubmitEvent) => void

  // Colour-link row hover: swap the label name to the hovered swatch's colour
  #colorLinksEl: HTMLElement | null = null
  #colorLabel: HTMLElement | null = null
  #colorDefault = ''

  /**
   * ProductDetailForm constructor
   *
   * @param el
   * @param options
   * @param options.onVariantChange -  Called when a new variant has been selected from the form,
   * @param options.enableHistoryState - If set to "true", turns on URL updating when switching variant
   */
  constructor(el: HTMLElement, options: ProductDetailFormSettings = {}) {
    super(el)

    this.settings = {
      enableHistoryState: true,
      ...options
    }

    this.submitInProgress = false

    this.form = this.qs(selectors.form) as HTMLFormElement
    this.masterSelect = this.qs(selectors.masterSelect) as HTMLSelectElement

    this.product = JSON.parse(this.qs(selectors.productJSON).textContent)
    this.price = new ProductPrice(this.qs(ProductPrice.SELECTOR))
    this.atcButton = new ATCButton(this.qs(ATCButton.SELECTOR) as HTMLButtonElement)

    // Notify-when-back (sold-out PDP, Figma 291:833–837) → Klaviyo back-in-stock
    const bisSubmit = this.qs('[data-back-in-stock-submit]') as HTMLButtonElement | null
    if (bisSubmit) {
      const bisEmail = this.qs('[data-back-in-stock-email]') as HTMLInputElement | null
      bisSubmit.addEventListener('click', async () => {
        if (!bisEmail || !bisEmail.value.trim() || !bisEmail.checkValidity()) {
          bisEmail?.reportValidity()
          return
        }
        const bisLabel = bisSubmit.querySelector('[data-label]')
        try {
          await KlaviyoAPI.createBackInStockSubscription({ email: bisEmail.value.trim(), variant: this.masterSelect?.value })
          if (bisLabel) bisLabel.textContent = 'You’re on the list'
          bisSubmit.disabled = true
        } catch (err) {
          console.error(err)
          if (bisLabel) bisLabel.textContent = 'Something went wrong — try again'
        }
      })
    }

    this.variantPicker = new VariantPicker(this.qs(VariantPicker.SELECTOR), {
      product: this.product,
      onVariantChange: this.onVariantChange.bind(this)
    })

    // No size is pre-selected in the redesign, and the form fires no change event on load —
    // so reflect the pending selection on the button + master select now. Price is left as the
    // server-rendered value (unchanged across sizes) rather than blanked.
    const initial = this.variantPicker.getCurrentSelection()
    this.masterSelect.value = initial.variant?.id.toString() || ''
    this.atcButton.update(initial.variant, initial.selectedOptions.length === this.product.options_with_values.length)

    const infoModalEl = this.qs(selectors.infoModal) as HTMLElement | null
    this.infoModal = infoModalEl ? new ProductInfoModal(infoModalEl) : null

    // Info trigger buttons open the modal — store bound ref for cleanup
    this.#onInfoTriggerClick = (e: Event) => {
      const trigger = (e.target as HTMLElement).closest('[data-info-trigger]') as HTMLElement
      if (trigger && this.infoModal) {
        this.infoModal.open(trigger.dataset.infoTrigger)
      }
    }
    this.el.addEventListener('click', this.#onInfoTriggerClick)

    this.a11yStatus = A11yStatus.generate(this.form)

    // "Read more" under the clamped description opens the info drawer via its
    // data-info-trigger — hide it when the copy already fits the 2-line clamp.
    const descClamp = this.qs('[data-desc-clamp]') as HTMLElement | null
    const descMore = this.qs('[data-desc-more]') as HTMLElement | null
    if (descClamp && descMore && descClamp.scrollHeight <= descClamp.clientHeight + 1) {
      descMore.hidden = true
    }

    this.#onFormSubmitBound = this.onFormSubmit.bind(this)
    this.form.addEventListener('submit', this.#onFormSubmitBound)

    this.#setupColorLinks()
  }

  #onColorOver = (e: Event) => {
    const sw = (e.target as HTMLElement).closest('[data-color-swatch]') as HTMLElement | null
    if (sw && this.#colorLabel && sw.dataset.color) this.#colorLabel.textContent = sw.dataset.color
  }

  #onColorOut = () => {
    if (this.#colorLabel) this.#colorLabel.textContent = this.#colorDefault
  }

  #setupColorLinks() {
    this.#colorLinksEl = this.qs(selectors.colorLinks) as HTMLElement | null
    if (!this.#colorLinksEl) return
    this.#colorLabel = this.qs(selectors.colorLabel) as HTMLElement | null
    this.#colorDefault = this.#colorLabel?.dataset.colorDefault || this.#colorLabel?.textContent?.trim() || ''
    this.#colorLinksEl.addEventListener('mouseover', this.#onColorOver)
    this.#colorLinksEl.addEventListener('mouseleave', this.#onColorOut)
  }

  destroy() {
    this.el.removeEventListener('click', this.#onInfoTriggerClick)
    this.form.removeEventListener('submit', this.#onFormSubmitBound)
    this.#colorLinksEl?.removeEventListener('mouseover', this.#onColorOver)
    this.#colorLinksEl?.removeEventListener('mouseleave', this.#onColorOut)
    super.destroy()
  }

  updateHistoryState(variant: LiteVariant) {
    if (!this.settings.enableHistoryState) return

    const newurl = new URL(window.location.href)

    if (variant) {
      newurl.searchParams.set('variant', variant.id.toString())
    }
    else {
      newurl.searchParams.delete('variant')
    }

    window.history.replaceState({ path: newurl.href }, '', newurl.href)
  }

  onVariantChange(e: VariantChangeEvent) {
    const { variant, selectedOptions } = e
    const complete = selectedOptions.length === this.product.options_with_values.length

    this.masterSelect.value = variant?.id.toString() || ''

    this.updateHistoryState(variant)
    this.atcButton.update(variant, complete)
    // Keep the last real price when the selection is incomplete rather than blanking it.
    if (variant) this.price.update(variant)

    if (variant) {
      this.a11yStatus.text = `Variant changed to ${variant.title}`
    }

    this.settings.onVariantChange?.(e)
  }


  onFormSubmit(e: SubmitEvent) {
    e.preventDefault()

    if (this.submitInProgress) return

    const submit = this.qs(selectors.submit) as HTMLButtonElement

    // Disable the button so the user knows the form is being submitted
    submit.disabled = true
    this.submitInProgress = true

    this.onAddStart()

    CartAPI.addItemFromForm(this.form)
      .then(() => {
        this.onAddSuccess()
      })
      .catch((e: Error) => {
        this.onAddFail(e)
      })
      .finally(() => {
        submit.disabled = false
        this.submitInProgress = false
      })
  }   

  onAddStart() {
    this.a11yStatus.text = 'Adding item to cart'
    this.form.setAttribute('aria-busy', toAriaBoolean(true))    
    this.atcButton.onAddStart()
  }

  onAddSuccess() {
    this.a11yStatus.text = 'Item added to cart'
    this.form.removeAttribute('aria-busy')    
    this.atcButton.onAddSuccess()
  }

  onAddFail(e: Error) {
    this.a11yStatus.text = e.message || 'Error adding to cart'
    this.form.removeAttribute('aria-busy')
    this.atcButton.onAddFail(e)
  }  
}