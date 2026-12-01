import { describe, expect, it } from 'vitest'
import { bamCotSap, SAP_CHUA_LAY, xemDoChuaLay, type DieuKienChuaLay } from './danh-sach-phieu.ts'
import type { Phieu } from './types.ts'
import { phieuSangCsv } from './xuat-phieu.ts'

const HOM_NAY = '2026-12-01'

const phieu = (id: string, ngayNhan: string, tongTien?: number, nhan?: Phieu['nhan']): Phieu => ({
  id,
  khachId: 'k',
  khach: { id: 'k', ten: `Mẫu ${id}`, tenHienThi: `Mẫu ${id}` },
  ngayNhan,
  moTa: 'đồ mẫu',
  trangThai: 'chua-thanh-toan',
  ...(tongTien !== undefined ? { tongTien } : {}),
  nhan: nhan ?? (tongTien === undefined ? 'Chưa tính tiền' : 'Chờ trả khách'),
})

const ds = [
  phieu('a', '2025-12-01', 50000), // 365 ngày
  phieu('b', '2026-09-02', 70000), // 90
  phieu('c', '2026-11-01', 30000), // 30
  phieu('d', '2026-11-23', 200000), // 8
  phieu('e', '2026-11-24', 10000), // 7
  phieu('f', '2026-11-30'), // 1, chưa tính tiền
  phieu('g', '2026-11-20'), // 11, chưa tính tiền, quá hạn
  phieu('x', '2026-11-01', 999000, 'Đã trả'),
]

const xem = (o: Partial<DieuKienChuaLay> = {}) =>
  xemDoChuaLay(ds, { homNay: HOM_NAY, nguong: { chuaTinhTien: 7, chuaTraKhach: 30 }, loc: 'Tất cả', soDong: 50, ...o })

const thuTu = (kq: ReturnType<typeof xem>) => kq.hien.map((m) => m.phieu.id).join('')

describe('đồ chưa lấy', () => {
  it('mặc định cũ nhất trước, bỏ phiếu đã trả; đếm theo tab', () => {
    const kq = xem()
    expect(thuTu(kq)).toBe('abcgdef')
    expect(kq.dem).toEqual({ 'Tất cả': 7, 'Chưa tính tiền': 2, 'Chờ trả khách': 5, 'Quá hạn': 3 })
    expect(thuTu(xem({ loc: 'Quá hạn' }))).toBe('abg')
    expect(thuTu(xem({ loc: 'Chưa tính tiền' }))).toBe('gf')
  })

  it('xếp mới nhất trước, hoặc theo số tiền; phiếu chưa có tiền luôn cuối', () => {
    expect(thuTu(xem({ sap: bamCotSap(SAP_CHUA_LAY, 'ngayNhan') }))).toBe('fedgcba')
    const lon = bamCotSap(SAP_CHUA_LAY, 'tongTien')
    expect(thuTu(xem({ sap: lon }))).toBe('dbacefg')
    expect(thuTu(xem({ sap: bamCotSap(lon, 'tongTien') }))).toBe('ecabdgf')
  })

  it('báo cáo chỉ cộng phiếu đã có tiền; chưa tính tiền chỉ đếm', () => {
    const { baoCao } = xem()
    expect(baoCao.chuaThu).toEqual({ so: 5, tien: 360000 })
    expect(baoCao.quaHan).toEqual({ so: 2, tien: 120000 })
    expect(baoCao.chuaTinhTien).toBe(2)
    expect(baoCao.theoTuoi.map((t) => [t.ten, t.so, t.tien])).toEqual([
      ['0–7 ngày', 1, 10000],
      ['8–30 ngày', 2, 230000],
      ['31–90 ngày', 1, 70000],
      ['Trên 90 ngày', 1, 50000],
    ])
  })

  it('đổi tab không đổi báo cáo; lọc ngày và từ khóa thì đổi', () => {
    expect(xem({ loc: 'Chưa tính tiền' }).baoCao).toEqual(xem().baoCao)
    expect(xem({ tuNgay: '2026-11-01', denNgay: '2026-11-23' }).baoCao.chuaThu).toEqual({ so: 2, tien: 230000 })
    expect(xem({ tuKhoa: 'mau a' }).baoCao.chuaThu).toEqual({ so: 1, tien: 50000 })
  })

  it('cắt theo trang sau khi sắp; tổng tính trên mọi trang', () => {
    const kq = xem({ soDong: 2 })
    expect(thuTu(kq)).toBe('ab')
    expect(kq.tong).toBe(7)
  })

  it('file xuất thêm được cột số ngày tồn ở cuối', () => {
    const kq = xem({ soDong: 1 })
    const ngay = new Map(kq.hien.map((m) => [m.phieu.id, m.soNgay]))
    const [dau, dong] = phieuSangCsv(
      kq.hien.map((m) => m.phieu),
      { ten: 'Số ngày tồn', gia: (p) => String(ngay.get(p.id)) },
    ).split('\r\n')
    expect(dau!.endsWith('Cách trả,Số ngày tồn')).toBe(true)
    expect(dong!.endsWith(',365')).toBe(true)
  })
})
