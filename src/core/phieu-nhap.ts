/**
 * Phiếu nháp từ sổ: ghép chữ trong sổ với dịch vụ trong Bảng giá.
 * Chỉ chọn sẵn khi chắc; còn lại gợi ý hoặc để trống cho người duyệt chọn. Không tự chia tiền cho nhiều món.
 */
import type { DichVu } from './bang-gia.ts'
import { chuanHoaTen } from './khach.ts'
import { laSoLuong, tinhChiTiet, type ChiTietTien, type DongDichVu } from './tinh-tien.ts'

export interface DongGhep {
  /** Đoạn chữ trong sổ sinh ra dòng này. */
  chu: string
  dichVu?: DichVu
  goiY: DichVu[]
  soLuong?: number
  kg?: number
  tien?: number
}

/** Tách món theo dấu phẩy, chấm phẩy, dấu cộng; giữ nguyên số thập phân như "3,5kg". */
export function tachMon(moTa: string): string[] {
  return moTa
    .split(/\s*(?:;|\+|,(?!\d))\s*/)
    .map((s) => s.trim())
    .filter((s) => s !== '')
}

interface Mon {
  chu: string
  /** Chữ thường, còn dấu: để phân biệt "áo da" với "áo dạ". */
  coDau: string
  khongDau: string
  soLuong?: number
  kg?: number
  /** Số tiền ghi sau chữ "tẩy", đã đổi ra đồng. */
  tienTay?: number
}

function docMon(chu: string): Mon {
  const coDau = chu.normalize('NFC').toLowerCase()
  const khongDau = chuanHoaTen(chu)
  const tay = /^tẩy\s*(\d+)\s*(k|\.000|000)?$/.exec(coDau)
  const kg = /(\d+(?:[.,]\d+)?)\s*kg/.exec(coDau)
  const dem = /^(\d+)\s+(?!kg)/.exec(coDau)
  return {
    chu,
    coDau,
    khongDau,
    ...(dem ? { soLuong: Number(dem[1]) } : {}),
    ...(kg ? { kg: Number(kg[1]!.replace(',', '.')) } : {}),
    ...(tay ? { tienTay: Number(tay[1]) * 1000 } : {}),
  }
}

const coTu = (s: string, tu: string) => new RegExp(`(^|[^\\p{L}])${tu}($|[^\\p{L}])`, 'u').test(s)

/** Bảng ghép đã duyệt. `chacChan` được chọn sẵn; `goiY` chỉ để người duyệt chọn. */
function ghepMon(m: Mon, bangGia: DichVu[], tien: number | undefined): { chacChan?: DichVu; goiY: DichVu[] } {
  const ten = bangGia.map((d) => ({ d, k: chuanHoaTen(d.ten), c: d.ten.normalize('NFC').toLowerCase() }))
  const loc = (f: (x: (typeof ten)[number]) => boolean) => ten.filter(f).map((x) => x.d)
  const mot = (ds: DichVu[]) => ({ ...(ds.length === 1 ? { chacChan: ds[0]! } : {}), goiY: ds })
  const chiGoiY = (ds: DichVu[]) => ({ goiY: ds })
  const du = (d: DichVu | undefined) => d !== undefined && (tien === undefined || !d.toiThieu || tien >= d.toiThieu.tien)
  const theoMucToiThieu = (ds: DichVu[]) => (ds.length === 1 && du(ds[0]) ? mot(ds) : chiGoiY(ds))

  if (coTu(m.coDau, 'topper')) return theoMucToiThieu(loc((x) => x.d.kieu === 'kg' && coTu(x.k, 'topper')))
  if (m.khongDau.includes('quan ao') || /(^| )q ao( |$)/.test(m.khongDau)) {
    const thuong = loc((x) => x.d.kieu === 'kg' && x.k.includes('quan ao thong thuong'))
    const donNho = loc((x) => x.d.kieu === 'so-luong' && x.k.includes('don hang') && x.k.includes('2kg'))
    if (donNho.length === 1 && tien === donNho[0]!.donGia) return { chacChan: donNho[0]!, goiY: [...donNho, ...thuong] }
    const r = theoMucToiThieu(thuong)
    return { ...r, goiY: [...r.goiY, ...donNho] }
  }
  if (coTu(m.coDau, 'giày') || coTu(m.coDau, 'giầy')) return chiGoiY(loc((x) => coTu(x.k, 'giay')))
  if (coTu(m.coDau, 'vét') || coTu(m.coDau, 'vest')) return chiGoiY(loc((x) => coTu(x.k, 'vest') && !x.k.startsWith('la hoi')))
  if (m.coDau.includes('áo dài')) return chiGoiY(loc((x) => x.c.includes('áo dài') && !x.c.startsWith('là hơi')))
  if (/áo da($|\s)/u.test(m.coDau)) return chiGoiY(loc((x) => /áo da($|\s)/u.test(x.c)))
  if (m.coDau.includes('áo dạ')) return chiGoiY(loc((x) => x.c.includes('áo khoác')))
  for (const tu of ['mũ', 'balo', 'balô', 'vali', 'gấu']) {
    if (coTu(m.coDau, tu)) return chiGoiY(loc((x) => coTu(x.k, chuanHoaTen(tu))))
  }
  if (['chăn', 'ga', 'màn', 'rèm'].some((t) => coTu(m.coDau, t))) {
    return theoMucToiThieu(loc((x) => x.d.kieu === 'kg' && x.k.startsWith('giat chan')))
  }
  return chiGoiY([])
}

/** Kg suy từ tiền, làm tròn 0,1 để xem; không lưu như số đã cân. */
export function kgSuyRa(dichVu: DichVu, tien: number): number | undefined {
  if (dichVu.kieu !== 'kg' || !(tien > 0) || dichVu.donGia <= 0) return undefined
  return Math.round((tien / dichVu.donGia) * 10) / 10
}

/** Dòng dịch vụ gợi ý cho một phiếu trong sổ. */
export function ghepDichVu(moTa: string, tien: number | undefined, bangGia: DichVu[]): DongGhep[] {
  const mon = tachMon(moTa).map(docMon)
  const dvTay = bangGia.filter((d) => d.kieu === 'so-luong' && chuanHoaTen(d.ten) === 'tay quan ao')
  const tongTay = mon.reduce((s, m) => s + (m.tienTay ?? 0), 0)
  const monChinh = mon.filter((m) => m.tienTay === undefined)
  // Chỉ có đúng một món chính thì phần tiền còn lại chắc chắn là của nó.
  const conLai = tien === undefined ? undefined : tien - tongTay
  const tienMonChinh = monChinh.length === 1 && conLai !== undefined && conLai > 0 ? conLai : undefined

  return mon.map((m): DongGhep => {
    if (m.tienTay !== undefined) {
      const dv = dvTay[0]
      const soLan = dv ? m.tienTay / dv.donGia : Number.NaN
      return {
        chu: m.chu,
        ...(dv ? { dichVu: dv } : {}),
        goiY: dvTay,
        ...(Number.isInteger(soLan) && soLan > 0 ? { soLuong: soLan } : {}),
        tien: m.tienTay,
      }
    }
    const { chacChan, goiY } = ghepMon(m, bangGia, tienMonChinh)
    const laDonNho = chacChan?.kieu === 'so-luong' && chuanHoaTen(chacChan.ten).includes('don hang')
    const soLuong = laDonNho ? 1 : m.soLuong
    return {
      chu: m.chu,
      ...(chacChan ? { dichVu: chacChan } : {}),
      goiY,
      ...(soLuong !== undefined ? { soLuong } : {}),
      ...(m.kg !== undefined ? { kg: m.kg } : {}),
      ...(tienMonChinh !== undefined ? { tien: tienMonChinh } : {}),
    }
  })
}

export type KetQuaDichVu = { loi: string; chiTiet?: undefined } | { loi?: undefined; chiTiet?: ChiTietTien }

const nguyenDuong = (n: number | undefined) => n !== undefined && Number.isInteger(n) && n > 0

/**
 * Quy tắc cho thẻ nháp. Có tiền sổ: mỗi món đủ dịch vụ, thành tiền (món theo chiếc thêm số lượng) và tổng
 * phải bằng tiền sổ. Chưa có tiền: chỉ cần chọn dịch vụ, phiếu chưa tính tiền.
 */
export function kiemTraDichVu(dong: Array<Omit<DongGhep, 'goiY'>>, tienSo: number | undefined): KetQuaDichVu {
  if (dong.length === 0) return { loi: 'Chưa có dịch vụ.' }
  const thieu = dong.find((d) => !d.dichVu)
  if (thieu) return { loi: `Chưa chọn dịch vụ cho "${thieu.chu}".` }
  if (tienSo === undefined) return {}
  const ra: DongDichVu[] = []
  for (const d of dong) {
    const dv = d.dichVu!
    if (!nguyenDuong(d.tien)) return { loi: `${dv.ten}: chưa có thành tiền.` }
    if (dv.kieu === 'so-luong') {
      if (!laSoLuong(d.soLuong)) return { loi: `${dv.ten}: chưa có số lượng.` }
      ra.push({ dichVu: dv, soLuong: d.soLuong, tien: d.tien })
    } else {
      if (d.kg !== undefined && !(d.kg > 0)) return { loi: `${dv.ten}: số kg chưa đúng.` }
      // Không có kg ghi trong sổ thì chỉ lưu tiền, kg được đánh dấu là suy ra.
      ra.push({ dichVu: dv, tien: d.tien, ...(d.kg !== undefined ? { kg: d.kg } : {}) })
    }
  }
  const tong = ra.reduce((s, d) => s + d.tien!, 0)
  if (tong !== tienSo) {
    const lech = tienSo - tong
    return { loi: `Các món cộng lại ${tong.toLocaleString('vi-VN')}đ, ${lech > 0 ? 'còn thiếu' : 'đang dư'} ${Math.abs(lech).toLocaleString('vi-VN')}đ so với sổ.` }
  }
  const chiTiet: ChiTietTien = { dong: ra, phuThu: [], tongTienSo: tienSo }
  tinhChiTiet(chiTiet)
  return { chiTiet }
}
