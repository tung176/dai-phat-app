/**
 * Gõ tắt tiền theo nghìn: "50" nghĩa là 50.000. Chỉ áp cho 1 đến 3 chữ số;
 * số đã đủ lớn hoặc có dấu chấm thì giữ nguyên. Không gõ tắt được thì undefined.
 */
export function themNghin(chuoi: string): string | undefined {
  const s = chuoi.trim()
  return /^\d{1,3}$/.test(s) && Number(s) > 0 ? `${Number(s)}000` : undefined
}
