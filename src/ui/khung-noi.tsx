import { useEffect, useRef, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { NutDong } from './co-ban.tsx'
import './khung-noi.css'

const CHON_DUOC = 'button:not(:disabled), input:not(:disabled), select:not(:disabled), textarea:not(:disabled), a[href]'

/**
 * Khung nổi giữa màn hình: danh sách phía sau đứng yên. Bấm ra ngoài không đóng (khỏi mất số đang nhập);
 * chỉ đóng bằng ✕, Esc hoặc nút trong khung. `cao` giữ chiều cao cố định để đổi bước không bị nhảy.
 */
export function KhungNoi(props: {
  nhan: string
  tieuDe: string
  phu?: string
  nhanDong: string
  cao?: boolean
  onDong: () => void
  children: ReactNode
}) {
  const khung = useRef<HTMLDivElement>(null)
  // Ghi lại lúc dựng, trước khi ô bên trong lấy con trỏ.
  const [truocDo] = useState(() => document.activeElement)

  useEffect(() => {
    const goc = document.documentElement
    const cu = goc.style.overflow
    goc.style.overflow = 'hidden'
    if (!khung.current?.contains(document.activeElement)) khung.current?.focus({ preventScroll: true })
    return () => {
      goc.style.overflow = cu
      if (truocDo instanceof HTMLElement && truocDo.isConnected) truocDo.focus({ preventScroll: true })
    }
  }, [truocDo])

  const dong = useRef(props.onDong)
  useEffect(() => {
    dong.current = props.onDong
  })
  // Nghe ở cả trang: nút vừa bấm có thể đã biến mất làm con trỏ rơi ra ngoài khung, Esc vẫn phải ăn.
  useEffect(() => {
    function phim(e: KeyboardEvent) {
      if (e.key === 'Escape' && !e.defaultPrevented) {
        e.preventDefault()
        dong.current()
      }
      if (e.key !== 'Tab') return
      // Giữ Tab trong khung, không lọt ra danh sách phía sau.
      const ds = [...(khung.current?.querySelectorAll<HTMLElement>(CHON_DUOC) ?? [])]
      const dau = ds[0]
      const cuoi = ds[ds.length - 1]
      if (!dau || !cuoi) return
      const dang = document.activeElement
      const ngoai = !khung.current?.contains(dang) || dang === khung.current
      if (e.shiftKey && (dang === dau || ngoai)) {
        e.preventDefault()
        cuoi.focus()
      } else if (!e.shiftKey && (dang === cuoi || !khung.current?.contains(dang))) {
        e.preventDefault()
        dau.focus()
      }
    }
    document.addEventListener('keydown', phim)
    return () => document.removeEventListener('keydown', phim)
  }, [])

  return createPortal(
    <div className="khung-noi-nen">
      <div
        ref={khung}
        className={props.cao ? 'khung-noi cao' : 'khung-noi'}
        role="dialog"
        aria-modal="true"
        aria-label={props.nhan}
        tabIndex={-1}
      >
        <div className="khung-noi-dau">
          <div>
            <h3>{props.tieuDe}</h3>
            {props.phu && <p className="phu">{props.phu}</p>}
          </div>
          <NutDong nhan={props.nhanDong} onDong={props.onDong} />
        </div>
        {props.children}
      </div>
    </div>,
    // Gắn vào khung app (không phải trong dòng phiếu) để không bị cột và vùng cuộn của danh sách bó lại.
    document.querySelector('.khung') ?? document.body,
  )
}
