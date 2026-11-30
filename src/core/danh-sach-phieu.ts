import type { NgayIso, NhanPhieu, Phieu } from './types.ts'

export interface BaDanhSach {
  choTinhTien: Phieu[]
  choTraKhach: Phieu[]
  daTra: Phieu[]
}

/** Chia phiếu thành ba danh sách theo nhãn suy ra. Phiếu có nhãn khác (ví dụ đã hủy sau này) không vào danh sách nào. */
export function baDanhSach(phieus: Phieu[]): BaDanhSach {
  return {
    choTinhTien: phieus.filter((p) => p.nhan === 'Chưa tính tiền'),
    choTraKhach: phieus.filter((p) => p.nhan === 'Chờ trả khách'),
    daTra: phieus.filter((p) => p.nhan === 'Đã trả'),
  }
}

export interface NguongCanhBao {
  /** Quá số ngày này kể từ ngày nhận mà chưa tính tiền thì cảnh báo. */
  chuaTinhTien: number
  /** Quá số ngày này kể từ ngày nhận mà chưa trả khách thì cảnh báo. */
  chuaTraKhach: number
}

export const NGUONG_MAC_DINH: NguongCanhBao = { chuaTinhTien: 7, chuaTraKhach: 14 }

export interface MucDoChuaLay {
  phieu: Phieu
  soNgay: number
  quaNguong: boolean
}

const MOT_NGAY_MS = 24 * 60 * 60 * 1000

/** Số ngày lịch từ ngày nhận đến hôm nay (cả hai dạng "YYYY-MM-DD"). */
export function soNgayTon(ngayNhan: NgayIso, homNay: NgayIso): number {
  const t = (n: NgayIso) => Date.parse(`${n}T00:00:00Z`)
  return Math.round((t(homNay) - t(ngayNhan)) / MOT_NGAY_MS)
}

/**
 * Phiếu còn đồ ở tiệm (chưa tính tiền hoặc chờ trả khách), lâu nhất trước.
 * Cảnh báo khi số ngày vượt hẳn ngưỡng (đúng ngưỡng chưa cảnh báo).
 * `homNay` truyền vào để kết quả ổn định khi kiểm thử.
 */
export function doChuaLay(phieus: Phieu[], homNay: NgayIso, nguong: NguongCanhBao): MucDoChuaLay[] {
  return phieus
    .filter((p) => p.nhan === 'Chưa tính tiền' || p.nhan === 'Chờ trả khách')
    .map((phieu) => {
      const soNgay = soNgayTon(phieu.ngayNhan, homNay)
      const han = phieu.nhan === 'Chưa tính tiền' ? nguong.chuaTinhTien : nguong.chuaTraKhach
      return { phieu, soNgay, quaNguong: soNgay > han }
    })
    .sort((a, b) => b.soNgay - a.soNgay || a.phieu.id.localeCompare(b.phieu.id))
}

export interface DieuKienTim {
  /** Khớp tên khách, vị trí, số điện thoại, mô tả đồ hoặc ghi chú; không phân biệt hoa thường và dấu. */
  tuKhoa?: string
  /** Ngày nhận, gồm cả hai đầu. */
  tuNgay?: NgayIso
  denNgay?: NgayIso
}

function chuanHoa(s: string): string {
  return s
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase()
}

/** Chuỗi tìm kiếm (đã bỏ dấu) tính một lần cho mỗi phiếu, dùng lại ở mọi lần gõ. */
const chuoiTimCuaPhieu = new WeakMap<Phieu, string>()

function chuoiTim(p: Phieu): string {
  let c = chuoiTimCuaPhieu.get(p)
  if (c === undefined) {
    // Ngăn các trường bằng ký tự xuống dòng để chữ gõ không khớp nối qua hai trường.
    c = [p.khach.ten, p.khach.tenHienThi, p.khach.soDienThoai ?? '', p.moTa, p.ghiChu ?? '']
      .map(chuanHoa)
      .join('\n')
    chuoiTimCuaPhieu.set(p, c)
  }
  return c
}

function khopDieuKien(p: Phieu, tu: string, dk: DieuKienTim): boolean {
  if (dk.tuNgay && p.ngayNhan < dk.tuNgay) return false
  if (dk.denNgay && p.ngayNhan > dk.denNgay) return false
  return tu === '' || chuoiTim(p).includes(tu)
}

export function timPhieu(phieus: Phieu[], dk: DieuKienTim): Phieu[] {
  const tu = chuanHoa(dk.tuKhoa?.trim() ?? '')
  return phieus.filter((p) => khopDieuKien(p, tu, dk))
}

/** Nhãn lọc của màn Phiếu. "Còn việc" gộp chưa tính tiền và chờ trả khách (đồ còn ở tiệm). */
export type LocPhieu = NhanPhieu | 'Tất cả' | 'Còn việc'

export const CAC_LOC_PHIEU: readonly LocPhieu[] = [
  'Còn việc',
  'Tất cả',
  'Chưa tính tiền',
  'Chờ trả khách',
  'Đã trả',
  'Đã hủy',
]

/** Số dòng dựng mỗi lần ở màn Phiếu. */
export const SO_DONG_MOI_TRANG = 50

export type CotSap = 'ngayNhan' | 'ngayTra'

export interface SapXep {
  cot: CotSap
  moiTruoc: boolean
}

/** Tab "Đã trả" xếp theo ngày trả tiền; các tab khác theo ngày nhận. Mới nhất trước. */
export function sapMacDinh(loc: LocPhieu): SapXep {
  return { cot: loc === 'Đã trả' ? 'ngayTra' : 'ngayNhan', moiTruoc: true }
}

/** Bấm tiêu đề cột: cột đang xếp thì đảo chiều, cột khác thì xếp mới nhất trước. */
export function bamCotSap(hienTai: SapXep, cot: CotSap): SapXep {
  return { cot, moiTruoc: hienTai.cot === cot ? !hienTai.moiTruoc : true }
}

export interface KetQuaDanhSach {
  /** Phiếu để vẽ: tối đa `soDong` dòng, theo thứ tự đã chọn. */
  hien: Phieu[]
  /** Số phiếu khớp bộ lọc (kể cả phần chưa dựng). */
  tong: number
  conLai: number
  /** Số phiếu theo từng nhãn, tính trên phiếu khớp từ khóa và ngày (không phụ thuộc nhãn đang chọn). */
  dem: Record<LocPhieu, number>
}

export interface DieuKienXem extends DieuKienTim {
  loc: LocPhieu
  soDong: number
  /** Bỏ trống thì theo mặc định của nhãn lọc. */
  sap?: SapXep
}

const conViec = (p: Phieu) => p.nhan === 'Chưa tính tiền' || p.nhan === 'Chờ trả khách'

/** Mới nhận nhất trước; cùng ngày thì mã lớn trước. So sánh chuỗi trực tiếp (không localeCompare) cho nhanh. */
function moiNhatTruoc(a: Phieu, b: Phieu): number {
  if (a.ngayNhan !== b.ngayNhan) return a.ngayNhan < b.ngayNhan ? 1 : -1
  return a.id === b.id ? 0 : a.id < b.id ? 1 : -1
}

/**
 * Theo cột và chiều đã chọn; trùng ngày trả thì xét ngày nhận.
 * Xếp theo ngày trả thì phiếu chưa có ngày trả luôn ở cuối, dù chiều nào.
 */
function soSanhTheo({ cot, moiTruoc }: SapXep): (a: Phieu, b: Phieu) => number {
  const chieu = moiTruoc ? 1 : -1
  if (cot === 'ngayNhan') return (a, b) => chieu * moiNhatTruoc(a, b)
  return (a, b) => {
    const x = a.ngayTra
    const y = b.ngayTra
    if (x !== y) {
      if (!x) return 1
      if (!y) return -1
      return x < y ? chieu : -chieu
    }
    return chieu * moiNhatTruoc(a, b)
  }
}

/** Lọc, đếm theo nhãn và cắt `soDong` dòng đầu trong một lượt duyệt. */
export function xemDanhSachPhieu(phieus: Phieu[], dk: DieuKienXem): KetQuaDanhSach {
  const tu = chuanHoa(dk.tuKhoa?.trim() ?? '')
  const dem: Record<LocPhieu, number> = {
    'Còn việc': 0,
    'Tất cả': 0,
    'Chưa tính tiền': 0,
    'Chờ trả khách': 0,
    'Đã trả': 0,
    'Đã hủy': 0,
  }
  const khop: Phieu[] = []
  for (const p of phieus) {
    if (!khopDieuKien(p, tu, dk)) continue
    dem['Tất cả'] += 1
    dem[p.nhan] += 1
    if (conViec(p)) dem['Còn việc'] += 1
    if (dk.loc === 'Tất cả' || (dk.loc === 'Còn việc' ? conViec(p) : p.nhan === dk.loc)) khop.push(p)
  }
  khop.sort(soSanhTheo(dk.sap ?? sapMacDinh(dk.loc)))
  return { hien: khop.slice(0, dk.soDong), tong: khop.length, conLai: Math.max(0, khop.length - dk.soDong), dem }
}

const laSoNgayHopLe = (v: unknown): v is number => typeof v === 'number' && Number.isInteger(v) && v >= 0

/** Đọc ngưỡng đã lưu cục bộ; thiếu hoặc hỏng thì dùng mặc định. */
export function docNguong(chuoi: string | null): NguongCanhBao {
  if (!chuoi) return NGUONG_MAC_DINH
  try {
    const v: unknown = JSON.parse(chuoi)
    if (typeof v === 'object' && v !== null) {
      const { chuaTinhTien, chuaTraKhach } = v as Record<string, unknown>
      if (laSoNgayHopLe(chuaTinhTien) && laSoNgayHopLe(chuaTraKhach)) return { chuaTinhTien, chuaTraKhach }
    }
  } catch {
    // dữ liệu hỏng: dùng mặc định
  }
  return NGUONG_MAC_DINH
}
