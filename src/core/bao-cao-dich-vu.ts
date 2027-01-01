import { baoCaoKy, khoangCuaThang, type Khoang } from './bao-cao.ts'
import { tinhChiTiet, tronMotSoLe, type DongDaTinh } from './tinh-tien.ts'
import type { NgayIso, Phieu } from './types.ts'

/** Số dịch vụ được xếp hạng; phần còn lại gộp thành "Khác". */
export const SO_TOP = 5

export interface DichVuKy {
  ma: string
  ten: string
  kieu: 'kg' | 'so-luong'
  soPhieu: number
  doanhThu: number
  /** Số kg (dịch vụ theo cân) hoặc số cái (theo số lượng) cộng từ các dòng có ghi. */
  soLuong: number
  /** Số dòng tính theo cân mà chỉ có tiền: có trong doanh thu, không có trong số kg. */
  thieuSoLuong: number
}

export interface ThongKeDichVu {
  /** Xếp theo doanh thu, nhiều trước. */
  dichVu: DichVuKy[]
  /** Phiếu đã trả trong kỳ mà không có dòng dịch vụ. */
  chuaPhan: { soPhieu: number; tongTien: number }
}

function cacDong(p: Phieu): DongDaTinh[] {
  if (!p.chiTietTien || p.chiTietTien.dong.length === 0) return []
  try {
    return tinhChiTiet(p.chiTietTien).dong
  } catch {
    return []
  }
}

/** Cùng cách chọn phiếu với `baoCaoKy`: đã trả, chưa xóa, theo ngày trả. Không tự ước số kg từ tiền. */
export function thongKeDichVu(phieus: Phieu[], khoang: Khoang): ThongKeDichVu {
  const theo = new Map<string, DichVuKy>()
  for (const p of phieus) {
    if (p.daXoa || p.nhan !== 'Đã trả' || p.tongTien === undefined) continue
    if (p.ngayTra === undefined || p.ngayTra < khoang.tuNgay || p.ngayTra > khoang.denNgay) continue
    const daDem = new Set<string>()
    for (const d of cacDong(p)) {
      const { ma, ten, kieu } = d.dichVu
      const r = theo.get(ma) ?? { ma, ten, kieu, soPhieu: 0, doanhThu: 0, soLuong: 0, thieuSoLuong: 0 }
      r.doanhThu += d.tien
      if (!daDem.has(ma)) r.soPhieu += 1
      daDem.add(ma)
      const so = kieu === 'kg' ? (d.nguonKg === 'ghi-that' ? d.kg : undefined) : d.soLuong
      if (so === undefined) r.thieuSoLuong += 1
      else r.soLuong = tronMotSoLe(r.soLuong + so)
      theo.set(ma, r)
    }
  }
  return {
    dichVu: [...theo.values()].sort((a, b) => b.doanhThu - a.doanhThu || a.ten.localeCompare(b.ten)),
    chuaPhan: baoCaoKy(phieus, khoang).phieuChiCoTongTien,
  }
}

export interface ThangDichVu {
  /** Tháng chưa tới: không có số liệu. */
  chuaToi: boolean
  /** Doanh thu theo thứ tự top của năm, phần tử cuối là "Khác". */
  doanhThu: number[]
  /** Số kg hoặc số cái theo thứ tự top của năm. */
  soLuong: number[]
}

export interface DichVuNam {
  /** Top cả năm: giữ nguyên thứ tự và màu ở mọi tháng. */
  top: DichVuKy[]
  thang: ThangDichVu[]
}

export function dichVuTheoNam(phieus: Phieu[], nam: number, homNay: NgayIso): DichVuNam {
  const top = thongKeDichVu(phieus, { tuNgay: `${nam}-01-01`, denNgay: `${nam}-12-31` }).dichVu.slice(0, SO_TOP)
  const thang = Array.from({ length: 12 }, (_, i) => {
    const ma = `${nam}-${String(i + 1).padStart(2, '0')}`
    const ds = thongKeDichVu(phieus, khoangCuaThang(ma)).dichVu
    const cua = top.map((t) => ds.find((d) => d.ma === t.ma))
    const khac = ds.filter((d) => !top.some((t) => t.ma === d.ma)).reduce((s, d) => s + d.doanhThu, 0)
    return {
      chuaToi: ma > homNay.slice(0, 7),
      doanhThu: [...cua.map((d) => d?.doanhThu ?? 0), khac],
      soLuong: cua.map((d) => d?.soLuong ?? 0),
    }
  })
  return { top, thang }
}
