import { describe, expect, it } from 'vitest'
import { bangGiaGia } from './bang-gia-gia.ts'
import { ghepMoTa, goiYLuongTuTien, lapDongXacNhan, moTaTheoDong, tachMoTa } from './dong-nhan-do.ts'
import { kiemTraDichVu } from './phieu-nhap.ts'
import { laSoLuong, tinhChiTiet } from './tinh-tien.ts'
import { capNhatDongThe, dongTrong } from '../ui/dung-ban-nhap.ts'
import { doiDong, dongMoi, dongNhanTuMoTa, sangDichVuNhan, tinhFormTien } from '../ui/form-tien.ts'

const { giay } = bangGiaGia
const BANG = [giay]
const gia = giay.donGia

describe('số lượng lẻ một chữ số', () => {
  it.each([
    [1, true],
    [1.2, true],
    [0.1, true],
    [2.3000000000000003, true],
    [1.25, false],
    [0, false],
    [-1, false],
    [Number.NaN, false],
  ])('%s hợp lệ: %s', (n, dung) => {
    expect(laSoLuong(n)).toBe(dung)
  })

  it('gợi ý từ tiền làm tròn một chữ số lẻ; quá nhỏ thì không gợi ý', () => {
    expect(goiYLuongTuTien(giay, gia * 2)).toBe(2)
    expect(goiYLuongTuTien(giay, Math.round(gia * 1.23))).toBe(1.2)
    expect(goiYLuongTuTien(giay, 100)).toBeUndefined()
    expect(goiYLuongTuTien(giay, Number.NaN)).toBeUndefined()
  })

  it('mô tả ghi dấu phẩy và đọc ngược lại đúng; cộng dồn không ra số thừa', () => {
    const m = ghepMoTa([{ dichVu: giay, soLuong: 1.2 }])
    expect(m).toBe(`${giay.ten} × 1,2`)
    expect(tachMoTa(m, BANG).dong).toEqual([{ dichVu: giay, soLuong: 1.2 }])
    expect(
      moTaTheoDong('chữ tạm', BANG, [
        { dichVu: giay, soLuong: 1.2, tien: 1000 },
        { dichVu: giay, soLuong: 1.1, tien: 1000 },
      ]),
    ).toBe(`${giay.ten} × 2,3`)
  })

  it('xác nhận, tính tiền và thẻ nháp nhận số lẻ, giữ đúng tiền đã gõ', () => {
    const dong = lapDongXacNhan([{ dichVu: giay, soLuong: 1.2, tien: 71000 }])
    expect(tinhChiTiet({ dong }).tongChot).toBe(71000)
    expect(tinhChiTiet({ dong: [{ dichVu: giay, soLuong: 1.5 }] }).tongChot).toBe(Math.round(gia * 1.5))
    expect(kiemTraDichVu([{ chu: 'x', dichVu: giay, soLuong: 1.2, tien: 71000 }], 71000).loi).toBeUndefined()
    expect(() => lapDongXacNhan([{ dichVu: giay, soLuong: 1.25, tien: 71000 }])).toThrow()
  })

  it('ô số chiếc lúc nhận đồ không đọc nhầm 1,5 thành 15', () => {
    const [d] = sangDichVuNhan(dongNhanTuMoTa(`${giay.ten} × 1,5`, BANG))
    expect(d!.soLuong).not.toBe(15)
  })
})

describe('ô nhập ở Chốt tiền', () => {
  it('gõ tiền trước thì tự điền số lượng, nhận được cả dấu chấm lẫn dấu phẩy', () => {
    const d = doiDong(dongMoi(giay), 'tien', String(Math.round(gia * 1.2)))
    expect(d.soLuong).toBe('1,2')
    expect(tinhFormTien({ dong: [{ ...d, soLuong: '1.2' }], phuThu: [], loaiGiam: '', giaTriGiam: '', lyDoGiam: '' }).chiTiet?.dong[0]?.soLuong).toBe(1.2)
  })

  it('số lượng tự gõ thì giữ nguyên; xóa trống rồi đổi tiền thì gợi ý lại', () => {
    let d = doiDong(dongMoi(giay), 'tien', String(gia))
    d = doiDong(d, 'soLuong', '3')
    d = doiDong(d, 'tien', String(gia * 5))
    expect(d).toMatchObject({ soLuong: '3', tien: String(gia * 5) })
    d = doiDong(d, 'soLuong', '')
    expect(d.soLuong).toBe('')
    expect(doiDong(d, 'tien', String(gia * 2)).soLuong).toBe('2')
  })

  it('gõ số lượng trước thì vẫn tự điền tiền', () => {
    expect(doiDong(dongMoi(giay), 'soLuong', '1,5').tien).toBe(String(Math.round(gia * 1.5)))
  })

  it('số chiếc đã ghi lúc nhận không bị tiền ghi đè', () => {
    expect(doiDong(dongMoi(giay, 2), 'tien', String(gia * 5)).soLuong).toBe('2')
  })
})

describe('ô nhập trên thẻ nháp', () => {
  it('gõ tiền rồi chọn dịch vụ, hoặc ngược lại, đều ra số lượng; số tự gõ được giữ', () => {
    const a = capNhatDongThe(capNhatDongThe(dongTrong('x'), { tien: String(gia * 2) }), { dichVu: giay })
    expect(a.soLuong).toBe('2')
    const b = capNhatDongThe(capNhatDongThe(a, { soLuong: '7' }), { tien: String(gia) })
    expect(b.soLuong).toBe('7')
  })
})
