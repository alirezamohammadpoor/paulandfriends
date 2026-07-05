import BaseSection from '@/sections/base'
import CartAPI from '@/core/cartAPI'
import { toAriaBoolean } from '@/core/utils/a11y'
import { getAppString, pluralize } from '@/core/utils/string'
import type { ThemeEditorSectionUnloadEvent } from '@/types/shopify'

const selectors = {
  grid: '[data-wishlist-grid]',
  empty: '[data-wishlist-empty]',
  countShort: '[data-wishlist-count-short]',
  countLong: '[data-wishlist-count-long]',
  item: '[data-wishlist-item]',
  remove: '[data-wishlist-remove]',
  size: '[data-wishlist-size]',
  form: 'form[data-wishlist-form]',
  variantInput: 'input[name="id"]',
  submit: '[data-wishlist-submit]',
  submitLabel: '[data-label]'
}

const STORAGE_KEY = 'pf:wishlist'

// Subset of the Shopify `/products/{handle}.js` payload that we use
type ProductJSONOption = {
  name: string
  position: number
  values: string[]
}

type ProductJSONVariant = {
  id: number
  title: string
  option1: string | null
  option2: string | null
  option3: string | null
  available: boolean
}

type ProductJSON = {
  id: number
  title: string
  handle: string
  vendor: string
  url: string
  price: number // cents
  compare_at_price: number | null
  tags: string[]
  images: string[]
  options: ProductJSONOption[]
  variants: ProductJSONVariant[]
}

export default class WishlistSection extends BaseSection {
  static TYPE = 'wishlist'

  grid: HTMLElement | undefined
  empty: HTMLElement | undefined
  countShort: HTMLElement | undefined
  countLong: HTMLElement | undefined
  resetLabelTimeout: ReturnType<typeof setTimeout> | undefined

  constructor(container: HTMLElement) {
    super(container)

    this.grid = this.qs(selectors.grid)
    this.empty = this.qs(selectors.empty)
    this.countShort = this.qs(selectors.countShort)
    this.countLong = this.qs(selectors.countLong)

    this.onGridClick = this.onGridClick.bind(this)
    this.onGridSubmit = this.onGridSubmit.bind(this)

    // Delegated — listeners live on in-container elements and are torn down with the page DOM
    this.grid?.addEventListener('click', this.onGridClick)
    this.grid?.addEventListener('submit', this.onGridSubmit)

    this.load()
  }

  getHandles(): string[] {
    try {
      const parsed = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]')

      return Array.isArray(parsed) ? parsed.filter(h => typeof h === 'string') : []
    }
    catch {
      return []
    }
  }

  setHandles(handles: string[]) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(handles))
  }

  async load() {
    const grid = this.grid

    if (!grid) return

    const handles = this.getHandles()

    if (!handles.length) {
      this.renderState(0)
      return
    }

    const results = await Promise.allSettled(
      handles.map(async handle => {
        const response = await fetch(`/products/${handle}.js`)

        if (!response.ok) {
          throw new Error(`Product not found: ${handle}`)
        }

        return await response.json() as ProductJSON
      })
    )

    const products = results
      .filter((r): r is PromiseFulfilledResult<ProductJSON> => r.status === 'fulfilled')
      .map(r => r.value)

    // Prune handles that no longer resolve to a product
    if (products.length !== handles.length) {
      this.setHandles(products.map(p => p.handle))
    }

    grid.innerHTML = products.map(product => this.renderItem(product)).join('')
    this.renderState(products.length)
  }

  renderState(count: number) {
    if (!this.grid || !this.empty) return

    this.grid.hidden = count === 0
    this.empty.hidden = count > 0

    // Figma 237:863 "6 saved." (mobile) / 237:687 "6 pieces saved." (desktop);
    // nbsp preserves the line so the header rule stays put when empty (357:2)
    if (this.countShort) this.countShort.textContent = count > 0 ? `${count} saved.` : '\u00A0'
    if (this.countLong) this.countLong.textContent = count > 0 ? `${count} ${pluralize(count, 'piece')} saved.` : '\u00A0'
  }

  renderItem(product: ProductJSON): string {
    const compareAt = product.compare_at_price
    const isOnSale = compareAt !== null && compareAt > product.price
    const isNew = product.tags.includes('New')
    const sizeOption = product.options.find(option => option.name.toLowerCase().includes('size'))

    const priceHtml = isOnSale
      ? `<s class="text-muted mr-1">${this.money(compareAt)}</s>${this.money(product.price)}`
      : this.money(product.price)

    // Chip — mirrors snippets/chip.liquid inside the card's media frame
    const chipHtml = (isOnSale || isNew)
      ? `<div class="absolute left-2 top-2 md:left-3 md:top-4 z-1">
          <span class="pf-chip inline-flex items-center bg-ground text-ink-soft text-[7px] h-3.5 px-[5px] md:text-[9px] md:h-[18px] md:px-[7px] pt-[2px] font-medium uppercase tracking-label leading-none">${isOnSale ? 'SALE' : 'NEW'}</span>
        </div>`
      : ''

    const image = product.images[0]
    const imageHtml = image
      ? `<div class="product-card__img">
          <img
            src="${this.imageUrl(image, 900)}"
            srcset="${this.imageUrl(image, 400)} 400w, ${this.imageUrl(image, 600)} 600w, ${this.imageUrl(image, 900)} 900w"
            sizes="(max-width: 47.98rem) 50vw, (max-width: 79.98rem) 33vw, 25vw"
            alt="${this.esc(product.title)}"
            class="lazy-image"
            loading="lazy"
          >
        </div>`
      : ''

    // Size row — Figma 237:718: text labels on 30px slots; sold-out values muted to disabled
    let sizesHtml = ''
    let defaultVariant: ProductJSONVariant | undefined = product.variants.find(v => v.available) || product.variants[0]

    if (sizeOption) {
      defaultVariant = undefined // size must be chosen first

      const optionIndex = sizeOption.position - 1
      const chips = sizeOption.values.map(value => {
        const matches = product.variants.filter(v => [v.option1, v.option2, v.option3][optionIndex] === value)
        const variant = matches.find(v => v.available)

        if (!variant) {
          return `<button type="button" class="block w-[30px] text-left text-label tracking-2 text-disabled" disabled aria-disabled="true">${this.esc(value)}</button>`
        }

        return `<button type="button" class="block w-[30px] text-left text-label tracking-2 text-ink py-1 -my-1 hover:underline underline-offset-4 decoration-1 aria-pressed:underline" data-wishlist-size data-variant-id="${variant.id}" aria-pressed="false">${this.esc(value)}</button>`
      })

      sizesHtml = `<div class="flex mt-2 md:mt-5" role="group" aria-label="Select a size">${chips.join('')}</div>`
    }

    // Add to bag — Figma 237:722 button/secondary: ink hairline, 12px Medium +4% caps-free label, 36/40 tall
    const formHtml = `
      <form data-wishlist-form>
        <input type="hidden" name="id" value="${defaultVariant ? defaultVariant.id : ''}">
        <input type="hidden" name="quantity" value="1">
        ${sizesHtml}
        <button type="submit" class="inline-flex items-center justify-center w-full h-9 md:h-10 mt-2 border border-ink bg-transparent text-ink text-label font-medium tracking-4 leading-none select-none transition-colors duration-200 hover:bg-ink hover:text-ground disabled:opacity-40 disabled:pointer-events-none" data-wishlist-submit${defaultVariant && defaultVariant.available ? '' : ' disabled'}>
          <span data-label>Add to bag</span>
        </button>
      </form>`

    // Card block mirrors snippets/product-card.liquid; remove button per Figma 237:716
    return `
      <li class="relative" data-wishlist-item data-handle="${this.esc(product.handle)}">
        <div class="product-card group relative flex flex-col">
          <a href="${product.url}" class="product-card__media relative block w-full aspect-product bg-placeholder overflow-hidden" title="${this.esc(product.title)}" tabindex="-1">
            ${chipHtml}
            ${imageHtml}
          </a>
          <a href="${product.url}" class="block pt-[13px] md:pt-[15px]" title="${this.esc(product.title)}">
            ${product.vendor ? `<p class="text-[8px] md:text-[9px] uppercase tracking-10 text-ink-soft truncate">${this.esc(product.vendor)}</p>` : ''}
            <p class="text-[11px] md:text-ui text-ink leading-snug mt-px md:mt-[5px]">${this.esc(product.title)}</p>
            <p class="text-[10px] md:text-label text-ink leading-none mt-[9px] md:mt-2">${priceHtml}</p>
          </a>
        </div>
        <button type="button" class="absolute top-2 right-2.5 z-1 flex items-center justify-center size-6.5 bg-ground/92 border border-ink text-ink" data-wishlist-remove aria-label="Remove ${this.esc(product.title)} from wishlist">
          <span class="text-body-lg leading-none" aria-hidden="true">&times;</span>
        </button>
        ${formHtml}
      </li>`
  }

  onGridClick(e: MouseEvent) {
    const target = e.target as HTMLElement

    const removeButton = target.closest(selectors.remove)
    if (removeButton) {
      this.removeItem(removeButton.closest(selectors.item) as HTMLElement | null)
      return
    }

    const sizeButton = target.closest(selectors.size) as HTMLButtonElement | null
    if (sizeButton) {
      this.selectSize(sizeButton)
    }
  }

  selectSize(button: HTMLButtonElement) {
    const form = button.closest(selectors.form) as HTMLFormElement | null

    if (!form) return

    form.querySelectorAll(selectors.size).forEach(el => {
      el.setAttribute('aria-pressed', toAriaBoolean(el === button))
    })

    const variantInput = form.querySelector(selectors.variantInput) as HTMLInputElement | null
    const submit = form.querySelector(selectors.submit) as HTMLButtonElement | null

    if (variantInput) variantInput.value = button.dataset.variantId || ''
    if (submit) submit.disabled = !button.dataset.variantId
  }

  removeItem(item: HTMLElement | null) {
    if (!item) return

    const handle = item.dataset.handle

    this.setHandles(this.getHandles().filter(h => h !== handle))
    item.remove()

    this.renderState(this.qsa(selectors.item).length)
  }

  onGridSubmit(e: SubmitEvent) {
    e.preventDefault()

    const form = e.target as HTMLFormElement

    if (!form.matches(selectors.form) || form.getAttribute('aria-busy') === 'true') return

    const variantInput = form.querySelector(selectors.variantInput) as HTMLInputElement | null
    const submit = form.querySelector(selectors.submit) as HTMLButtonElement | null
    const label = form.querySelector(selectors.submitLabel) as HTMLElement | null

    if (!variantInput?.value || !submit || !label) return

    const restingText = label.textContent

    form.setAttribute('aria-busy', toAriaBoolean(true))
    submit.disabled = true
    label.textContent = getAppString('adding', 'Adding...')

    CartAPI.addItemFromForm(form) // cartAPI.update opens the AJAX cart
      .then(() => {
        label.textContent = getAppString('added', 'Added!')

        clearTimeout(this.resetLabelTimeout)
        this.resetLabelTimeout = setTimeout(() => {
          label.textContent = restingText
        }, 1000)
      })
      .catch(() => {
        label.textContent = restingText
      })
      .finally(() => {
        form.removeAttribute('aria-busy')
        submit.disabled = false
      })
  }

  onUnload(e: ThemeEditorSectionUnloadEvent) {
    clearTimeout(this.resetLabelTimeout)
    super.onUnload(e)
  }

  // SEK without decimals — consistent with the cart (see searchOverlay.money)
  money(cents: number): string {
    return `${(cents / 100).toLocaleString('sv-SE', { maximumFractionDigits: 0 })}\u00A0kr`
  }

  imageUrl(src: string, width: number): string {
    return `${src}${src.includes('?') ? '&' : '?'}width=${width}`
  }

  esc(s: string): string {
    return s.replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c] as string))
  }
}
