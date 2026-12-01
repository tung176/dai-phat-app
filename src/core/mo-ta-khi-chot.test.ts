import { describe, expect, it } from 'vitest'
import { bangGiaGia } from './bang-gia-gia.ts'
import { moTaTheoDong } from './dong-nhan-do.ts'
import { bang, lap } from './nhap-lo.thu.ts'
import { dichVuMacDinh, kiemTraThe } from '../ui/dung-ban-nhap.ts'

const { quanAoThuong, giay } = bangGiaGia
const BANG = [quanAoThuong, giay]

describe('xác nhận dịch vụ thì mô tả là tên dịch vụ', () => {
  it('chữ ghi tay lúc nhận được thay hẳn bằng dịch vụ đã xác nhận', () => {
    expect(
      moTaTheoDong('1 túi đồ mẫu', BANG, [
        { dichVu: quanAoThuong, kg: 4, tien: 56000 },
        { dichVu: giay, soLuong: 1, tien: 60000 },
      ]),
    ).toBe(`${quanAoThuong.ten}; ${giay.ten} × 1`)
  })

  it('nhập lô hoàn thành phiếu cũ chưa có tiền: mô tả đổi theo dịch vụ đã duyệt', async () => {
    const h = lap()
    const cu = await h.phieu.nhanDo({ tenKhach: 'Mẫu An', ngayNhan: '2026-10-25', moTa: '1 túi đồ mẫu' })
    const b = bang({ ma: 'a', ngayNhan: '2026-10-25', tien: 60000, ngayTra: '2026-11-02', tienMat: true })
    const khoa = (await h.nhapLo.xemTruoc(b)).phieu[0]!.khoa
    const dong = [{ dichVu: giay, soLuong: 1, tien: 60000 }]
    await h.nhapLo.ghi(
      b,
      { ghep: { [khoa]: { phieuId: cu.id } }, dichVu: { [khoa]: { chiTiet: { dong }, moTa: `${giay.ten} × 1` } } },
      { duyet: true },
    )
    expect((await h.phieu.lay(cu.id))!).toMatchObject({ nhan: 'Đã trả', moTa: `${giay.ten} × 1` })
  })

  it('không phân dịch vụ thì phiếu cũ giữ nguyên chữ', async () => {
    const h = lap()
    const cu = await h.phieu.nhanDo({ tenKhach: 'Mẫu An', ngayNhan: '2026-10-25', moTa: '1 túi đồ mẫu' })
    const b = bang({ ma: 'a', ngayNhan: '2026-10-25', tien: 60000 })
    const khoa = (await h.nhapLo.xemTruoc(b)).phieu[0]!.khoa
    await h.nhapLo.ghi(
      b,
      { ghep: { [khoa]: { phieuId: cu.id } }, dichVu: { [khoa]: { moTa: 'chữ trong sổ' } } },
      { duyet: true },
    )
    expect((await h.phieu.lay(cu.id))!).toMatchObject({ nhan: 'Chờ trả khách', moTa: '1 túi đồ mẫu' })
  })
})

describe('nhập từ sổ: chưa có tiền thì ghi đúng chữ sổ cho tới lúc chốt', () => {
  it('thẻ chưa có tiền không đòi chọn dịch vụ và lưu nguyên chữ sổ; chốt xong mới đổi', async () => {
    const h = lap()
    const b = bang({ ma: 'a', ngayNhan: '2026-11-20', moTa: 'giay mau' })
    const p = (await h.nhapLo.xemTruoc(b)).phieu[0]!
    const kiem = kiemTraThe(p, dichVuMacDinh(p, BANG))
    expect(kiem).toEqual({ loi: [], duyet: {} })
    await h.nhapLo.ghi(b, { dichVu: { [p.khoa]: kiem.duyet! } }, { duyet: true })
    const luu = (await h.phieu.danhSach())[0]!
    expect(luu).toMatchObject({ nhan: 'Chưa tính tiền', moTa: 'giay mau' })
    expect(luu.ghiChu).toBeUndefined()

    const dong = [{ dichVu: giay, soLuong: 1, tien: 60000 }]
    const sau = await h.phieu.chotTien(luu.id, 60000, { dong }, moTaTheoDong(luu.moTa, BANG, dong))
    expect(sau.moTa).toBe(`${giay.ten} × 1`)
    // Chụp lại đúng dòng đó vẫn nhận ra là đã nhập.
    expect((await h.nhapLo.xemTruoc(b)).phieu[0]!.loai).toBe('da-nhap')
  })

  it('thẻ đã có tiền vẫn phải chọn dịch vụ trên thẻ', async () => {
    const h = lap()
    const b = bang({ ma: 'a', ngayNhan: '2026-11-20', moTa: 'chu la khong khop', tien: 60000 })
    const p = (await h.nhapLo.xemTruoc(b)).phieu[0]!
    expect(kiemTraThe(p, dichVuMacDinh(p, BANG)).loi.length).toBeGreaterThan(0)
  })
})
