import { describe, expect, it } from 'vitest'
import { bamCotSap, sapMacDinh, xemDanhSachPhieu } from './danh-sach-phieu.ts'
import type { Phieu } from './types.ts'

const phieu = (id: string, ngayNhan: string, ngayTra?: string): Phieu => ({
  id,
  khachId: 'k',
  khach: { id: 'k', ten: 'Mẫu', tenHienThi: 'Mẫu' },
  ngayNhan,
  moTa: 'đồ mẫu',
  ...(ngayTra
    ? { trangThai: 'da-tra', ngayTra, phuongThuc: 'tien-mat', tongTien: 1000, nhan: 'Đã trả' }
    : { trangThai: 'chua-thanh-toan', nhan: 'Chưa tính tiền' }),
})

const ds = [
  phieu('a', '2026-10-18', '2026-11-03'),
  phieu('b', '2026-10-25', '2026-11-01'),
  phieu('c', '2026-10-21', '2026-10-23'),
  phieu('d', '2026-10-20', '2026-11-01'),
  phieu('e', '2026-10-30'),
  phieu('f', '2026-10-01'),
]

const thuTu = (kq: { hien: Phieu[] }) => kq.hien.map((p) => p.id).join('')

describe('sắp xếp danh sách phiếu', () => {
  it('tab Đã trả mặc định theo ngày trả, các tab khác theo ngày nhận', () => {
    expect(sapMacDinh('Đã trả')).toEqual({ cot: 'ngayTra', moiTruoc: true })
    expect(sapMacDinh('Tất cả')).toEqual({ cot: 'ngayNhan', moiTruoc: true })
    expect(thuTu(xemDanhSachPhieu(ds, { loc: 'Đã trả', soDong: 50 }))).toBe('abdc')
    expect(thuTu(xemDanhSachPhieu(ds, { loc: 'Tất cả', soDong: 50 }))).toBe('ebcdaf')
  })

  it('theo ngày trả: phiếu chưa trả luôn ở cuối, dù xuôi hay ngược', () => {
    const xem = (moiTruoc: boolean) =>
      thuTu(xemDanhSachPhieu(ds, { loc: 'Tất cả', soDong: 50, sap: { cot: 'ngayTra', moiTruoc } }))
    expect(xem(true)).toBe('abdcef')
    expect(xem(false)).toBe('cdbafe')
  })

  it('theo ngày nhận cũ trước, cắt trang sau khi sắp', () => {
    const kq = xemDanhSachPhieu(ds, { loc: 'Đã trả', soDong: 2, sap: { cot: 'ngayNhan', moiTruoc: false } })
    expect(thuTu(kq)).toBe('ad')
    expect(kq.tong).toBe(4)
  })

  it('bấm cột khác thì mới trước; bấm lại cột đang xếp thì đảo', () => {
    const dau = sapMacDinh('Tất cả')
    const tra = bamCotSap(dau, 'ngayTra')
    expect(tra).toEqual({ cot: 'ngayTra', moiTruoc: true })
    expect(bamCotSap(tra, 'ngayTra')).toEqual({ cot: 'ngayTra', moiTruoc: false })
    expect(bamCotSap(dau, 'ngayNhan')).toEqual({ cot: 'ngayNhan', moiTruoc: false })
  })
})
