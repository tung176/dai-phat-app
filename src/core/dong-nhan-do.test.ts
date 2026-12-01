import { describe, expect, it } from 'vitest'
import { bangGiaGia } from './bang-gia-gia.ts'
import {
  ghepMoTa,
  goiYKgTuTien,
  goiYTienTuKg,
  laMoTaTuBangGia,
  lapDongXacNhan,
  moTaTheoDong,
  tachMoTa,
} from './dong-nhan-do.ts'
import { taoKhoPhieuTrongBoNho } from './kho-trong-bo-nho.ts'
import { taoDichVuKhach } from './khach-service.ts'
import { taoKhoKhachTrongBoNho } from './kho-khach.ts'
import { taoKhoCaiDatTrongBoNho, taoKhoNhatKyTrongBoNho } from './nhat-ky-phieu.ts'
import { taoDichVuPhieu } from './phieu-service.ts'
import { taoDichVuSuaSai } from './sua-sai-service.ts'

const { quanAoThuong, chanGa, giay } = bangGiaGia
const BANG = [quanAoThuong, chanGa, giay]
const loiDuLieu = expect.objectContaining({ ma: 'DU_LIEU_KHONG_HOP_LE' })

describe('mô tả ghép từ bảng giá', () => {
  it('ghép tên và số chiếc, đọc ngược lại đúng', () => {
    const m = ghepMoTa([{ dichVu: giay, soLuong: 2 }, { dichVu: chanGa }])
    expect(m).toBe(`${giay.ten} × 2; ${chanGa.ten}`)
    expect(tachMoTa(m, BANG)).toEqual({ dong: [{ dichVu: giay, soLuong: 2 }, { dichVu: chanGa }], khongKhop: [] })
    expect(laMoTaTuBangGia(m, BANG)).toBe(true)
  })

  it('mô tả gõ tay của phiếu cũ không khớp', () => {
    expect(tachMoTa('1 túi quần áo, tẩy 80', BANG)).toEqual({ dong: [], khongKhop: ['1 túi quần áo, tẩy 80'] })
    expect(laMoTaTuBangGia('1 áo', BANG)).toBe(false)
  })

  it('không chọn dịch vụ hoặc số chiếc sai thì từ chối', () => {
    expect(() => ghepMoTa([])).toThrowError(loiDuLieu)
    expect(() => ghepMoTa([{ dichVu: giay, soLuong: 1.25 }])).toThrowError(loiDuLieu)
  })

  it('ghép lại theo dòng đã xác nhận: cộng số chiếc, dịch vụ kg giữ số chiếc lúc nhận', () => {
    const cu = ghepMoTa([{ dichVu: chanGa, soLuong: 2 }])
    const m = moTaTheoDong(cu, BANG, [
      { dichVu: chanGa, kg: 4, tien: 100000 },
      { dichVu: giay, soLuong: 1, tien: 60000 },
      { dichVu: giay, soLuong: 2, tien: 120000 },
    ])
    expect(m).toBe(`${chanGa.ten} × 2; ${giay.ten} × 3`)
  })
})

describe('gợi ý kg và tiền', () => {
  it('kg ra tiền có mức tối thiểu; tiền ra kg làm tròn 0,1', () => {
    expect(goiYTienTuKg(quanAoThuong, 1.2)).toBe(28000)
    expect(goiYKgTuTien(quanAoThuong, 100000)).toBe(7.1)
  })

  it('số chưa hợp lệ thì không gợi ý', () => {
    expect(goiYTienTuKg(quanAoThuong, Number.NaN)).toBeUndefined()
    expect(goiYKgTuTien(quanAoThuong, 100)).toBeUndefined()
  })
})

describe('chặn xác nhận thiếu', () => {
  it.each([
    ['không có dòng', []],
    ['dịch vụ kg thiếu kg', [{ dichVu: quanAoThuong, tien: 28000 }]],
    ['dịch vụ kg thiếu tiền', [{ dichVu: quanAoThuong, kg: 2 }]],
    ['theo chiếc thiếu số lượng', [{ dichVu: giay, tien: 60000 }]],
    ['theo chiếc thiếu tiền', [{ dichVu: giay, soLuong: 1 }]],
    ['một dòng đủ, một dòng thiếu', [{ dichVu: giay, soLuong: 1, tien: 60000 }, { dichVu: chanGa, kg: 2 }]],
  ])('từ chối khi %s', (_ten, ds) => {
    expect(() => lapDongXacNhan(ds)).toThrowError(loiDuLieu)
  })

  it('đủ số thì trả đúng dòng', () => {
    expect(lapDongXacNhan([{ dichVu: quanAoThuong, kg: 5, soLuong: 9, tien: 70000 }])).toEqual([
      { dichVu: quanAoThuong, kg: 5, tien: 70000 },
    ])
  })
})

describe('từ nhận đồ đến sửa phiếu', () => {
  function he() {
    const kho = taoKhoPhieuTrongBoNho()
    const khach = taoDichVuKhach({ khoKhach: taoKhoKhachTrongBoNho(), khoPhieu: kho })
    const phieu = taoDichVuPhieu({ kho, khach })
    const suaSai = taoDichVuSuaSai({
      kho,
      phieu,
      khach,
      khoNhatKy: taoKhoNhatKyTrongBoNho(),
      khoCaiDat: taoKhoCaiDatTrongBoNho(),
    })
    return { phieu, suaSai }
  }
  const nhan = { tenKhach: 'Khách Thử', ngayNhan: '2026-11-10', moTa: ghepMoTa([{ dichVu: chanGa }]) }

  it('nhận đồ chưa có tiền; xác nhận xong chuyển Chờ trả khách và ghi lại mô tả', async () => {
    const h = he()
    const p = await h.phieu.nhanDo(nhan)
    expect(p.nhan).toBe('Chưa tính tiền')
    const dong = lapDongXacNhan([
      { dichVu: chanGa, kg: 3, tien: 75000 },
      { dichVu: giay, soLuong: 1, tien: 60000 },
    ])
    const sau = await h.phieu.chotTien(p.id, 135000, { dong }, moTaTheoDong(p.moTa, BANG, dong))
    expect(sau).toMatchObject({ nhan: 'Chờ trả khách', tongTien: 135000, moTa: `${chanGa.ten}; ${giay.ten} × 1` })
  })

  it('sửa dòng dịch vụ của phiếu đã trả: tổng tính lại, giữ dòng, có nhật ký', async () => {
    const h = he()
    const p = await h.phieu.nhanDo(nhan)
    await h.phieu.chotTien(p.id, 75000, { dong: [{ dichVu: chanGa, kg: 3, tien: 75000 }] })
    await h.phieu.traKhach(p.id, { ngayTra: '2026-11-12', phuongThuc: 'tien-mat' })
    const sau = await h.suaSai.sua(
      p.id,
      { chiTietTien: { dong: [{ dichVu: giay, soLuong: 2, tien: 110000 }], tongTienSo: 75000 } },
      'nhập nhầm dịch vụ',
    )
    expect(sau).toMatchObject({ nhan: 'Đã trả', tongTien: 110000 })
    expect(sau.chiTietTien?.dong).toHaveLength(1)
    const nk = await h.suaSai.nhatKyCuaPhieu(p.id)
    expect(nk[0]?.thayDoi.map((d) => d.truong)).toEqual(['tongTien', 'chiTietTien'])
  })

  it('phiếu chưa tính tiền không nhận tiền qua đường sửa', async () => {
    const h = he()
    const p = await h.phieu.nhanDo(nhan)
    await expect(
      h.suaSai.sua(p.id, { chiTietTien: { dong: [{ dichVu: giay, soLuong: 1 }] } }, 'x'),
    ).rejects.toMatchObject({ ma: 'SAI_TRANG_THAI' })
  })

  it('phiếu thay thế nhận dòng dịch vụ mới', async () => {
    const h = he()
    const p = await h.phieu.nhanDo(nhan)
    await h.phieu.chotTien(p.id, 75000)
    const { moi } = await h.suaSai.thayThe(p.id, { chiTietTien: { dong: [{ dichVu: giay, soLuong: 1 }] } }, 'sai')
    expect(moi).toMatchObject({ tongTien: 60000, nhan: 'Chờ trả khách' })
  })
})
