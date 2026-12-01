/** Trạng thái các ô nhập dịch vụ và tiền, dùng chung cho nhận đồ, chốt tiền và sửa phiếu. */
import type { DichVu } from '../core/bang-gia.ts'
import {
  goiYKgTuTien,
  goiYLuongTuTien,
  goiYTienTuKg,
  lapDongXacNhan,
  tachMoTa,
  type DichVuNhan,
} from '../core/dong-nhan-do.ts'
import { laSoLuong, tinhChiTiet, type ChiTietTien, type GiamGia } from '../core/tinh-tien.ts'
import { LoiNghiepVu, type Phieu } from '../core/types.ts'

export interface DongNhan {
  dichVu: DichVu
  soLuong: string
}

export interface DongTien {
  khoa: number
  dichVu: DichVu
  kg: string
  soLuong: string
  tien: string
  /** Ô do app gợi ý thì được gợi ý lại; ô người dùng đã gõ thì giữ nguyên. */
  kgTuDien: boolean
  luongTuDien: boolean
  tienTuDien: boolean
}

export interface FormTien {
  dong: DongTien[]
  phuThu: Array<{ soTien: string; ghiChu: string }>
  loaiGiam: '' | 'tien' | 'phan-tram'
  giaTriGiam: string
  lyDoGiam: string
}

/** Số tiền hoặc số lượng: dấu chấm ngăn hàng nghìn. Trống thì undefined. */
export function docSo(chuoi: string): number | undefined {
  const s = chuoi.trim().replace(/\s/g, '')
  return s === '' ? undefined : Number(s.replace(/\./g, ''))
}

/** Số kg và số lượng: dấu phẩy hoặc chấm là thập phân. */
export function docKg(chuoi: string): number | undefined {
  const s = chuoi.trim().replace(/\s/g, '')
  return s === '' ? undefined : Number(s.replace(',', '.'))
}

const hienSo = (n: number | undefined): string => (n === undefined ? '' : String(n).replace('.', ','))

let demKhoa = 0

export function dongMoi(dichVu: DichVu, soLuong?: number): DongTien {
  const d: DongTien = {
    khoa: ++demKhoa,
    dichVu,
    kg: '',
    soLuong: '',
    tien: '',
    kgTuDien: true,
    luongTuDien: true,
    tienTuDien: true,
  }
  return soLuong !== undefined && dichVu.kieu === 'so-luong' ? doiDong(d, 'soLuong', hienSo(soLuong)) : d
}

/** Đổi một ô và gợi ý ô còn lại theo bảng giá. */
export function doiDong(d: DongTien, o: 'kg' | 'soLuong' | 'tien', giaTri: string): DongTien {
  if (o === 'tien') {
    const moi = { ...d, tien: giaTri, tienTuDien: giaTri.trim() === '' }
    if (d.dichVu.kieu === 'so-luong') {
      if (!d.luongTuDien) return moi
      return { ...moi, soLuong: hienSo(goiYLuongTuTien(d.dichVu, docSo(giaTri) ?? Number.NaN)) }
    }
    if (!d.kgTuDien) return moi
    return { ...moi, kg: hienSo(goiYKgTuTien(d.dichVu, docSo(giaTri) ?? Number.NaN)) }
  }
  if (o === 'kg') {
    const moi = { ...d, kg: giaTri, kgTuDien: giaTri.trim() === '' }
    if (!d.tienTuDien) return moi
    return { ...moi, tien: hienSo(goiYTienTuKg(d.dichVu, docKg(giaTri) ?? Number.NaN)) }
  }
  const moi = { ...d, soLuong: giaTri, luongTuDien: giaTri.trim() === '' }
  if (!d.tienTuDien) return moi
  const sl = docKg(giaTri)
  return { ...moi, tien: laSoLuong(sl) ? String(Math.round(sl * d.dichVu.donGia)) : '' }
}

export function dongNhanTuMoTa(moTa: string, bangGia: DichVu[]): DongNhan[] {
  return tachMoTa(moTa, bangGia).dong.map((d) => ({
    dichVu: d.dichVu,
    soLuong: hienSo(d.soLuong),
  }))
}

export function sangDichVuNhan(ds: DongNhan[]): DichVuNhan[] {
  return ds.map((d) => {
    const sl = docSo(d.soLuong)
    return { dichVu: d.dichVu, ...(sl !== undefined ? { soLuong: sl } : {}) }
  })
}

/** Điền sẵn từ dòng đã lưu; chưa có thì từ dịch vụ đã chọn lúc nhận đồ. */
export function formTienTuPhieu(p: Phieu, bangGia: DichVu[]): FormTien {
  const ct = p.chiTietTien
  const dong = ct
    ? ct.dong.map((d): DongTien => {
        const tien =
          d.tien ??
          (d.soLuong !== undefined
            ? Math.round(d.soLuong * d.dichVu.donGia)
            : goiYTienTuKg(d.dichVu, d.kg ?? Number.NaN))
        const kg = d.kg ?? (d.dichVu.kieu === 'kg' ? goiYKgTuTien(d.dichVu, tien ?? Number.NaN) : undefined)
        return {
          khoa: ++demKhoa,
          dichVu: d.dichVu,
          kg: hienSo(kg),
          soLuong: hienSo(d.soLuong),
          tien: hienSo(tien),
          kgTuDien: false,
          luongTuDien: false,
          tienTuDien: false,
        }
      })
    : tachMoTa(p.moTa, bangGia).dong.map((d) => dongMoi(d.dichVu, d.soLuong))
  const g = ct?.giamGia
  return {
    dong,
    phuThu: (ct?.phuThu ?? []).map((x) => ({ soTien: String(x.soTien), ghiChu: x.ghiChu })),
    loaiGiam: g?.loai ?? '',
    giaTriGiam: g ? hienSo(g.loai === 'tien' ? g.soTien : g.phanTram) : '',
    lyDoGiam: g?.lyDo ?? '',
  }
}

export type KetQuaFormTien =
  | { chiTiet: ChiTietTien; tong: number; canhBao: string[]; loi?: undefined }
  | { loi: string; chiTiet?: undefined }

export function tinhFormTien(f: FormTien): KetQuaFormTien {
  try {
    const dong = lapDongXacNhan(
      f.dong.map((d) => ({
        dichVu: d.dichVu,
        kg: docKg(d.kg),
        soLuong: docKg(d.soLuong),
        tien: docSo(d.tien),
      })),
    )
    const lyDo = f.lyDoGiam.trim() || undefined
    let giamGia: GiamGia | undefined
    if (f.loaiGiam === 'tien') {
      giamGia = { loai: 'tien', soTien: docSo(f.giaTriGiam) ?? Number.NaN, ...(lyDo ? { lyDo } : {}) }
    } else if (f.loaiGiam === 'phan-tram') {
      giamGia = { loai: 'phan-tram', phanTram: docKg(f.giaTriGiam) ?? Number.NaN, ...(lyDo ? { lyDo } : {}) }
    }
    const chiTiet: ChiTietTien = {
      dong,
      phuThu: f.phuThu.map((p) => ({ soTien: docSo(p.soTien) ?? Number.NaN, ghiChu: p.ghiChu.trim() })),
      ...(giamGia ? { giamGia } : {}),
    }
    const kq = tinhChiTiet(chiTiet)
    return { chiTiet: { ...chiTiet, tongTienSo: kq.tongChot }, tong: kq.tongChot, canhBao: kq.canhBao }
  } catch (e) {
    return { loi: e instanceof LoiNghiepVu ? e.message : 'Dữ liệu chưa hợp lệ.' }
  }
}
