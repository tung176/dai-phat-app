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
