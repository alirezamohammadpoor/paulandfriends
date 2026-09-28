import Drawer from '@/components/drawer'

const selectors = {
  form: 'form',
  returnTo: 'input[name="return_to"]'
}

export default class CountryDrawer extends Drawer {
  static TYPE = 'country-drawer'

  form: HTMLFormElement | undefined

  constructor(el: HTMLElement) {
    super(el)

    this.form = this.qs(selectors.form) as HTMLFormElement | undefined
    this.onSubmit = this.onSubmit.bind(this)
    this.form?.addEventListener('submit', this.onSubmit)
  }

  destroy() {
    this.form?.removeEventListener('submit', this.onSubmit)
    super.destroy()
  }

  // The drawer is a global section, so Liquid's return_to still points at the page the
  // visitor landed on. Send them back to the page they're on now.
  onSubmit() {
    const returnTo = this.form?.querySelector<HTMLInputElement>(selectors.returnTo)
    if (returnTo) returnTo.value = window.location.pathname + window.location.search
  }
}
