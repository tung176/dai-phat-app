import { describe, expect, it } from 'vitest'
import { bangGiaGia } from './bang-gia-gia.ts'
import { docBangDoiChieu } from './nhap-lo.ts'
import { bang, lap } from './nhap-lo.thu.ts'

const { chanGa } = bangGiaGia

describe('lưu từ thẻ nháp', () => {
  it('chỉ ghi thẻ đã tick; lưu dòng dịch vụ, mô tả mới và chữ sổ trong ghi chú', async () => {
    const h = lap()
    const b = bang({ ma: 'a', khach: 'Giả Một', tien: 75000, moTa: '1 chăn' }, { ma: 'b', khach: 'Giả Hai', tien: 50000 })
    const [a] = (await h.nhapLo.xemTruoc(b)).phieu
    const chiTiet = { dong: [{ dichVu: chanGa, tien: 75000 }], tongTienSo: 75000 }
    await h.nhapLo.ghi(
      b,
      { dichVu: { [a!.khoa]: { chiTiet, moTa: chanGa.ten, ghiChu: 'Sổ: 1 chăn' } } },
      { duyet: true, chiKhoa: [a!.khoa] },
    )
    const ds = await h.phieu.danhSach()
    expect(ds).toHaveLength(1)
    expect(ds[0]).toMatchObject({ moTa: chanGa.ten, ghiChu: 'Sổ: 1 chăn', tongTien: 75000, nhan: 'Chờ trả khách' })
    expect(ds[0]!.chiTietTien?.dong[0]).toEqual({ dichVu: chanGa, tien: 75000 })
  })

  it('không tick thẻ nào thì không ghi gì', async () => {
    const h = lap()
    await h.nhapLo.ghi(bang({ ma: 'a' }), {}, { duyet: true, chiKhoa: [] })
    expect(await h.phieu.danhSach()).toHaveLength(0)
  })

  it('khách mới được lưu số trong sổ; khách cũ đã có số khác chỉ ghi đè khi đồng ý', async () => {
    const h = lap()
    await h.nhapLo.ghi(bang({ ma: 'a', khach: 'Người Lạ', soDienThoai: '0900000111' }), {}, { duyet: true })
    const [k] = await h.khach.danhSach()
    expect(k!.soDienThoai).toBe('0900000111')

    const b = { ...bang({ ma: 'z', khach: 'Người Lạ', soDienThoai: '0900000222', ngayNhan: '2026-11-09' }), lo: 'lo-2' }
    const p = (await h.nhapLo.xemTruoc(b)).phieu[0]!
    const khach = { [p.khach.khoa]: { khachId: k!.id } }
    await h.nhapLo.ghi(b, { khach }, { duyet: true })
    expect((await h.khach.lay(k!.id))!.soDienThoai).toBe('0900000111')
    const b2 = { ...bang({ ma: 'y', khach: 'Người Lạ', soDienThoai: '0900000222', ngayNhan: '2026-11-10' }), lo: 'lo-3' }
    const q = (await h.nhapLo.xemTruoc(b2)).phieu[0]!
    await h.nhapLo.ghi(b2, { khach, capNhatSo: { [q.khoa]: true } }, { duyet: true })
    expect((await h.khach.lay(k!.id))!.soDienThoai).toBe('0900000222')
  })

  it('bảng đối chiếu đọc được ô số điện thoại', () => {
    const r = docBangDoiChieu(
      JSON.stringify({ dinhDang: 'bang-doi-chieu-so', phienBan: 1, lo: 'x', dong: [{ ma: '1', khach: 'A', moTa: 'b', soDienThoai: ' 0900000111 ' }] }),
    )
    expect(r.bang.dong[0]!.soDienThoai).toBe('0900000111')
  })
})
