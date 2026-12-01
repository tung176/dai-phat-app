import { khoangCuaThang, tongHopThu, type Khoang, type TongHopThu } from './bao-cao.ts'
import type { NgayIso, Phieu } from './types.ts'

/** Quá số ngày này không có phiếu mới thì tính là khách rời đi. */
export const SO_NGAY_ROI_DI = 90

export interface ChuaThu {
  /** Phiếu đã có số tiền mà khách chưa trả. */
  soPhieu: number
  tongTien: number
  /** Phiếu chưa có số tiền: chỉ đếm, không ước lượng. */
  chuaTinhTien: number
}

/** Phiếu chưa trả không có ngày trả nên lọc theo ngày nhận. */
export function chuaThuTheoKy(phieus: Phieu[], khoang: Khoang): ChuaThu {
  const kq: ChuaThu = { soPhieu: 0, tongTien: 0, chuaTinhTien: 0 }
  for (const p of phieus) {
    if (p.daXoa || (p.nhan !== 'Chưa tính tiền' && p.nhan !== 'Chờ trả khách')) continue
    if (p.ngayNhan < khoang.tuNgay || p.ngayNhan > khoang.denNgay) continue
    if (p.tongTien === undefined) kq.chuaTinhTien += 1
    else {
      kq.soPhieu += 1
      kq.tongTien += p.tongTien
    }
  }
  return kq
}

export const khoangCuaNam = (nam: number): Khoang => ({ tuNgay: `${nam}-01-01`, denNgay: `${nam}-12-31` })

const muoiHaiThang = (nam: number) =>
  Array.from({ length: 12 }, (_, i) => `${nam}-${String(i + 1).padStart(2, '0')}`)

export function thuTungThang(phieus: Phieu[], nam: number): Array<TongHopThu & { thang: string }> {
  return muoiHaiThang(nam).map((thang) => ({ thang, ...tongHopThu(phieus, khoangCuaThang(thang)) }))
}

export function cacNamBaoCao(phieus: Phieu[], homNay: NgayIso): number[] {
  const nam = new Set([Number(homNay.slice(0, 4))])
  for (const p of phieus) {
    if (p.daXoa) continue
    for (const ngay of [p.ngayNhan, p.ngayTra]) if (ngay) nam.add(Number(ngay.slice(0, 4)))
  }
  return [...nam].sort((a, b) => a - b)
}

export interface KhachThang {
  thang: string
  /** Tháng sau tháng hiện tại: chưa có gì để tính. */
  chuaToi: boolean
  /** Khách có phiếu lần đầu trong tháng. */
  moi: number
  /** Khách có phiếu trong tháng và đã từng có phiếu ở tháng trước đó. */
  quayLai: number
  /** Khách vừa hết 90 ngày không có phiếu mới, tính vào tháng chứa ngày thứ 90. */
  roiDi: number
  /** Số khách của tháng liền trước. */
  thangTruoc: number
  /** Trong số khách tháng liền trước, bao nhiêu người có phiếu ở tháng này. */
  giuLai: number
}

function congNgay(ngay: NgayIso, so: number): NgayIso {
  const d = new Date(`${ngay}T00:00:00Z`)
  d.setUTCDate(d.getUTCDate() + so)
  return d.toISOString().slice(0, 10)
}

function thangLienTruoc(thang: string): string {
  const nam = Number(thang.slice(0, 4))
  const th = Number(thang.slice(5, 7))
  return th === 1 ? `${nam - 1}-12` : `${nam}-${String(th - 1).padStart(2, '0')}`
}

/** Lượt đến là ngày nhận; phiếu nhập lịch sử thiếu ngày nhận thì lấy ngày trả. */
export function khachTheoThang(phieus: Phieu[], nam: number, homNay: NgayIso): KhachThang[] {
  const luot = new Map<string, Set<NgayIso>>()
  for (const p of phieus) {
    if (p.daXoa || p.trangThai === 'da-huy') continue
    const ngay = p.ngayNhan || p.ngayTra
    if (!ngay || ngay > homNay) continue
    const cua = luot.get(p.khachId) ?? new Set<NgayIso>()
    cua.add(ngay)
    luot.set(p.khachId, cua)
  }

  const khachCuaThang = new Map<string, Set<string>>()
  const thangDau = new Map<string, string>()
  const roi = new Map<string, number>()
  for (const [khach, cua] of luot) {
    const ngays = [...cua].sort()
    thangDau.set(khach, ngays[0]!.slice(0, 7))
    ngays.forEach((ngay, i) => {
      const thang = ngay.slice(0, 7)
      const nhom = khachCuaThang.get(thang) ?? new Set<string>()
      nhom.add(khach)
      khachCuaThang.set(thang, nhom)
      const han = congNgay(ngay, SO_NGAY_ROI_DI)
      const sau = ngays[i + 1]
      if (han < homNay && (sau === undefined || sau > han)) roi.set(han.slice(0, 7), (roi.get(han.slice(0, 7)) ?? 0) + 1)
    })
  }

  return muoiHaiThang(nam).map((thang) => {
    const nay = [...(khachCuaThang.get(thang) ?? [])]
    const truoc = [...(khachCuaThang.get(thangLienTruoc(thang)) ?? [])]
    const moi = nay.filter((k) => thangDau.get(k) === thang).length
    const chuaToi = thang > homNay.slice(0, 7)
    return {
      thang,
      chuaToi,
      moi,
      quayLai: nay.length - moi,
      roiDi: roi.get(thang) ?? 0,
      thangTruoc: chuaToi ? 0 : truoc.length,
      giuLai: truoc.filter((k) => khachCuaThang.get(thang)?.has(k)).length,
    }
  })
}
