/** Ô ngày dd/mm/yyyy chia ba cụm: 0 là ngày, 1 là tháng, 2 là năm. */

export function cumTai(gia: string, viTri: number): number {
  return Math.min(2, gia.slice(0, viTri).split('/').length - 1)
}

/** Đầu và cuối cụm thứ `i`; undefined khi chuỗi chưa gõ tới cụm đó. */
export function khoangCum(gia: string, i: number): [number, number] | undefined {
  const cum = gia.split('/')
  if (i < 0 || i > 2 || cum[i] === undefined) return undefined
  const dau = cum.slice(0, i).reduce((tong, c) => tong + c.length + 1, 0)
  return [dau, dau + cum[i].length]
}

/** Ngày, tháng mới gõ một số thì thêm số 0 đằng trước. */
export function dienDu(gia: string, i: number): string {
  const cum = gia.split('/')
  if (i > 1 || !/^[1-9]$/.test(cum[i] ?? '')) return gia
  cum[i] = `0${cum[i]}`
  return cum.join('/')
}

/**
 * Sau khi gõ thêm chữ: đủ hai số ngày hoặc tháng thì sang cụm sau (chưa có thì thêm dấu /).
 * `chon` là đoạn cần bôi đen; không có thì giữ nguyên con trỏ.
 */
export function sauKhiGo(gia: string, viTri: number): { gia: string; chon?: [number, number] } {
  const sach = gia.replace(/\/{2,}/g, '/')
  if (sach !== gia) return { gia: sach }
  const i = cumTai(gia, viTri)
  const khoang = khoangCum(gia, i)
  if (i > 1 || !khoang || viTri !== khoang[1] || !/^\d{2}$/.test(gia.slice(...khoang))) return { gia }
  const sau = khoangCum(gia, i + 1)
  if (sau) return { gia, chon: sau }
  return { gia: `${gia}/`, chon: [gia.length + 1, gia.length + 1] }
}
