/** Phép tính hiển thị ảnh sổ: xoay theo góc vuông, phóng to so với mức vừa khung. */
export type GocXoay = 0 | 90 | 180 | 270

export const PHONG_NHO_NHAT = 0.5
export const PHONG_LON_NHAT = 6
const BUOC_PHONG = 1.25

export function xoayTiep(goc: GocXoay): GocXoay {
  return ((goc + 90) % 360) as GocXoay
}

export function xoayNguoc(goc: GocXoay): GocXoay {
  return ((goc + 270) % 360) as GocXoay
}

export function phongTiep(muc: number, huong: 'to' | 'nho'): number {
  const moi = huong === 'to' ? muc * BUOC_PHONG : muc / BUOC_PHONG
  return Math.min(PHONG_LON_NHAT, Math.max(PHONG_NHO_NHAT, moi))
}

export interface KichThuoc {
  rong: number
  cao: number
}

/**
 * `anh` là cỡ ảnh trước khi xoay, `o` là chỗ ảnh chiếm sau khi xoay (để vùng cuộn đúng).
 * Mức phóng 1 nghĩa là bề ngang sau khi xoay vừa đúng bề ngang khung.
 */
export function coAnh(goc: KichThuoc, xoay: GocXoay, rongKhung: number, muc: number): { anh: KichThuoc; o: KichThuoc } {
  const dung = xoay === 90 || xoay === 270
  const rongSauXoay = dung ? goc.cao : goc.rong
  if (rongSauXoay <= 0 || rongKhung <= 0) return { anh: { rong: 0, cao: 0 }, o: { rong: 0, cao: 0 } }
  const tiLe = (rongKhung / rongSauXoay) * muc
  const anh = { rong: goc.rong * tiLe, cao: goc.cao * tiLe }
  return { anh, o: dung ? { rong: anh.cao, cao: anh.rong } : anh }
}
