import { describe, expect, it } from 'vitest'
import type { DichVu } from './bang-gia.ts'
import { ghepDichVu, kgSuyRa, kiemTraDichVu, tachMon } from './phieu-nhap.ts'

const kg = (ten: string, donGia: number, duoiKg?: number, tien?: number): DichVu => ({
  ma: ten,
  ten,
  kieu: 'kg',
  donGia,
  ...(duoiKg ? { toiThieu: { duoiKg, tien: tien! } } : {}),
})
const cai = (ten: string, donGia: number): DichVu => ({ ma: ten, ten, kieu: 'so-luong', donGia })

const QA = kg('Giặt & Sấy quần áo thông thường', 14000, 2, 28000)
const CHAN = kg('Giặt Chăn-Màn-Rèm-Ga mỏng ( dưới 2kg tính thành 2kg)', 25000, 2, 50000)
const DON = cai('Giặt và sấy cho đơn hàng < 2kg', 25000)
const TAY = cai('Tẩy quần áo', 20000)
const GIAY = [cai('Vệ sinh giày da', 50000), cai('Vệ sinh giày phổ thông', 40000)]
const VEST = [cai('Giặt Chăm Sóc Áo Vest Lẻ', 50000), cai('Là Hơi Vest - Áo Dài - Váy', 7000)]
const AO_DA = cai('Giặt Chăm Sóc Áo Da', 80000)
const KHOAC = cai('Giặt Chăm Sóc Áo Khoác Các Loại', 70000)
const BANG = [QA, CHAN, DON, TAY, ...GIAY, ...VEST, AO_DA, KHOAC]
const ghep = (moTa: string, tien?: number) => ghepDichVu(moTa, tien, BANG)

describe('tách món', () => {
  it('tách theo phẩy và cộng nhưng giữ số thập phân', () => {
    expect(tachMon('1 balo 30, chăn 3,5kg + 1 áo')).toEqual(['1 balo 30', 'chăn 3,5kg', '1 áo'])
  })
})

describe('ghép dịch vụ', () => {
  it.each(['1 túi quần áo', '1 sọt quần áo', '1 túi nhỏ quần áo', 'quần áo'])('"%s" là quần áo thường', (m) => {
    expect(ghep(m, 70000)[0]).toMatchObject({ dichVu: QA, tien: 70000 })
    expect(kgSuyRa(QA, 70000)).toBe(5)
  })

  it('quần áo đúng 25.000đ là đơn dưới 2kg, số lượng 1; dưới mức khác thì để chọn', () => {
    expect(ghep('1 túi quần áo', 25000)[0]).toMatchObject({ dichVu: DON, soLuong: 1 })
    expect(ghep('1 túi quần áo', 20000)[0]!.dichVu).toBeUndefined()
  })

  it('chăn, ga, màn, rèm là một dịch vụ khi đủ mức tối thiểu', () => {
    expect(ghep('2 chăn', 120000)[0]).toMatchObject({ dichVu: CHAN, soLuong: 2 })
    expect(ghep('chăn nhỏ', 40000)[0]!.dichVu).toBeUndefined()
    expect(ghep('2 chăn 5,5kg', 140000)[0]).toMatchObject({ kg: 5.5 })
  })

  it('"tẩy 80" thành 4 lần tẩy 20k; món chính bằng tổng trừ tiền tẩy', () => {
    const d = ghep('1 túi quần áo, tẩy 80', 150000)
    expect(d[0]).toMatchObject({ dichVu: QA, tien: 70000 })
    expect(d[1]).toMatchObject({ dichVu: TAY, soLuong: 4, tien: 80000 })
    expect(kiemTraDichVu(d, 150000).chiTiet?.dong).toHaveLength(2)
  })

  it('tiền tẩy không chia hết cho đơn giá thì để trống số lần', () => {
    expect(ghep('tẩy 50', 50000)[0]!.soLuong).toBeUndefined()
  })

  it('nhiều món chính: chọn sẵn dịch vụ nhận ra được nhưng không chia tiền', () => {
    const d = ghep('1 túi quần áo, 1 áo vét', 150000)
    expect(d.map((x) => x.tien)).toEqual([undefined, undefined])
    expect(d[0]!.dichVu).toBe(QA)
    expect(d[1]!.dichVu).toBeUndefined()
    expect(d[1]!.goiY).toEqual([VEST[0]])
  })

  it('giày chỉ gợi ý, lấy số đôi; phân biệt áo da với áo dạ', () => {
    expect(ghep('2 đôi giày', 100000)[0]).toMatchObject({ goiY: GIAY, soLuong: 2 })
    expect(ghep('2 đôi giày', 100000)[0]!.dichVu).toBeUndefined()
    expect(ghep('1 áo da', 80000)[0]!.goiY).toEqual([AO_DA])
    expect(ghep('1 áo dạ', 70000)[0]!.goiY).toEqual([KHOAC])
  })

  it.each(['1 đệm ngồi', 'thảm', '1 túi', '2 gối'])('"%s" để trống, không đoán', (m) => {
    expect(ghep(m, 50000)[0]).toMatchObject({ goiY: [] })
    expect(ghep(m, 50000)[0]!.dichVu).toBeUndefined()
  })
})

describe('chặn thẻ chưa đủ', () => {
  it('thiếu dịch vụ, thiếu tiền, thiếu số lượng hoặc tổng lệch sổ thì báo lỗi', () => {
    expect(kiemTraDichVu([], 1000).loi).toBeTruthy()
    expect(kiemTraDichVu([{ chu: 'thảm', tien: 1000 }], 1000).loi).toContain('thảm')
    expect(kiemTraDichVu([{ chu: 'a', dichVu: QA }], 70000).loi).toContain('thành tiền')
    expect(kiemTraDichVu([{ chu: 'a', dichVu: TAY, tien: 20000 }], 20000).loi).toContain('số lượng')
    expect(kiemTraDichVu([{ chu: 'a', dichVu: QA, tien: 60000 }], 70000).loi).toContain('còn thiếu 10.000')
  })

  it('không có kg trong sổ thì chỉ lưu tiền; chưa có tiền sổ thì chỉ cần dịch vụ', () => {
    expect(kiemTraDichVu([{ chu: 'a', dichVu: QA, tien: 70000 }], 70000).chiTiet?.dong[0]).toEqual({ dichVu: QA, tien: 70000 })
    expect(kiemTraDichVu([{ chu: 'a', dichVu: QA }], undefined)).toEqual({})
  })
})
