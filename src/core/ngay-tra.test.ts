import { describe, expect, it } from 'vitest'
import { manTuDiaChi } from '../ui/man-hinh.ts'
import { loiNgayTra, ngayHomTruoc } from './ngay-tra.ts'

describe('ngày trả', () => {
  it.each([
    ['2026-11-20', undefined],
    ['2026-12-01', undefined],
    ['2026-11-19', 'Ngày trả không được trước ngày nhận.'],
    ['2026-12-02', 'Ngày trả không được sau hôm nay.'],
  ])('%s', (ngay, loi) => {
    expect(loiNgayTra(ngay, '2026-11-20', '2026-12-01')).toBe(loi)
  })

  it('hôm qua qua được mốc đầu tháng, đầu năm', () => {
    expect(ngayHomTruoc('2026-12-01')).toBe('2026-11-30')
    expect(ngayHomTruoc('2027-01-01')).toBe('2026-12-31')
  })
})

describe('địa chỉ màn', () => {
  it('đọc đúng màn; trống hoặc lạ thì về Phiếu', () => {
    expect(manTuDiaChi('#khach')).toBe('khach')
    expect(manTuDiaChi('#nhap-lo')).toBe('nhap-lo')
    expect(manTuDiaChi('')).toBe('phieu')
    expect(manTuDiaChi('#khong-co')).toBe('phieu')
  })
})
