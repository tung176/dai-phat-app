/** Phím Esc đóng khung và chặn bấm hai lần. */
import { useCallback, useRef, useState, type KeyboardEvent } from 'react'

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
