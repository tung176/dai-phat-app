/** Mỗi màn có địa chỉ riêng ("#khach") để mở được ở tab mới, tải lại vẫn đúng màn và nút Back dùng được. */
export type Man =
  | 'phieu'
  | 'do-chua-lay'
  | 'khach'
  | 'bao-cao'
  | 'nhap-lo'
  | 'nhap-lich-su'
  | 'nhom-khach'
  | 'xem-lai'
  | 'bang-gia'
  | 'cai-dat'

/** Menu ngang trên máy tính, việc dùng hằng ngày xếp trước. */
export const MENU: Array<[Man, string]> = [
  ['phieu', 'Phiếu'],
  ['do-chua-lay', 'Đồ chưa lấy'],
  ['khach', 'Khách'],
  ['bang-gia', 'Bảng giá'],
  ['bao-cao', 'Báo cáo'],
  ['nhom-khach', 'Nhóm khách'],
  ['nhap-lo', 'Nhập lô từ sổ'],
  ['nhap-lich-su', 'Nhập lịch sử'],
  ['xem-lai', 'Xem lại thay đổi'],
  ['cai-dat', 'Cài đặt'],
]

export const diaChiMan = (m: Man) => `#${m}`

/** Địa chỉ trống hoặc lạ thì về màn Phiếu. */
export function manTuDiaChi(hash: string): Man {
  const ma = hash.replace(/^#/, '')
  return MENU.find(([m]) => m === ma)?.[0] ?? 'phieu'
}
