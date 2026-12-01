/** Sắp xếp và xuất danh sách khách của một nhóm. */
import type { KhachTheoNhom } from './nhom-khach.ts'
import { ngayDmy, oChu, oSoDienThoai, sangCsv } from './xuat-phieu.ts'

export type CotNhom = 'ten' | 'sdt' | 'soLan' | 'gan' | 'tien'

export interface SapNhom {
  cot: CotNhom
  /** false là chiều của lần bấm đầu: A đến Z, thiếu số trước, nhiều nhất, mới nhất, lớn nhất. */
  dao: boolean
}

export const SAP_NHOM_MAC_DINH: SapNhom = { cot: 'tien', dao: false }

export function bamCotNhom(hienTai: SapNhom, cot: CotNhom): SapNhom {
  return { cot, dao: hienTai.cot === cot ? !hienTai.dao : false }
}

const theoTen = (a: KhachTheoNhom, b: KhachTheoNhom) =>
  a.tenHienThi.localeCompare(b.tenHienThi, 'vi') || a.khachId.localeCompare(b.khachId)

const CHIEU_DAU: Record<CotNhom, (a: KhachTheoNhom, b: KhachTheoNhom) => number> = {
  ten: theoTen,
  sdt: (a, b) => Number(a.dungDuocSo) - Number(b.dungDuocSo),
  soLan: (a, b) => b.soLanMua - a.soLanMua,
  gan: (a, b) => (b.ngayMuaGanNhat ?? '').localeCompare(a.ngayMuaGanNhat ?? ''),
  tien: (a, b) => b.doanhThu - a.doanhThu,
}

/** Bằng nhau ở cột đang xếp thì theo tên A đến Z, dù chiều nào. */
export function sapNhomKhach(ds: KhachTheoNhom[], { cot, dao }: SapNhom): KhachTheoNhom[] {
  const chieu = dao ? -1 : 1
  return [...ds].sort((a, b) => chieu * CHIEU_DAU[cot](a, b) || theoTen(a, b))
}

const DAU_DE = ['Khách', 'Số điện thoại', 'Số lần', 'Mua gần nhất', 'Số ngày chưa quay lại', 'Tổng tiền (đ)', 'Nhận tin']

export function nhomKhachSangCsv(ds: KhachTheoNhom[]): string {
  return sangCsv(
    DAU_DE,
    ds.map((k) => [
      oChu(k.tenHienThi),
      oSoDienThoai(k.soDienThoai ?? ''),
      String(k.soLanMua),
      ngayDmy(k.ngayMuaGanNhat),
      k.soNgayChuaQuayLai === undefined ? '' : String(k.soNgayChuaQuayLai),
      String(k.doanhThu),
      k.dongYNhanTin ? 'Đồng ý' : '',
    ]),
  )
}
