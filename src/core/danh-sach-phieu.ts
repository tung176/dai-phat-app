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
  /** Ngày trả, gồm cả hai đầu; có lọc thì phiếu chưa trả không khớp. */
  traTu?: NgayIso
  traDen?: NgayIso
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
  if ((dk.traTu || dk.traDen) && !p.ngayTra) return false
  if (dk.traTu && p.ngayTra! < dk.traTu) return false
  if (dk.traDen && p.ngayTra! > dk.traDen) return false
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

export type CotSap = 'ngayNhan' | 'ngayTra' | 'tongTien'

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
  /** Cộng tiền mọi phiếu khớp bộ lọc; phiếu chưa có tiền không cộng. */
  tongTien: number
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
 * Theo cột và chiều đã chọn ("mới trước" với số tiền là lớn trước); trùng giá trị thì xét ngày nhận.
 * Phiếu chưa có giá trị ở cột đang xếp (chưa trả, chưa có tiền) luôn ở cuối, dù chiều nào.
 */
function soSanhTheo({ cot, moiTruoc }: SapXep): (a: Phieu, b: Phieu) => number {
  const chieu = moiTruoc ? 1 : -1
  if (cot === 'ngayNhan') return (a, b) => chieu * moiNhatTruoc(a, b)
  return (a, b) => {
    const x = a[cot]
    const y = b[cot]
    if (x !== y) {
      if (x === undefined) return 1
      if (y === undefined) return -1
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
    // Phiếu đã hủy chỉ nằm ở nhãn riêng.
    if (p.nhan !== 'Đã hủy') dem['Tất cả'] += 1
    dem[p.nhan] += 1
    if (conViec(p)) dem['Còn việc'] += 1
    const thuoc = dk.loc === 'Tất cả' ? p.nhan !== 'Đã hủy' : dk.loc === 'Còn việc' ? conViec(p) : p.nhan === dk.loc
    if (thuoc) khop.push(p)
  }
  khop.sort(soSanhTheo(dk.sap ?? sapMacDinh(dk.loc)))
  return { hien: khop.slice(0, dk.soDong), tong: khop.length, conLai: Math.max(0, khop.length - dk.soDong), dem, tongTien: khop.reduce((t, p) => t + (p.tongTien ?? 0), 0) }
}

/** Nhãn lọc của màn Đồ chưa lấy. "Quá hạn" gồm cả phiếu chưa tính tiền lẫn chờ trả khách. */
export type LocChuaLay = 'Tất cả' | 'Chưa tính tiền' | 'Chờ trả khách' | 'Quá hạn'

export const CAC_LOC_CHUA_LAY: readonly LocChuaLay[] = ['Tất cả', 'Chưa tính tiền', 'Chờ trả khách', 'Quá hạn']

/** Đồ nằm lâu nhất đứng đầu. */
export const SAP_CHUA_LAY: SapXep = { cot: 'ngayNhan', moiTruoc: false }

export interface NhomTien {
  so: number
  tien: number
}

export interface BaoCaoTon {
  /** Phiếu đã có số tiền mà chưa trả. */
  chuaThu: NhomTien
  /** Phần quá hạn nằm trong tiền chưa thu. */
  quaHan: NhomTien
  /** Chỉ đếm số phiếu, không ước lượng tiền. */
  chuaTinhTien: number
  /** Tiền chưa thu chia theo số ngày đồ nằm ở tiệm. */
  theoTuoi: Array<NhomTien & { ten: string }>
}

const MOC_TUOI: Array<[ten: string, denNgay: number]> = [
  ['0–7 ngày', 7],
  ['8–30 ngày', 30],
  ['31–90 ngày', 90],
  ['Trên 90 ngày', Number.POSITIVE_INFINITY],
]

function baoCaoTon(ds: MucDoChuaLay[]): BaoCaoTon {
  const bc: BaoCaoTon = {
    chuaThu: { so: 0, tien: 0 },
    quaHan: { so: 0, tien: 0 },
    chuaTinhTien: 0,
    theoTuoi: MOC_TUOI.map(([ten]) => ({ ten, so: 0, tien: 0 })),
  }
  const cong = (n: NhomTien, tien: number) => {
    n.so += 1
    n.tien += tien
  }
  for (const { phieu, soNgay, quaNguong } of ds) {
    if (phieu.tongTien === undefined) {
      bc.chuaTinhTien += 1
      continue
    }
    cong(bc.chuaThu, phieu.tongTien)
    if (quaNguong) cong(bc.quaHan, phieu.tongTien)
    cong(bc.theoTuoi[MOC_TUOI.findIndex(([, den]) => soNgay <= den)]!, phieu.tongTien)
  }
  return bc
}

export interface DieuKienChuaLay extends DieuKienTim {
  homNay: NgayIso
  nguong: NguongCanhBao
  loc: LocChuaLay
  soDong: number
  /** Bỏ trống thì cũ nhất trước. */
  sap?: SapXep
}

export interface KetQuaChuaLay {
  hien: MucDoChuaLay[]
  tong: number
  /** Đếm và báo cáo tính trên phiếu khớp từ khóa và ngày, không phụ thuộc nhãn đang chọn. */
  dem: Record<LocChuaLay, number>
  baoCao: BaoCaoTon
}

export function xemDoChuaLay(phieus: Phieu[], dk: DieuKienChuaLay): KetQuaChuaLay {
  const khopTim = doChuaLay(timPhieu(phieus, dk), dk.homNay, dk.nguong)
  const thuoc: Record<LocChuaLay, (m: MucDoChuaLay) => boolean> = {
    'Tất cả': () => true,
    'Chưa tính tiền': (m) => m.phieu.nhan === 'Chưa tính tiền',
    'Chờ trả khách': (m) => m.phieu.nhan === 'Chờ trả khách',
    'Quá hạn': (m) => m.quaNguong,
  }
  const dem = Object.fromEntries(CAC_LOC_CHUA_LAY.map((l) => [l, khopTim.filter(thuoc[l]).length])) as Record<
    LocChuaLay,
    number
  >
  const soSanh = soSanhTheo(dk.sap ?? SAP_CHUA_LAY)
  const khop = khopTim.filter(thuoc[dk.loc]).sort((a, b) => soSanh(a.phieu, b.phieu))
  return { hien: khop.slice(0, dk.soDong), tong: khop.length, dem, baoCao: baoCaoTon(khopTim) }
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
