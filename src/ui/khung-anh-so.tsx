import { useEffect, useRef, useState, type PointerEvent } from 'react'
import { coAnh, phongTiep, xoayNguoc, xoayTiep, type KichThuoc } from '../core/khung-anh.ts'
import { NutDong } from './co-ban.tsx'
import type { AnhSo, DieuKhienAnh } from './dung-anh-so.ts'
import './khung-anh-so.css'

/** Khung xem ảnh sổ đặt cạnh bảng đối chiếu. ✕ trên khung chỉ ẩn khung, ✕ trên từng ảnh mới bỏ ảnh. */
export function KhungAnhSo(props: { anh: DieuKhienAnh; onAn: () => void }) {
  const { anh } = props
  const a = anh.dangXem
  const khung = useRef<HTMLElement>(null)

  // Khung ảnh dính ngay dưới menu; menu có thể một hoặc hai hàng nên phải đo.
  useEffect(() => {
    const menu = document.querySelector<HTMLElement>('.khung-nav')
    if (!menu) return
    const theoDoi = new ResizeObserver(() => khung.current?.style.setProperty('--cao-menu', `${menu.offsetHeight}px`))
    theoDoi.observe(menu)
    return () => theoDoi.disconnect()
  }, [])

  if (!a) return null
  return (
    <aside className="anh-so khung-dong" aria-label="Ảnh sổ" ref={khung}>
      <NutDong nhan="Ẩn khung ảnh" onDong={props.onAn} />
      <h3>Ảnh sổ ({anh.ds.length})</h3>
      <ul className="anh-so-ds">
        {anh.ds.map((x, i) => (
          <li key={x.id}>
            <button type="button" className="anh-so-nho" aria-pressed={x.id === a.id} title={x.ten} onClick={() => anh.chon(x.id)}>
              <img src={x.url} alt={`Ảnh ${i + 1}: ${x.ten}`} />
            </button>
            <NutDong nhan={`Bỏ ảnh ${x.ten}`} onDong={() => anh.bo(x.id)} />
          </li>
        ))}
      </ul>
      <XemAnh key={a.id} anh={a} onDoi={(phan) => anh.doi(a.id, phan)} />
    </aside>
  )
}

function XemAnh(props: { anh: AnhSo; onDoi: (phan: Partial<Pick<AnhSo, 'xoay' | 'muc'>>) => void }) {
  const { anh: a, onDoi } = props
  const vung = useRef<HTMLDivElement>(null)
  const keo = useRef<{ x: number; y: number; trai: number; tren: number }>(undefined)
  const [rongKhung, setRongKhung] = useState(0)
  const [goc, setGoc] = useState<KichThuoc>()
  const [hong, setHong] = useState(false)

  useEffect(() => {
    const el = vung.current
    if (!el) return
    const theoDoi = new ResizeObserver(() => setRongKhung(el.clientWidth))
    theoDoi.observe(el)
    return () => theoDoi.disconnect()
  }, [])

  const co = coAnh(goc ?? { rong: 0, cao: 0 }, a.xoay, rongKhung, a.muc)

  function batDauKeo(e: PointerEvent<HTMLDivElement>) {
    // Cảm ứng dùng cuộn sẵn có của trình duyệt.
    if (e.pointerType !== 'mouse' || e.button !== 0) return
    const el = e.currentTarget
    el.setPointerCapture(e.pointerId)
    keo.current = { x: e.clientX, y: e.clientY, trai: el.scrollLeft, tren: el.scrollTop }
  }
  function dangKeo(e: PointerEvent<HTMLDivElement>) {
    const k = keo.current
    if (!k) return
    e.currentTarget.scrollLeft = k.trai - (e.clientX - k.x)
    e.currentTarget.scrollTop = k.tren - (e.clientY - k.y)
  }
  const thoiKeo = () => {
    keo.current = undefined
  }

  return (
    <>
      <div className="anh-so-nut" role="group" aria-label="Chỉnh ảnh">
        <button type="button" className="phu-nut" aria-label="Thu nhỏ" title="Thu nhỏ" onClick={() => onDoi({ muc: phongTiep(a.muc, 'nho') })}>
          −
        </button>
        <button type="button" className="phu-nut" aria-label="Phóng to" title="Phóng to" onClick={() => onDoi({ muc: phongTiep(a.muc, 'to') })}>
          +
        </button>
        <button type="button" className="phu-nut" title="Xoay sang trái" onClick={() => onDoi({ xoay: xoayNguoc(a.xoay) })}>
          ↺ Xoay trái
        </button>
        <button type="button" className="phu-nut" title="Xoay sang phải" onClick={() => onDoi({ xoay: xoayTiep(a.xoay) })}>
          ↻ Xoay phải
        </button>
        <button type="button" className="phu-nut" onClick={() => onDoi({ muc: 1 })}>
          Vừa khung
        </button>
        <span className="phu">{Math.round(a.muc * 100)}%</span>
      </div>
      {hong && (
        <p role="alert" className="loi">
          Trình duyệt không mở được ảnh này. Hãy đổi sang JPG hoặc PNG.
        </p>
      )}
      <div
        className="anh-so-vung"
        ref={vung}
        onPointerDown={batDauKeo}
        onPointerMove={dangKeo}
        onPointerUp={thoiKeo}
        onPointerCancel={thoiKeo}
      >
        <div className="anh-so-o" style={{ width: co.o.rong || undefined, height: co.o.cao || undefined }}>
          <img
            src={a.url}
            alt={a.ten}
            draggable={false}
            style={{ width: co.anh.rong, height: co.anh.cao, transform: `translate(-50%, -50%) rotate(${a.xoay}deg)` }}
            onLoad={(e) => setGoc({ rong: e.currentTarget.naturalWidth, cao: e.currentTarget.naturalHeight })}
            onError={() => setHong(true)}
          />
        </div>
      </div>
    </>
  )
}
