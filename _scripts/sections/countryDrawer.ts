import BaseSection from '@/sections/base'
import CountryDrawer from '@/components/drawer/countryDrawer'

export default class CountryDrawerSection extends BaseSection {
  static TYPE = 'country-drawer'

  drawer: CountryDrawer

  constructor(container: HTMLElement) {
    super(container)

    this.drawer = new CountryDrawer(this.qs(CountryDrawer.SELECTOR))
  }

  onSectionSelect() {
    this.drawer.open()
  }

  onSectionDeselect() {
    this.drawer.close()
  }

  onNavigateOut() {
    this.drawer.close()
  }
}
