import BaseSection from '@/sections/base'
import SearchDrawer from '@/components/drawer/searchDrawer'

export default class SearchDrawerSection extends BaseSection {
  static TYPE = 'search-drawer'

  drawer: SearchDrawer

  constructor(container: HTMLElement) {
    super(container)

    this.drawer = new SearchDrawer(this.qs(SearchDrawer.SELECTOR))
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
