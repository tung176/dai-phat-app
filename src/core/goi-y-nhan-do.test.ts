import { describe, expect, it } from 'vitest'
import type { DichVu } from './bang-gia.ts'
import { goiYDichVu, khachTrungTen, laChuoiSo, laDoiSoKhach, soCanLuu, xepKhachGoiY } from './goi-y-nhan-do.ts'
import { xemKhach } from './khach-service.ts'

const dv = (ten: string): DichVu => ({ ma: ten, ten, kieu: 'kg', donGia: 1000 })
const BANG = [dv('Chăn mẫu dày'), dv('Giặt áo mẫu'), dv('Giặt giày mẫu'), dv('Tẩy áo mẫu')]
const ten = (ds: DichVu[]) => ds.map((d) => d.ten)

const khach = (tenGoc: string, soDienThoai?: string) =>
  xemKhach({
    id: tenGoc,
    tenGoc,
    ...(soDienThoai ? { soDienThoai } : {}),
    dongYNhanTin: 'chua-hoi',
    nguon: 'nhap-tay',
    ngayTao: '2026-11-01',
  })

describe('gợi ý dịch vụ theo từ khóa', () => {
  it('không dấu, không cần đúng thứ tự; khớp nhiều từ xếp trên', () => {
    expect(ten(goiYDichVu(BANG, 'ao giat'))).toEqual(['Giặt áo mẫu', 'Giặt giày mẫu', 'Tẩy áo mẫu'])
  })

  it('một từ liên quan là ra; đang gõ dở cũng ra', () => {
    expect(ten(goiYDichVu(BANG, 'gia'))).toEqual(['Giặt áo mẫu', 'Giặt giày mẫu'])
    expect(ten(goiYDichVu(BANG, 'giày'))).toContain('Giặt giày mẫu')
  })

  it('chưa gõ thì trả cả bảng; chữ không liên quan thì không có gì', () => {
    expect(goiYDichVu(BANG, '  ')).toHaveLength(4)
    expect(goiYDichVu(BANG, 'xyz')).toEqual([])
    expect(goiYDichVu(BANG, '++')).toEqual([])
  })
})

describe('khách và số điện thoại', () => {
  const ds = [khach('Minh Lan'), khach('Lan Anh'), khach('Lan', '0900000111')]

  it('xếp trùng khít trước, rồi đến tên bắt đầu bằng chữ gõ', () => {
    expect(xepKhachGoiY(ds, 'lan').map((k) => k.tenGoc)).toEqual(['Lan', 'Lan Anh', 'Minh Lan'])
  })

  it('trùng tên không phân biệt dấu và hoa thường; gõ dở không tính là trùng', () => {
    expect(khachTrungTen(ds, 'LÂN').map((k) => k.tenGoc)).toEqual(['Lan'])
    expect(khachTrungTen(ds, 'La')).toEqual([])
  })

  it('nhận ra chuỗi số điện thoại', () => {
    expect(laChuoiSo('0900 000.111')).toBe(true)
    expect(laChuoiSo('Lan 2')).toBe(false)
  })

  it('khách chưa có số thì lưu số vừa nhập', () => {
    expect(soCanLuu(khach('A'), '0900 000 111', false)).toBe('0900000111')
  })

  it('khách đã có số: chỉ ghi đè khi tick; để trống hay giữ nguyên thì không đổi', () => {
    const k = khach('B', '0900000111')
    expect(soCanLuu(k, '0900000222', false)).toBeUndefined()
    expect(soCanLuu(k, '0900000222', true)).toBe('0900000222')
    expect(soCanLuu(k, '', true)).toBeUndefined()
    expect(soCanLuu(k, '0900.000.111', true)).toBeUndefined()
    expect(laDoiSoKhach(k, '0900000222')).toBe(true)
    expect(laDoiSoKhach(khach('A'), '0900000222')).toBe(false)
  })
})
