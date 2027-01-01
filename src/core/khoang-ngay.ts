import type { NgayIso } from './types.ts'

/** Các khoảng chọn nhanh khi lọc theo ngày: tên, ngày đầu, ngày cuối. */
export function khoangNhanh(homNay: NgayIso): Array<[ten: string, tu: NgayIso, den: NgayIso]> {
  const [nam, thang, ngay] = homNay.split('-').map(Number) as [number, number, number]
  // Date.UTC tự tràn sang tháng, năm liền kề; ngày 0 là ngày cuối tháng trước.
  const iso = (t: number, n: number) => new Date(Date.UTC(nam, t, n)).toISOString().slice(0, 10)
  const t = thang - 1
  return [
    ['Hôm nay', homNay, homNay],
    ['7 ngày', iso(t, ngay - 6), homNay],
    ['Tháng này', iso(t, 1), iso(t + 1, 0)],
    ['Tháng trước', iso(t - 1, 1), iso(t, 0)],
  ]
}
