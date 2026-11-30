/** Gợi ý khi gõ ở màn Nhận đồ và quy tắc chọn khách, số điện thoại. Chỉ gợi ý, không tự chọn. */
import type { DichVu } from './bang-gia.ts'
import { chuanHoaSoDienThoai, chuanHoaTen, laChuoiSo, type Khach } from './khach.ts'
import type { MucDungKhach } from './muc-dung.ts'

/**
 * Dịch vụ có ít nhất một từ gõ vào trùng đầu một từ trong tên (không dấu, không cần đúng thứ tự).
 * Khớp nhiều từ xếp trên; trong cùng nhóm, dịch vụ dùng nhiều đứng trước; bằng nhau thì giữ thứ tự của bảng giá.
 * Chưa gõ gì thì trả cả bảng, dùng nhiều đứng trước.
 */
export function goiYDichVu<T extends DichVu>(bangGia: T[], tuKhoa: string, soDung?: Map<string, number>): T[] {
  const q = chuanHoaTen(tuKhoa)
  const dung = (d: T) => soDung?.get(d.ma) ?? 0
  if (q === '') return tuKhoa.trim() === '' ? [...bangGia].sort((a, b) => dung(b) - dung(a)) : []
  const tuGo = [...new Set(q.split(' '))]
  return bangGia
    .map((d) => {
      const ten = chuanHoaTen(d.ten)
      const tuTen = ten.split(' ')
      const soTu = tuGo.filter((t) => tuTen.some((x) => x.startsWith(t))).length
      // Gõ liền một đoạn giữa tên vẫn ra, và được xếp trên cùng nhóm.
      const lienMach = ten.includes(q)
      return { d, soTu, lienMach: lienMach ? 1 : 0 }
    })
    .filter((x) => x.soTu > 0 || x.lienMach > 0)
    .sort((a, b) => b.soTu - a.soTu || dung(b.d) - dung(a.d) || b.lienMach - a.lienMach)
    .map((x) => x.d)
}

/**
 * Khách đến nhiều lần lên trước; bằng nhau thì ai đến gần đây hơn, rồi tên khớp sát chữ đang gõ.
 */
export function xepKhachGoiY(ds: Khach[], tuKhoa: string, mucDung?: Map<string, MucDungKhach>): Khach[] {
  const q = chuanHoaTen(tuKhoa)
  const bac = (k: Khach) => {
    const ten = chuanHoaTen(k.tenGoc)
    return ten === q ? 0 : ten.startsWith(q) ? 1 : 2
  }
  const lan = (k: Khach) => mucDung?.get(k.id)?.soLan ?? 0
  const gan = (k: Khach) => mucDung?.get(k.id)?.ganNhat ?? ''
  return [...ds].sort(
    (a, b) =>
      lan(b) - lan(a) || gan(b).localeCompare(gan(a)) || bac(a) - bac(b) || a.tenHienThi.localeCompare(b.tenHienThi, 'vi'),
  )
}

export { laChuoiSo }

/** Ô số điện thoại có chữ nhưng không phải số di động hay cố định 10 chữ số bắt đầu bằng 0. */
export function soDienThoaiSai(chuoi: string): boolean {
  return chuoi.trim() !== '' && !chuanHoaSoDienThoai(chuoi).dungDuoc
}

/** Câu nhắc khi nội dung ô số không phải số đúng. Chỉ nhắc, không chặn lưu. */
export function nhacSoDienThoai(chuoi: string): string | undefined {
  if (!soDienThoaiSai(chuoi)) return undefined
  return laChuoiSo(chuoi) ? 'Số chưa đúng, vẫn lưu.' : 'Không phải số điện thoại, vẫn lưu.'
}

const SO_CHU_SO_DE_GOI_Y = 3

/** Gõ từ 3 chữ số trở lên: khách có số đang lưu chứa đoạn đó, đến nhiều xếp trước. Gõ chữ thì không gợi ý. */
export function goiYTheoSo(ds: Khach[], chuoi: string, mucDung?: Map<string, MucDungKhach>): Khach[] {
  const so = chuoi.replace(/[\s.-]/g, '')
  if (!laChuoiSo(chuoi) || so.length < SO_CHU_SO_DE_GOI_Y) return []
  const khop = ds.filter((k) => {
    const luu = k.soDienThoai ?? ''
    return laChuoiSo(luu) && luu.replace(/[\s.-]/g, '').includes(so)
  })
  return xepKhachGoiY(khop, '', mucDung)
}

/** Số đang lưu của khách, đưa về cùng dạng với nội dung vừa nhập để so. */
const soDangLuu = (khach: Khach) => chuanHoaSoDienThoai(khach.soDienThoai ?? '').soDienThoai

/**
 * Trước khi tạo khách mới từ tên và số đã nhập: có cần hỏi lại không, và hỏi về khách nào.
 * Số đang là của khách đã có thì chỉ ra khách đó. Trùng tên mà số khác với mọi khách cùng tên (ai cũng đã có số)
 * là người khác, không hỏi. Còn khách cùng tên chưa có số, hoặc không nhập số, thì hỏi.
 */
export function kiemKhachMoi(
  ds: Khach[],
  ten: string,
  soTrongO: string,
): { lyDo: 'trung-so' | 'trung-ten'; khach: Khach[] } | undefined {
  const chuan = chuanHoaSoDienThoai(soTrongO)
  // Chữ ghi tùy ý hoặc số chưa đúng không dùng để nhận ra khách.
  const so = chuan.dungDuoc ? chuan.soDienThoai : undefined
  if (so !== undefined) {
    const cungSo = ds.filter((k) => k.soDienThoai === so)
    if (cungSo.length > 0) return { lyDo: 'trung-so', khach: cungSo }
  }
  const cungTen = khachTrungTen(ds, ten)
  if (cungTen.length === 0) return undefined
  if (so === undefined) return { lyDo: 'trung-ten', khach: cungTen }
  const chuaCoSo = cungTen.filter((k) => !k.dungDuocSo)
  return chuaCoSo.length > 0 ? { lyDo: 'trung-ten', khach: chuaCoSo } : undefined
}

/** Khách đã có trùng tên (không phân biệt dấu): phải chọn khách cũ hoặc bấm tạo khách mới. */
export function khachTrungTen(ds: Khach[], ten: string): Khach[] {
  const q = chuanHoaTen(ten)
  return q === '' ? [] : ds.filter((k) => chuanHoaTen(k.tenGoc) === q)
}

/** Số trong ô có khác số đang lưu của khách đã có số hay không. */
export function laDoiSoKhach(khach: Khach, soTrongO: string): boolean {
  const so = chuanHoaSoDienThoai(soTrongO).soDienThoai
  return khach.soDienThoai !== undefined && so !== undefined && so !== soDangLuu(khach)
}

/**
 * Số cần lưu cho khách cũ khi nhận đồ: khách chưa có số thì lưu số vừa nhập;
 * đã có số thì chỉ ghi đè khi người dùng tick đồng ý. Để trống không xóa số cũ.
 */
export function soCanLuu(khach: Khach, soTrongO: string, dongYCapNhat: boolean): string | undefined {
  const so = chuanHoaSoDienThoai(soTrongO).soDienThoai
  if (so === undefined || so === soDangLuu(khach)) return undefined
  return khach.soDienThoai === undefined || dongYCapNhat ? so : undefined
}
