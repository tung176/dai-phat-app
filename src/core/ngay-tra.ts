/** Quy tắc ngày trả ở khung Trả khách. */
import type { NgayIso } from './types.ts'

/** Ngày trả không được trước ngày nhận hoặc sau hôm nay. */
export function loiNgayTra(ngayTra: NgayIso, ngayNhan: NgayIso, homNay: NgayIso): string | undefined {
  if (ngayTra < ngayNhan) return 'Ngày trả không được trước ngày nhận.'
  if (ngayTra > homNay) return 'Ngày trả không được sau hôm nay.'
  return undefined
}

export function ngayHomTruoc(ngay: NgayIso): NgayIso {
  const d = new Date(`${ngay}T00:00:00Z`)
  d.setUTCDate(d.getUTCDate() - 1)
  return d.toISOString().slice(0, 10)
}
