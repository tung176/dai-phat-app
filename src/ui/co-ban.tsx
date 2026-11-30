/** Thành phần cơ bản dùng chung: nút đóng, thông báo nổi. */
import { useEffect, useRef } from 'react'
import './co-ban.css'

export function NutDong(props: { nhan: string; onDong: () => void }) {
  return (
    <button type="button" className="nut-dong" aria-label={props.nhan} title={props.nhan} onClick={props.onDong}>
      ✕
    </button>
  )
}

const THOI_GIAN_HIEN = 4000

/** Báo kết quả ở chỗ luôn nhìn thấy dù đang cuộn. Báo thành công tự ẩn; báo lỗi ở lại tới khi đóng. */
export function ThongBaoNoi(props: { loi?: string; tin?: string; onDong: () => void }) {
  const { loi, tin, onDong } = props
  const dongRef = useRef(onDong)
  useEffect(() => {
    dongRef.current = onDong
  })
  useEffect(() => {
    if (loi || !tin) return
    const hen = setTimeout(() => dongRef.current(), THOI_GIAN_HIEN)
    return () => clearTimeout(hen)
  }, [loi, tin])
  if (!loi && !tin) return null
  return (
    <div className={`thong-bao-noi${loi ? ' la-loi' : ''}`} role={loi ? 'alert' : 'status'}>
      <span>{loi || tin}</span>
      <NutDong nhan="Đóng thông báo" onDong={onDong} />
    </div>
  )
}
