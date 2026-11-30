/** Dòng sổ có tên khớp đúng MỘT khách cũ (cả vị trí) thì chọn sẵn khách đó; còn lại để người duyệt chọn. */
import { chuanHoaTen } from './khach.ts'
import type { KhachChon, PhieuDuKien } from './nhap-lo-service.ts'

export function khachChonSan(p: PhieuDuKien): KhachChon | undefined {
  const day = chuanHoaTen(`${p.khach.ten} ${p.khach.viTri ?? ''}`)
  const khop = p.khach.goiY.filter((k) => chuanHoaTen(k.tenHienThi) === day)
  return khop.length === 1 ? { khachId: khop[0]!.id } : undefined
}
