/** Gợi ý khi gõ ở màn Nhận đồ và quy tắc chọn khách, số điện thoại. Chỉ gợi ý, không tự chọn. */
import type { DichVu } from './bang-gia.ts'
import { chuanHoaSoDienThoai, chuanHoaTen, type Khach } from './khach.ts'

/**
 * Dịch vụ có ít nhất một từ gõ vào trùng đầu một từ trong tên (không dấu, không cần đúng thứ tự).
 * Khớp nhiều từ xếp trên; bằng nhau thì giữ thứ tự của bảng giá. Chưa gõ gì thì trả cả bảng.
 */
export function goiYDichVu<T extends DichVu>(bangGia: T[], tuKhoa: string): T[] {
  const q = chuanHoaTen(tuKhoa)
  if (q === '') return tuKhoa.trim() === '' ? bangGia : []
  const tuGo = [...new Set(q.split(' '))]
  return bangGia
    .map((d) => {
      const ten = chuanHoaTen(d.ten)
      const tuTen = ten.split(' ')
      const soTu = tuGo.filter((t) => tuTen.some((x) => x.startsWith(t))).length
      // Gõ liền một đoạn giữa tên vẫn ra, và được xếp trên cùng nhóm.
      const lienMach = ten.includes(q)
      return { d, diem: soTu * 2 + (lienMach ? 1 : 0) }
    })
    .filter((x) => x.diem > 0)
    .sort((a, b) => b.diem - a.diem)
    .map((x) => x.d)
}

/** Khách có tên bắt đầu bằng chữ đang gõ lên trước. */
export function xepKhachGoiY(ds: Khach[], tuKhoa: string): Khach[] {
  const q = chuanHoaTen(tuKhoa)
  const bac = (k: Khach) => {
    const ten = chuanHoaTen(k.tenGoc)
    return ten === q ? 0 : ten.startsWith(q) ? 1 : 2
  }
  return [...ds].sort((a, b) => bac(a) - bac(b) || a.tenHienThi.localeCompare(b.tenHienThi, 'vi'))
}

/** Gõ toàn số thì đó là số điện thoại, không dùng làm tên khách mới. */
export function laChuoiSo(chuoi: string): boolean {
  return /^[\d\s.-]+$/.test(chuoi.trim())
}

/** Khách đã có trùng tên (không phân biệt dấu): phải chọn khách cũ hoặc bấm tạo khách mới. */
export function khachTrungTen(ds: Khach[], ten: string): Khach[] {
  const q = chuanHoaTen(ten)
  return q === '' ? [] : ds.filter((k) => chuanHoaTen(k.tenGoc) === q)
}

/** Số trong ô có khác số đang lưu của khách đã có số hay không. */
export function laDoiSoKhach(khach: Khach, soTrongO: string): boolean {
  const so = chuanHoaSoDienThoai(soTrongO).soDienThoai
  return khach.soDienThoai !== undefined && so !== undefined && so !== khach.soDienThoai
}

/**
 * Số cần lưu cho khách cũ khi nhận đồ: khách chưa có số thì lưu số vừa nhập;
 * đã có số thì chỉ ghi đè khi người dùng tick đồng ý. Để trống không xóa số cũ.
 */
export function soCanLuu(khach: Khach, soTrongO: string, dongYCapNhat: boolean): string | undefined {
  const so = chuanHoaSoDienThoai(soTrongO).soDienThoai
  if (so === undefined || so === khach.soDienThoai) return undefined
  return khach.soDienThoai === undefined || dongYCapNhat ? so : undefined
}
