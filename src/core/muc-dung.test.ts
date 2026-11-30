import { describe, expect, it } from 'vitest'
import type { DichVu } from './bang-gia.ts'
import { goiYDichVu, kiemKhachMoi, soDienThoaiSai, xepKhachGoiY } from './goi-y-nhan-do.ts'
import { xemKhach } from './khach-service.ts'
import { mucDungDichVu, mucDungKhach } from './muc-dung.ts'
import type { Phieu } from './types.ts'
import { phieuSangCsv } from './xuat-phieu.ts'

const dv = (ma: string, ten: string): DichVu => ({ ma, ten, kieu: 'so-luong', donGia: 1000 })
const BANG = [dv('a', 'Chăm sóc áo dài thử'), dv('b', 'Chăm sóc áo khoác thử'), dv('c', 'Chăm sóc quần thử')]

const phieu = (id: string, khachId: string, o: Partial<Phieu> = {}): Phieu => ({
  id,
  khachId,
  ngayNhan: '2026-11-01',
  moTa: 'gõ tay',
  trangThai: 'chua-thanh-toan',
  khach: { id: khachId, ten: 'Mẫu', tenHienThi: 'Mẫu' },
  nhan: 'Chưa tính tiền',
  ...o,
})

const khach = (id: string, tenGoc: string, soDienThoai?: string) =>
  xemKhach({ id, tenGoc, ...(soDienThoai ? { soDienThoai } : {}), dongYNhanTin: 'chua-hoi', nguon: 'nhap-tay', ngayTao: '2026-11-01' })

describe('xếp theo mức sử dụng', () => {
  const phieus = [
    phieu('1', 'k2', { ngayNhan: '2026-11-02' }),
    phieu('2', 'k2', { dongCu: [{ maHang: 'b', soLuong: 1, donGia: 1, thanhTien: 1 }] }),
    phieu('3', 'k1', { moTa: 'Chăm sóc quần thử × 2' }),
    phieu('4', 'k3', { chiTietTien: { dong: [{ dichVu: BANG[1]!, soLuong: 1 }] } }),
    phieu('5', 'k1', { trangThai: 'da-huy', nhan: 'Đã hủy' }),
    phieu('6', 'k1', { daXoa: true }),
  ]

  it('đếm lần đến của khách, bỏ phiếu hủy và ẩn', () => {
    const m = mucDungKhach(phieus)
    expect(m.get('k2')).toEqual({ soLan: 2, ganNhat: '2026-11-02' })
    expect(m.get('k1')!.soLan).toBe(1)
  })

  it('khách đến nhiều đứng trên; bằng nhau thì đến gần đây hơn', () => {
    const ds = [khach('k0', 'Lan Không'), khach('k1', 'Lan Một'), khach('k2', 'Lan Hai')]
    expect(xepKhachGoiY(ds, 'lan', mucDungKhach(phieus)).map((k) => k.id)).toEqual(['k2', 'k1', 'k0'])
  })

  it('đếm dịch vụ từ dòng đã chốt, dòng KiotViet hoặc mô tả do app ghép', () => {
    const m = mucDungDichVu(phieus, BANG)
    expect([m.get('a'), m.get('b'), m.get('c')]).toEqual([undefined, 2, 1])
  })

  it('cùng số từ khớp thì dịch vụ dùng nhiều đứng trên; khớp nhiều từ vẫn đứng trước', () => {
    const m = mucDungDichVu(phieus, BANG)
    expect(goiYDichVu(BANG, 'cham soc', m).map((d) => d.ma)).toEqual(['b', 'c', 'a'])
    expect(goiYDichVu(BANG, 'cham soc dai', m)[0]!.ma).toBe('a')
    expect(goiYDichVu(BANG, '', m)[0]!.ma).toBe('b')
  })
})

describe('cùng tên, khác số', () => {
  const coSo = khach('1', 'Mẫu Trùng', '0900000111')
  const khacNguoi = khach('2', 'Mẫu Khác', '0900000333')

  it('số khác với mọi khách cùng tên đã có số: là khách mới, không hỏi', () => {
    expect(kiemKhachMoi([coSo, khacNguoi], 'mau trung', '0900000222')).toBeUndefined()
  })

  it('còn khách cùng tên chưa có số: chỉ hỏi về người đó', () => {
    const r = kiemKhachMoi([coSo, khach('3', 'Mẫu Trùng')], 'mau trung', '0900000222')
    expect(r).toMatchObject({ lyDo: 'trung-ten' })
    expect(r!.khach.map((k) => k.id)).toEqual(['3'])
  })

  it('số đang là của khách khác tên: chỉ ra khách đó', () => {
    expect(kiemKhachMoi([coSo, khacNguoi], 'Người Lạ', '0900 000 333')).toMatchObject({ lyDo: 'trung-so', khach: [{ id: '2' }] })
  })

  it('không nhập số mà trùng tên thì hỏi; tên mới, số mới thì không', () => {
    expect(kiemKhachMoi([coSo], 'mau trung', '')).toMatchObject({ lyDo: 'trung-ten' })
    expect(kiemKhachMoi([coSo], 'Người Lạ', '0900000999')).toBeUndefined()
  })

  it.each([['chữ không phải số', true], ['090000011', true], ['1900000111', true], ['0900 000.111', false], ['', false]])(
    'ô số "%s" sai: %s',
    (so, sai) => {
      expect(soDienThoaiSai(so)).toBe(sai)
    },
  )
})

describe('xuất CSV', () => {
  it('có BOM, giữ số 0 đầu của số điện thoại, chặn công thức, bọc dấu phẩy', () => {
    const csv = phieuSangCsv([
      phieu('1', 'k', {
        moTa: '=1+1',
        ghiChu: 'a, "b"',
        tongTien: 50000,
        khach: { id: 'k', ten: 'Mẫu', tenHienThi: 'Mẫu (tầng 2)', soDienThoai: '0900000111' },
      }),
    ])
    expect(csv.startsWith('\uFEFFNgày nhận,Khách,')).toBe(true)
    const dong = csv.split('\r\n')[1]!
    expect(dong).toBe(`01/11/2026,Mẫu,tầng 2,"=""0900000111""",'=1+1,"a, ""b""",50000,Chưa tính tiền,,`)
  })
})
