import { useEffect, useRef, type ReactNode } from 'react'
import './khung-dinh.css'

/**
 * Khung tìm, lọc, tiêu đề cột: trên máy tính dính ngay dưới menu khi cuộn.
 * Khi `moc` đổi (đổi lọc, tìm hay cách xếp) lúc đang cuộn sâu thì đưa về đầu danh sách.
 */
export function KhungDinh(props: { moc?: string; children: ReactNode }) {
  const dau = useRef<HTMLDivElement>(null)
  const khung = useRef<HTMLDivElement>(null)
  const mocCu = useRef(props.moc)

  // Menu có thể một hoặc hai hàng nên phải đo.
  useEffect(() => {
    const menu = document.querySelector<HTMLElement>('.khung-nav')
    if (!menu) return
    const theoDoi = new ResizeObserver(() => khung.current?.style.setProperty('--cao-menu', `${menu.offsetHeight}px`))
    theoDoi.observe(menu)
    return () => theoDoi.disconnect()
  }, [])

  useEffect(() => {
    if (mocCu.current === props.moc) return
    mocCu.current = props.moc
    const menu = document.querySelector<HTMLElement>('.khung-nav')?.offsetHeight ?? 0
    const lech = (dau.current?.getBoundingClientRect().top ?? 0) - menu
    if (lech < 0) window.scrollBy(0, lech)
  }, [props.moc])

  return (
    <>
      {/* Mốc vị trí gốc của khung: bản thân khung đang dính thì không cho biết đã cuộn bao xa. */}
      <div ref={dau} aria-hidden="true" className="khung-dinh-moc" />
      <div ref={khung} className="khung-dinh">
        {props.children}
      </div>
    </>
  )
}
