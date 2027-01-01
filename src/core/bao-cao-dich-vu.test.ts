import { describe, expect, it } from 'vitest'
import { dichVuTheoNam, thongKeDichVu } from './bao-cao-dich-vu.ts'
import type { DichVu } from './bang-gia.ts'
import type { Phieu } from './types.ts'

const dv = (ma: string, kieu: DichVu['kieu'], donGia: number): DichVu => ({ ma, ten: `Dịch vụ ${ma}`, kieu, donGia })
const can = dv('can', 'kg', 20000)
const cai = dv('cai', 'so-luong', 50000)

const p = (id: string, ngayTra: string, dong: unknown[], tongTien = 100000) =>
  ({ id, nhan: 'Đã trả', ngayNhan: ngayTra, ngayTra, tongTien, chiTietTien: { dong } }) as unknown as Phieu

const ds = [
  p('1', '2030-01-05', [{ dichVu: can, kg: 2.5 }, { dichVu: cai, soLuong: 2 }], 150000),
  p('2', '2030-01-06', [{ dichVu: can, tien: 40000 }], 40000),
  p('3', '2030-02-01', [], 70000),
  { ...p('4', '2030-01-07', [{ dichVu: can, kg: 9 }]), nhan: 'Đã hủy' } as Phieu,
]

describe('thống kê dịch vụ', () => {
  it('cộng tiền, số kg, số cái; dòng chỉ có tiền không được ước thành kg', () => {
    const kq = thongKeDichVu(ds, { tuNgay: '2030-01-01', denNgay: '2030-01-31' })
    expect(kq.dichVu.map((d) => [d.ma, d.soPhieu, d.doanhThu, d.soLuong, d.thieuSoLuong])).toEqual([
      ['cai', 1, 100000, 2, 0],
      ['can', 2, 90000, 2.5, 1],
    ])
  })

  it('đếm riêng phiếu chưa phân dịch vụ', () => {
    const kq = thongKeDichVu(ds, { tuNgay: '2030-02-01', denNgay: '2030-02-28' })
    expect(kq.dichVu).toEqual([])
    expect(kq.chuaPhan).toEqual({ soPhieu: 1, tongTien: 70000 })
  })

  it('theo năm: giữ thứ tự top, đánh dấu tháng chưa tới', () => {
    const kq = dichVuTheoNam(ds, 2030, '2030-02-10')
    expect(kq.top.map((d) => d.ma)).toEqual(['cai', 'can'])
    expect(kq.thang[0]).toEqual({ chuaToi: false, doanhThu: [100000, 90000, 0], soLuong: [2, 2.5] })
    expect(kq.thang.map((t) => t.chuaToi).filter(Boolean)).toHaveLength(10)
  })
})

describe('phiếu chuyển từ KiotViet', () => {
  const kv = (dongCu: unknown[], them: object = {}) =>
    ({ id: 'kv', nhan: 'Đã trả', ngayNhan: '2030-03-01', ngayTra: '2030-03-02', tongTien: 90000, dongCu, ...them }) as unknown as Phieu
  const thang = { tuNgay: '2030-03-01', denNgay: '2030-03-31' }
  const dong = [{ maHang: 'can', soLuong: 3.2, donGia: 20000, thanhTien: 64000 }]

  it('đọc dòng hàng gốc, đơn vị theo Bảng giá', () => {
    const kq = thongKeDichVu([kv(dong)], thang, [can, cai])
    expect(kq.dichVu.map((d) => [d.ma, d.kieu, d.doanhThu, d.soLuong])).toEqual([['can', 'kg', 64000, 3.2]])
    expect(kq.chuaPhan.soPhieu).toBe(0)
  })

  it('mã không có trong Bảng giá thì phiếu là chưa phân dịch vụ', () => {
    expect(thongKeDichVu([kv(dong)], thang, [cai]).chuaPhan).toEqual({ soPhieu: 1, tongTien: 90000 })
  })

  it('phiếu đã sửa trong app thì lấy theo bản sửa', () => {
    const sua = kv(dong, { chiTietTien: { dong: [{ dichVu: cai, soLuong: 1 }] } })
    expect(thongKeDichVu([sua], thang, [can, cai]).dichVu.map((d) => d.ma)).toEqual(['cai'])
  })
})
