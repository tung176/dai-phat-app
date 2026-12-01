/**
 * Nhận đồ chỉ chọn dịch vụ trong Bảng giá; làm xong mới xác nhận kg hoặc số lượng và thành tiền.
 * Không thêm cột trong Sheet: mô tả phiếu là tên dịch vụ ghép lại ("Giày × 2; Chăn ga"), đọc ngược theo tên.
 */
import type { DichVu } from './bang-gia.ts'
import { khongHopLe, laSoLuong, tinhTienTuKg, tronMotSoLe, type DongDichVu } from './tinh-tien.ts'

export interface DichVuNhan {
  dichVu: DichVu
  /** Số chiếc, chỉ ghi khi đã biết lúc nhận đồ. */
  soLuong?: number
}

const NOI = '; '
const DUOI_SO_LUONG = / × (\d+(?:[.,]\d)?)$/

const laSoNguyenDuong = (n: number | undefined): n is number => n !== undefined && Number.isInteger(n) && n > 0

export function ghepMoTa(ds: DichVuNhan[]): string {
  if (ds.length === 0) khongHopLe('Cần chọn ít nhất một dịch vụ.')
  return ds
    .map(({ dichVu, soLuong }) => {
      if (soLuong === undefined) return dichVu.ten
      if (!laSoLuong(soLuong)) khongHopLe(`${dichVu.ten}: số lượng phải lớn hơn 0, tối đa 1 chữ số lẻ.`)
      return `${dichVu.ten} × ${String(tronMotSoLe(soLuong)).replace('.', ',')}`
    })
    .join(NOI)
}

export interface MoTaDaTach {
  dong: DichVuNhan[]
  /** Phần không khớp tên dịch vụ nào: mô tả gõ tay của phiếu cũ, hoặc dịch vụ đã đổi tên. */
  khongKhop: string[]
}

export function tachMoTa(moTa: string, bangGia: DichVu[]): MoTaDaTach {
  const ra: MoTaDaTach = { dong: [], khongKhop: [] }
  for (const phan of moTa.split(NOI).map((s) => s.trim())) {
    if (phan === '') continue
    // Thử nguyên văn trước, phòng khi chính tên dịch vụ kết thúc bằng "× số".
    let dichVu = bangGia.find((d) => d.ten === phan)
    let soLuong: number | undefined
    if (!dichVu) {
      const m = DUOI_SO_LUONG.exec(phan)
      if (m) {
        dichVu = bangGia.find((d) => d.ten === phan.slice(0, m.index))
        soLuong = Number(m[1]!.replace(',', '.'))
      }
    }
    if (dichVu) ra.dong.push({ dichVu, ...(laSoLuong(soLuong) ? { soLuong } : {}) })
    else ra.khongKhop.push(phan)
  }
  return ra
}

/** Mô tả do app ghép (mọi phần đều khớp bảng giá), không phải chữ gõ tay. */
export function laMoTaTuBangGia(moTa: string, bangGia: DichVu[]): boolean {
  const t = tachMoTa(moTa, bangGia)
  return t.dong.length > 0 && t.khongKhop.length === 0
}

/** Mô tả mới theo các dòng đã xác nhận; dịch vụ tính theo kg giữ số chiếc đã ghi lúc nhận. */
export function moTaTheoDong(moTaCu: string, bangGia: DichVu[], dong: DongDichVu[]): string {
  const daNhan = tachMoTa(moTaCu, bangGia).dong
  const gop = new Map<string, DichVuNhan>()
  for (const d of dong) {
    const cu = gop.get(d.dichVu.ten)
    if (d.dichVu.kieu === 'so-luong') {
      gop.set(d.dichVu.ten, { dichVu: d.dichVu, soLuong: tronMotSoLe((cu?.soLuong ?? 0) + (d.soLuong ?? 0)) })
    } else if (!cu) {
      const soLuong = daNhan.find((x) => x.dichVu.ten === d.dichVu.ten)?.soLuong
      gop.set(d.dichVu.ten, { dichVu: d.dichVu, ...(soLuong ? { soLuong } : {}) })
    }
  }
  return ghepMoTa([...gop.values()])
}

/** Tiền gợi ý theo bảng giá khi biết kg (có tính mức tối thiểu). */
export function goiYTienTuKg(dichVu: DichVu, kg: number): number | undefined {
  return Number.isFinite(kg) && kg > 0 ? tinhTienTuKg(dichVu, kg).tien : undefined
}

/** Kg gợi ý khi biết tiền, làm tròn 0,1. Dưới 0,1kg thì không gợi ý. */
export function goiYKgTuTien(dichVu: DichVu, tien: number): number | undefined {
  if (!laSoNguyenDuong(tien) || dichVu.donGia <= 0) return undefined
  const kg = Math.round((tien / dichVu.donGia) * 10) / 10
  return kg > 0 ? kg : undefined
}

/** Số lượng gợi ý khi biết tiền, làm tròn một chữ số lẻ. Dưới 0,1 thì không gợi ý. */
export function goiYLuongTuTien(dichVu: DichVu, tien: number): number | undefined {
  if (!laSoNguyenDuong(tien) || dichVu.donGia <= 0) return undefined
  const sl = tronMotSoLe(tien / dichVu.donGia)
  return sl > 0 ? sl : undefined
}

export interface DongXacNhan {
  dichVu: DichVu
  kg?: number
  soLuong?: number
  tien?: number
}

/** Quy tắc chặn khi xác nhận: dịch vụ tính kg cần cả kg và thành tiền; theo chiếc cần số lượng và thành tiền. */
export function lapDongXacNhan(ds: DongXacNhan[]): DongDichVu[] {
  if (ds.length === 0) khongHopLe('Cần chọn ít nhất một dịch vụ.')
  return ds.map(({ dichVu, kg, soLuong, tien }) => {
    if (dichVu.kieu === 'kg') {
      if (kg === undefined || !Number.isFinite(kg) || kg <= 0) khongHopLe(`${dichVu.ten}: chưa có số kg.`)
    } else if (!laSoLuong(soLuong)) {
      khongHopLe(`${dichVu.ten}: chưa có số lượng.`)
    }
    if (!laSoNguyenDuong(tien)) khongHopLe(`${dichVu.ten}: chưa có thành tiền.`)
    return dichVu.kieu === 'kg' ? { dichVu, kg, tien } : { dichVu, soLuong, tien }
  })
}
