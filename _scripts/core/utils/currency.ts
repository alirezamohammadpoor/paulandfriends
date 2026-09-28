/**
 * Removes '.00' if found at the end of the string
 *
 * @param  {string} string - formatted price
 * @return {string} formatted value
 */
export function stripTrailingZeros(string: string): string {
  return string.replace(/\.00$/, '')
}

/**
 * Formats an amount in the storefront's active currency, matching Liquid's
 * `money_without_trailing_zeros` (whole amounts drop their decimals).
 *
 * Shopify doesn't expose per-currency money formats to JS, so Liquid renders a
 * sample (`{{ 1234500 | money }}` → "12 345 kr", "$12,345.00"…) into
 * `window.app.moneySample`; separators and symbol placement are read from it.
 *
 * @param  {number|string} amount - amount in major units, e.g. 1995 or "1995.00"
 * @param  {string} [sample] - formatted 12345.00; defaults to window.app.moneySample
 * @return {string} formatted price
 */
export function formatMoney(amount: number | string, sample: string | undefined = window.app?.moneySample): string {
  const n = Number(amount)
  if (Number.isNaN(n)) return String(amount)

  const match = sample?.match(/12(\D?)345(?:(\D)00)?/)
  if (!sample || !match) {
    return `${n.toLocaleString('sv-SE', { maximumFractionDigits: 0 })}\u00a0kr`
  }

  const [digits, thousands, decimal = '.'] = match
  const [whole, cents] = Math.abs(n).toFixed(2).split('.')
  const grouped = whole.replace(/\B(?=(\d{3})+(?!\d))/g, thousands)
  const number = `${n < 0 ? '-' : ''}${grouped}${cents === '00' ? '' : decimal + cents}`
  return sample.replace(digits, number)
}
