/** Phím Esc đóng khung và chặn bấm hai lần. */
import { useCallback, useRef, useState, type KeyboardEvent } from 'react'

/** Gắn làm ref cho danh sách gợi ý thả xuống: sát mép phải thì dịch sang trái cho nằm trọn trong cửa sổ. */
export function giuTrongCuaSo(el: HTMLElement | null) {
  if (!el) return
  el.style.left = ''
  const o = el.getBoundingClientRect()
  const du = o.right - (document.documentElement.clientWidth - 12)
  if (du > 0) el.style.left = `${-Math.min(du, Math.max(0, o.left - 12))}px`
}

/** Gắn vào khung đang mở. Esc đóng khung, trừ khi ô bên trong đã dùng Esc (đóng danh sách gợi ý). */
export function escDong(onDong: () => void) {
  return (e: KeyboardEvent) => {
    if (e.key !== 'Escape' || e.defaultPrevented) return
    e.preventDefault()
    onDong()
  }
}

/** Đang ghi thì mọi lần bấm thêm bị bỏ qua, tránh tạo trùng phiếu hay khách. */
export function useDangGhi(): [boolean, (viec: () => Promise<unknown>) => Promise<void>] {
  const khoa = useRef(false)
  const [dang, setDang] = useState(false)
  const chay = useCallback(async (viec: () => Promise<unknown>) => {
    if (khoa.current) return
    khoa.current = true
    setDang(true)
    try {
      await viec()
    } finally {
      khoa.current = false
      setDang(false)
    }
  }, [])
  return [dang, chay]
}
