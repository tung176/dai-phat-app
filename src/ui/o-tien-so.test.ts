import { describe, expect, it } from 'vitest'
import { themNghin } from './o-tien-so.ts'

describe('gõ tắt tiền theo nghìn', () => {
  it('thêm ba số 0 cho số có 1 đến 3 chữ số', () => {
    expect(themNghin('5')).toBe('5000')
    expect(themNghin(' 50 ')).toBe('50000')
    expect(themNghin('150')).toBe('150000')
  })

  it('giữ nguyên số đã đủ, số 0, ô trống và chữ khác', () => {
    for (const s of ['1000', '50000', '50.000', '0', '', '-5', '3,5', 'abc']) expect(themNghin(s)).toBeUndefined()
  })
})
