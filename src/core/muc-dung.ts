/** Đếm mức sử dụng để xếp gợi ý: khách đến nhiều và dịch vụ dùng nhiều đứng trên. Phiếu hủy hoặc ẩn không tính. */
import type { DichVu } from './bang-gia.ts'
import { tachMoTa } from './dong-nhan-do.ts'
import type { NgayIso, Phieu } from './types.ts'

export interface MucDungKhach {
  soLan: number
  ganNhat: NgayIso
}

const tinhDuoc = (p: Phieu) => !p.daXoa && p.trangThai !== 'da-huy'

export function mucDungKhach(phieus: Phieu[]): Map<string, MucDungKhach> {
  const ra = new Map<string, MucDungKhach>()
  for (const p of phieus) {
    if (!tinhDuoc(p)) continue
    const cu = ra.get(p.khachId) ?? { soLan: 0, ganNhat: '' }
    ra.set(p.khachId, { soLan: cu.soLan + 1, ganNhat: p.ngayNhan > cu.ganNhat ? p.ngayNhan : cu.ganNhat })
  }
  return ra
}

/**
 * Số phiếu có dùng từng dịch vụ (khóa là mã dịch vụ). Lấy dòng đã chốt tiền, nếu không có thì dòng gốc KiotViet,
 * nếu không nữa thì mô tả do app ghép từ bảng giá. Phiếu chỉ có chữ gõ tay không đếm được.
 */
export function mucDungDichVu(phieus: Phieu[], bangGia: DichVu[]): Map<string, number> {
  const ra = new Map<string, number>()
  for (const p of phieus) {
    if (!tinhDuoc(p)) continue
    const ma = p.chiTietTien?.dong.length
      ? p.chiTietTien.dong.map((d) => d.dichVu.ma)
      : p.dongCu?.length
        ? p.dongCu.map((d) => d.maHang)
        : tachMoTa(p.moTa, bangGia).dong.map((d) => d.dichVu.ma)
    for (const m of new Set(ma)) ra.set(m, (ra.get(m) ?? 0) + 1)
  }
  return ra
}
