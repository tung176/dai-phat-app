import { describe, expect, it } from 'vitest'
import { timPhieu, xemDanhSachPhieu } from './danh-sach-phieu.ts'
import { khoangNhanh } from './khoang-ngay.ts'
import type { Phieu } from './types.ts'

describe('khoảng ngày chọn nhanh', () => {
  it('tính đúng khi vắt qua năm', () => {
    expect(khoangNhanh('2030-01-03')).toEqual([
      ['Hôm nay', '2030-01-03', '2030-01-03'],
      ['7 ngày', '2029-12-28', '2030-01-03'],
      ['Tháng này', '2030-01-01', '2030-01-31'],
      ['Tháng trước', '2029-12-01', '2029-12-31'],
    ])
  })

  it('lấy đúng ngày cuối tháng hai', () => {
    expect(khoangNhanh('2028-03-15')[3]).toEqual(['Tháng trước', '2028-02-01', '2028-02-29'])
  })
})

describe('lọc theo ngày trả', () => {
  const p = (id: string, ngayTra?: string) => ({ id, ngayNhan: '2030-01-01', ngayTra, khach: { ten: 'A', tenHienThi: 'A' }, moTa: '', nhan: ngayTra ? 'Đã trả' : 'Chờ trả khách' }) as unknown as Phieu

  it('gồm cả hai đầu và bỏ phiếu chưa trả', () => {
    const ds = [p('1', '2030-01-02'), p('2', '2030-01-05'), p('3', '2030-01-06'), p('4')]
    expect(timPhieu(ds, { traTu: '2030-01-02', traDen: '2030-01-05' }).map((x) => x.id)).toEqual(['1', '2'])
    expect(timPhieu(ds, {}).length).toBe(4)
  })
})

describe('tổng tiền của danh sách đang lọc', () => {
  const p = (id: string, nhan: string, tongTien?: number) => ({ id, ngayNhan: '2030-01-01', nhan, tongTien, khach: { ten: 'A', tenHienThi: 'A' }, moTa: '' }) as unknown as Phieu
  const ds = [p('1', 'Đã trả', 50000), p('2', 'Chờ trả khách', 70000), p('3', 'Chưa tính tiền'), p('4', 'Đã hủy', 90000)]

  it('cộng mọi phiếu đã chốt tiền trong danh sách, kể cả phần chưa dựng', () => {
    expect(xemDanhSachPhieu(ds, { loc: 'Tất cả', soDong: 1 }).tongTien).toBe(120000)
    expect(xemDanhSachPhieu(ds, { loc: 'Còn việc', soDong: 50 }).tongTien).toBe(70000)
    expect(xemDanhSachPhieu(ds, { loc: 'Đã hủy', soDong: 50 }).tongTien).toBe(90000)
  })
})
