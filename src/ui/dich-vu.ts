import { taoDichVuKhach, type DichVuKhach } from '../core/khach-service.ts'
import { taoKhoKhachTrongBoNho } from '../core/kho-khach.ts'
import { taoDichVuPhieu, type DichVuPhieu } from '../core/phieu-service.ts'
import { bangGiaGia } from '../core/bang-gia-gia.ts'
import { taoKhoPhieuTrongBoNho } from '../core/kho-trong-bo-nho.ts'
import { taoKhoCaiDatTrongBoNho, taoKhoNhatKyTrongBoNho } from '../core/nhat-ky-phieu.ts'
import { taoDichVuSuaSai, type DichVuSuaSai } from '../core/sua-sai-service.ts'
import { taoDichVuNhapLo, type DichVuNhapLo } from '../core/nhap-lo-service.ts'
import { taoBangDemIndexedDb } from '../core/bang-dem-indexeddb.ts'
import { taoHeKhoSheets } from '../core/kho-sheets.ts'
import type { DongBoSheets } from '../core/dong-bo-sheets.ts'
import type { BanGhiKhach, NhatKyGop } from '../core/khach.ts'
import type { BanGhiPhieu } from '../core/types.ts'
import type { DongCaiDatPhieu, DongDaXem, DongNhatKyPhieu } from '../core/dong-nhat-ky-phieu.ts'
import { taoDichVuNhomKhach, type DichVuNhomKhach } from '../core/nhom-khach-service.ts'
import { taoLuuCauHinh } from '../core/luu-cau-hinh.ts'
import { batDongBoTuDong } from './dong-bo-tu-dong.ts'
import { taoKhoDichVuTrongBoNho, type BanGhiDichVu, type KhoDichVu } from '../core/kho-dich-vu.ts'
import { taoDichVuBangGia, type DichVuBangGia } from '../core/bang-gia-service.ts'
import { taoDichVuNhapLichSu, type DichVuNhapLichSu } from '../core/nhap-lich-su.ts'

export interface HeThongDichVu {
  phieu: DichVuPhieu
  khach: DichVuKhach
  /** Ticket 05: sửa, hủy, thay thế, nhật ký, rà soát. */
  suaSai: DichVuSuaSai
  /** Ticket 09: nhập lô từ sổ. */
  nhapLo: DichVuNhapLo
  /** Ticket 10: nhóm khách và danh sách nhắn tin. */
  nhomKhach: DichVuNhomKhach
  /** Ticket 07: bảng giá dịch vụ (thực thể) và nhập lịch sử KiotViet. */
  dichVu: KhoDichVu
  nhapLichSu: DichVuNhapLichSu
  /** Ticket 14: màn Bảng giá chỉnh được. */
  bangGia: DichVuBangGia
}

/**
 * Điểm lắp ráp duy nhất: ticket 02 thay kho trong bộ nhớ bằng bộ chuyển Google Sheets ở đây.
 * Dữ liệu mẫu dưới đây là dữ liệu giả để xem thử giao diện.
 */
export async function taoDichVuMau(): Promise<HeThongDichVu> {
  const kho = taoKhoPhieuTrongBoNho()
  const khoKhach = taoKhoKhachTrongBoNho()
  const khoDichVu = taoKhoDichVuTrongBoNho()
  const khach = taoDichVuKhach({ khoKhach, khoPhieu: kho })
  const dv = taoDichVuPhieu({ kho, khach })
  const khoNhatKy = taoKhoNhatKyTrongBoNho()
  const suaSai = taoDichVuSuaSai({
    kho,
    phieu: dv,
    khach,
    khoNhatKy,
    khoCaiDat: taoKhoCaiDatTrongBoNho(),
  })
  const nhapLo = taoDichVuNhapLo({ kho, phieu: dv, khach, suaSai, khoNhatKy })
  const nhomKhach = taoDichVuNhomKhach({
    khach,
    phieu: dv,
    khoNhatKy,
    nguoiHienTai: () => suaSai.nguoiHienTai(),
  })
  await dv.nhanDo({ tenKhach: 'Khách Mẫu A', ngayNhan: '2026-11-01', moTa: '1 túi quần áo', ghiChu: 'tầng 2' })
  const b = await dv.nhanDo({ tenKhach: 'Khách Mẫu B', ngayNhan: '2026-11-02', moTa: '2 chăn' })
  await dv.chotTien(b.id, 100000)
  const c = await dv.nhanDo({ tenKhach: 'Khách Mẫu C', ngayNhan: '2026-11-03', moTa: '3 gối tựa' })
  await dv.chotTien(c.id, 90000)
  await dv.traKhach(c.id, { ngayTra: '2026-11-05', phuongThuc: 'tien-mat' })
  await dv.nhanDo({ tenKhach: 'Lan Mẫu', ngayNhan: '2026-11-04', moTa: '1 áo khoác' })
  await dv.nhanDo({ tenKhach: 'lan mau', ngayNhan: '2026-11-06', moTa: '1 rèm', soDienThoai: '0900 000 111' })
  const d = await dv.nhanDo({ tenKhach: 'Khách Mẫu D', ngayNhan: '2026-11-04', moTa: '1 túi quần áo, 1 chăn ga' })
  await dv.chotTien(d.id, 120000, {
    dong: [
      { dichVu: bangGiaGia.quanAoThuong, kg: 3.5 },
      { dichVu: bangGiaGia.chanGa, kg: 2 },
    ],
    phuThu: [{ soTien: 5000, ghiChu: '+5K' }],
  })
  const nhapLichSu = taoDichVuNhapLichSu({ khoPhieu: kho, khoKhach, khoDichVu })
  return { phieu: dv, khach, suaSai, nhapLo, nhomKhach, dichVu: khoDichVu, nhapLichSu, bangGia: taoDichVuBangGia({ kho: khoDichVu }) }
}

export interface KetNoiSheets {
  he: HeThongDichVu
  dongBo: DongBoSheets
  luu: ReturnType<typeof taoLuuCauHinh>
}

let ketNoi: KetNoiSheets | undefined

/**
 * Hệ thống thật: lưu trong IndexedDB của trình duyệt và đồng bộ lên Google Sheet khi đã dán mã cài đặt.
 * Chỉ tạo một lần cho cả app (React StrictMode gọi hiệu ứng hai lần).
 */
export function taoDichVuThat(): KetNoiSheets {
  if (!ketNoi) {
    const luu = taoLuuCauHinh(localStorage)
    const kho = taoHeKhoSheets({
      cauHinh: () => luu.doc(),
      // Web Locks: các tab cùng địa chỉ thay nhau đồng bộ. Trình duyệt quá cũ không có thì chạy như trước.
      khoa: navigator.locks
        ? async (viec) => {
            await navigator.locks.request('giat-la-dong-bo', viec)
          }
        : undefined,
      bangDem: {
        phieu: taoBangDemIndexedDb<BanGhiPhieu>('giat-la-dem-phieu'),
        khach: taoBangDemIndexedDb<BanGhiKhach>('giat-la-dem-khach'),
        nhatKy: taoBangDemIndexedDb<NhatKyGop>('giat-la-dem-nhat-ky'),
        nhatKyPhieu: taoBangDemIndexedDb<DongNhatKyPhieu>('giat-la-dem-nhat-ky-phieu'),
        daXem: taoBangDemIndexedDb<DongDaXem>('giat-la-dem-da-xem'),
        caiDatPhieu: taoBangDemIndexedDb<DongCaiDatPhieu>('giat-la-dem-cai-dat-phieu'),
        dichVu: taoBangDemIndexedDb<BanGhiDichVu>('giat-la-dem-dich-vu'),
      },
    })
    const khach = taoDichVuKhach({ khoKhach: kho.khach, khoPhieu: kho.phieu })
    const phieu = taoDichVuPhieu({ kho: kho.phieu, khach })
    batDongBoTuDong(kho.dongBo)
    const suaSai = taoDichVuSuaSai({
      kho: kho.phieu,
      phieu,
      khach,
      khoNhatKy: kho.nhatKyPhieu,
      khoCaiDat: kho.caiDatPhieu,
    })
    const nhapLo = taoDichVuNhapLo({ kho: kho.phieu, phieu, khach, suaSai, khoNhatKy: kho.nhatKyPhieu })
    const nhomKhach = taoDichVuNhomKhach({
      khach,
      phieu,
      khoNhatKy: kho.nhatKyPhieu,
      nguoiHienTai: () => suaSai.nguoiHienTai(),
    })
    const nhapLichSu = taoDichVuNhapLichSu({ khoPhieu: kho.phieu, khoKhach: kho.khach, khoDichVu: kho.dichVu })
    ketNoi = {
      he: { phieu, khach, suaSai, nhapLo, nhomKhach, dichVu: kho.dichVu, nhapLichSu, bangGia: taoDichVuBangGia({ kho: kho.dichVu }) },
      dongBo: kho.dongBo,
      luu,
    }
  }
  return ketNoi
}
