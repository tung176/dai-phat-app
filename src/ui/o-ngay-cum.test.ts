import { describe, expect, it } from 'vitest'
import { cumTai, dienDu, khoangCum, sauKhiGo } from './o-ngay-cum.ts'

describe('ô ngày chia cụm', () => {
  it('biết con trỏ đang ở cụm nào', () => {
    expect([0, 2, 3, 5, 6, 10].map((v) => cumTai('05/03/2030', v))).toEqual([0, 0, 1, 1, 2, 2])
  })

  it('cho đầu và cuối từng cụm', () => {
    expect([0, 1, 2].map((i) => khoangCum('05/03/2030', i))).toEqual([[0, 2], [3, 5], [6, 10]])
    expect(khoangCum('05', 1)).toBeUndefined()
    expect(khoangCum('', 0)).toEqual([0, 0])
  })

  it('thêm số 0 cho ngày, tháng một chữ số', () => {
    expect(dienDu('5/03/2030', 0)).toBe('05/03/2030')
    expect(dienDu('05/3/2030', 1)).toBe('05/03/2030')
    expect(dienDu('05/03/203', 2)).toBe('05/03/203')
    expect(dienDu('0/03/2030', 0)).toBe('0/03/2030')
  })

  it('đủ hai số thì bôi đen cụm sau', () => {
    expect(sauKhiGo('15/03/2030', 2)).toEqual({ gia: '15/03/2030', chon: [3, 5] })
    expect(sauKhiGo('05/11/2030', 5)).toEqual({ gia: '05/11/2030', chon: [6, 10] })
    expect(sauKhiGo('1/03/2030', 1)).toEqual({ gia: '1/03/2030' })
  })

  it('gõ vào ô trống thì tự thêm dấu /', () => {
    expect(sauKhiGo('15', 2)).toEqual({ gia: '15/', chon: [3, 3] })
    expect(sauKhiGo('15/03', 5)).toEqual({ gia: '15/03/', chon: [6, 6] })
    expect(sauKhiGo('15//', 4)).toEqual({ gia: '15/' })
  })

  it('không nhảy khi đang gõ năm', () => {
    expect(sauKhiGo('15/03/20', 8)).toEqual({ gia: '15/03/20' })
  })
})
