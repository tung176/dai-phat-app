/**
 * Phát hiện dòng sổ nghi trùng với phiếu đã có (ví dụ chụp lại trang đã nhập).
 * Chỉ CHỈ RA chỗ nghi trùng để chủ tiệm dò sổ rồi kết luận; không tự loại dòng nào, vì chữ đọc từ ảnh có thể sai.
 * Chỉ so khớp trong cùng ngày nhận; mỗi phiếu đã có chỉ khớp với một dòng.
 */
import { chuanHoaTen, doGiong } from './khach.ts'
import type { NgayIso, Phieu, PhuongThuc } from './types.ts'

export interface DongCanSoTrung {
  khoa: string
  ten: string
  viTri?: string
  ngayNhan?: NgayIso
  moTa: string
  tien?: number
  ngayTra?: NgayIso
  phuongThuc?: PhuongThuc
}

/**
 * 'khop-hoan-toan': khách, ngày nhận, tiền, ngày trả, cách trả đều giống (không so mô tả vì phiếu có thể ghi tên dịch vụ).
 * 'khac-vai-o': cùng khách, cùng tiền (hoặc cùng mô tả khi thiếu tiền) nhưng có ô khác.
 * 'gan-giong': tên hơi khác, hoặc cùng khách khác tiền.
 * 'khac-ten': cùng ngày nhận và cùng tiền, tên khác hẳn.
 */
export type MucTrung = 'khop-hoan-toan' | 'khac-vai-o' | 'gan-giong' | 'khac-ten'

export type OKhac = 'khách' | 'tiền' | 'ngày trả' | 'cách trả'

export interface KetQuaTrung {
  phieu: Phieu
  muc: MucTrung
  /** Phiếu cũ còn mở và dòng sổ có thêm tiền hoặc đã trả: có thể ghi bổ sung vào phiếu cũ. */
  capNhatDuoc: boolean
  /** Chỗ sổ và app ghi khác nhau, để chủ tiệm dò lại. */
  khacNhau: OKhac[]
}

/** Tên có hoặc không kèm vị trí đều so được; hai vị trí khác nhau thì là hai người. */
export function cungKhach(p: Phieu, d: DongCanSoTrung): boolean {
  const ten = chuanHoaTen(d.ten)
  if (ten === '') return false
  const day = chuanHoaTen(`${d.ten} ${d.viTri ?? ''}`)
  const hienThi = chuanHoaTen(p.khach.tenHienThi)
  if (hienThi === day) return true
  if (chuanHoaTen(p.khach.ten) !== ten) return false
  // Cùng tên gốc: chỉ khác người khi cả hai bên đều ghi vị trí mà không giống nhau.
  return !d.viTri || hienThi === chuanHoaTen(p.khach.ten)
}

const cungMoTa = (a: string, b: string) => chuanHoaTen(a) !== '' && chuanHoaTen(a) === chuanHoaTen(b)

/** Phiếu lưu từ thẻ nháp giữ chữ sổ trong ghi chú "Sổ: ...", nên so mô tả theo cả hai. */
export const cungMoTaPhieu = (p: Phieu, moTa: string) =>
  cungMoTa(p.moTa, moTa) || cungMoTa(p.ghiChu?.replace(/^Sổ: /, '') ?? '', moTa)

export function oKhacNhau(p: Phieu, d: DongCanSoTrung): OKhac[] {
  const ra: OKhac[] = []
  if (!cungKhach(p, d)) ra.push('khách')
  if (p.tongTien !== d.tien) ra.push('tiền')
  if (p.ngayTra !== d.ngayTra) ra.push('ngày trả')
  if (p.phuongThuc !== d.phuongThuc) ra.push('cách trả')
  return ra
}

const CAC_VONG = ['khop-hoan-toan', 'khac-vai-o', 'gan-giong', 'khac-ten'] as const

function soMuc(p: Phieu, d: DongCanSoTrung): MucTrung | undefined {
  if (d.ngayNhan === undefined || p.ngayNhan !== d.ngayNhan) return undefined
  const coHaiTien = p.tongTien !== undefined && d.tien !== undefined
  const khopNoiDung = coHaiTien ? p.tongTien === d.tien : cungMoTaPhieu(p, d.moTa)
  if (cungKhach(p, d)) {
    if (!khopNoiDung) return 'gan-giong'
    return oKhacNhau(p, d).length === 0 ? 'khop-hoan-toan' : 'khac-vai-o'
  }
  if (doGiong(p.khach.ten, d.ten) !== undefined && khopNoiDung) return 'gan-giong'
  // Tên khác hẳn (có thể do đọc sai chữ): chỉ nghi khi cùng đúng số tiền.
  return coHaiTien && khopNoiDung ? 'khac-ten' : undefined
}

function danhGia(p: Phieu, d: DongCanSoTrung, muc: MucTrung): KetQuaTrung {
  const khacTien = p.tongTien !== undefined && d.tien !== undefined && p.tongTien !== d.tien
  const themTien = p.tongTien === undefined && d.tien !== undefined
  const themTra = d.phuongThuc !== undefined && d.ngayTra !== undefined && p.trangThai === 'chua-thanh-toan'
  const capNhatDuoc =
    p.trangThai === 'chua-thanh-toan' && !khacTien && (themTien || themTra) && (!themTra || d.ngayTra! >= p.ngayNhan)
  return { phieu: p, muc, capNhatDuoc, khacNhau: oKhacNhau(p, d) }
}

/**
 * Trả về phiếu nghi trùng cho từng dòng (theo khóa). Mức khớp chặt được chia trước, để dòng chỉ gần giống
 * không giành mất phiếu của dòng khớp hẳn. Phiếu cùng tiền được ưu tiên hơn.
 */
export function timTrung(dong: DongCanSoTrung[], phieuDaCo: Phieu[]): Map<string, KetQuaTrung> {
  const ra = new Map<string, KetQuaTrung>()
  const daDung = new Set<string>()
  for (const muc of CAC_VONG) {
    for (const d of dong) {
      if (ra.has(d.khoa)) continue
      const ung = phieuDaCo.filter((p) => !daDung.has(p.id) && soMuc(p, d) === muc)
      const chon =
        ung.find((p) => p.tongTien === d.tien && p.ngayTra === d.ngayTra) ?? ung.find((p) => p.tongTien === d.tien) ?? ung[0]
      if (!chon) continue
      daDung.add(chon.id)
      ra.set(d.khoa, danhGia(chon, d, muc))
    }
  }
  return ra
}

/** Hai dòng trong cùng bảng giống hệt nhau (hai ảnh chụp chồng trang): trả khóa dòng sau → khóa dòng đầu. */
export function trungTrongBang(dong: DongCanSoTrung[]): Map<string, string> {
  const daThay = new Map<string, string>()
  const ra = new Map<string, string>()
  for (const d of dong) {
    if (d.ngayNhan === undefined || chuanHoaTen(d.ten) === '') continue
    const dau = JSON.stringify([
      chuanHoaTen(d.ten),
      chuanHoaTen(d.viTri ?? ''),
      d.ngayNhan,
      chuanHoaTen(d.moTa),
      d.tien ?? null,
      d.ngayTra ?? null,
      d.phuongThuc ?? null,
    ])
    const truoc = daThay.get(dau)
    if (truoc === undefined) daThay.set(dau, d.khoa)
    else ra.set(d.khoa, truoc)
  }
  return ra
}

/**
 * Phiếu mang cùng mã lô và mã dòng có đúng là dòng này không. Đọc lại một trang mà lệch số thứ tự thì
 * nội dung sẽ khác, khi đó phải hỏi chứ không được coi là "đã nhập". Dòng được thêm tiền hay ngày trả vẫn khớp.
 */
export function khopDongDaNhap(p: Phieu, d: DongCanSoTrung): boolean {
  if (d.ngayNhan !== undefined && p.ngayNhan !== d.ngayNhan) return false
  if (d.ten !== '' && !cungKhach(p, d) && doGiong(p.khach.ten, d.ten) === undefined) return false
  if (p.tongTien !== undefined && d.tien !== undefined) return p.tongTien === d.tien
  if (p.tongTien === undefined && d.tien === undefined) return d.moTa === '' || cungMoTaPhieu(p, d.moTa)
  return true
}
