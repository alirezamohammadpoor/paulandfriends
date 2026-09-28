import { describe, it, expect } from 'vitest'
import { formatMoney } from '@/core/utils/currency'

describe('formatMoney', () => {
  it('formats SEK with a space separator and suffix', () => {
    expect(formatMoney(1995, '12 345,00 kr')).toBe('1 995 kr')
    expect(formatMoney('12500.00', '12 345,00 kr')).toBe('12 500 kr')
  })

  it('formats USD with a prefix symbol', () => {
    expect(formatMoney('215.00', '$12,345.00')).toBe('$215')
    expect(formatMoney('1215.50', '$12,345.00')).toBe('$1,215.50')
  })

  it('keeps decimals only when they are not zero', () => {
    expect(formatMoney(99.9, '€12.345,00')).toBe('€99,90')
  })

  it('handles no-decimal formats', () => {
    expect(formatMoney(1995, '12 345 kr')).toBe('1 995 kr')
  })

  it('handles formats without a thousands separator', () => {
    expect(formatMoney(12500, '12345.00 kr')).toBe('12500 kr')
  })

  it('falls back to kronor without a sample', () => {
    expect(formatMoney(1995, '')).toBe('1 995 kr')
  })

  it('returns non-numeric input unchanged', () => {
    expect(formatMoney('abc', '$12,345.00')).toBe('abc')
  })
})
