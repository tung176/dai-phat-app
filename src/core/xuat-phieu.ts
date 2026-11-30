/** Xuất danh sách phiếu ra CSV để mở bằng Excel (UTF-8 có BOM, xuống dòng CRLF). */
import type { Phieu } from './types.ts'

const DAU_DE = [
  'Ngày nhận',
  'Khách',
  'Vị trí',
  'Số điện thoại',
  'Dịch vụ / mô tả',
  'Ghi chú',
  'Tổng tiền (đ)',
  'Trạng thái',
  'Ngày trả',
  'Cách trả',
]

const ngayDmy = (n?: string) => (n ? `${n.slice(8, 10)}/${n.slice(5, 7)}/${n.slice(0, 4)}` : '')

function boc(v: string): string {
  return /[",\r\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v
}

/** Chặn công thức: chữ bắt đầu bằng = + - @ thì thêm nháy đơn đứng đầu. */
function oChu(v: string): string {
  return boc(/^[=+\-@\t\r]/.test(v) ? `'${v}` : v)
}

/** Excel bỏ số 0 đầu của số điện thoại, nên số toàn chữ số được ghi dạng ="..." để giữ nguyên. */
function oSoDienThoai(v: string): string {
  return /^\d+$/.test(v) ? boc(`="${v}"`) : oChu(v)
}

export function phieuSangCsv(phieus: Phieu[]): string {
  const dong = phieus.map((p) => {
    const viTri = p.khach.tenHienThi.startsWith(`${p.khach.ten} (`) ? p.khach.tenHienThi.slice(p.khach.ten.length + 2, -1) : ''
    return [
      oChu(ngayDmy(p.ngayNhan)),
      oChu(p.khach.ten),
      oChu(viTri),
      oSoDienThoai(p.khach.soDienThoai ?? ''),
      oChu(p.moTa),
      oChu(p.ghiChu ?? ''),
      p.tongTien === undefined ? '' : String(p.tongTien),
      oChu(p.nhan),
      oChu(ngayDmy(p.ngayTra)),
      oChu(p.phuongThuc === 'tien-mat' ? 'Tiền mặt' : p.phuongThuc === 'chuyen-khoan' ? 'Chuyển khoản' : ''),
    ].join(',')
  })
  return '﻿' + [DAU_DE.join(','), ...dong].join('\r\n')
}
