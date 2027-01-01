import { useEffect, useRef, useState } from 'react'
import { khoangNhanh } from '../core/khoang-ngay.ts'
import type { SapXep } from '../core/danh-sach-phieu.ts'
import { docNgay, hienNgay, homNayIso } from './dinh-dang.ts'
import { NutDong } from './co-ban.tsx'
import { escDong } from './dung-co-ban.ts'
import { ONgay } from './o-ngay.tsx'
import './loc-cot.css'

/** Tiêu đề một cột ngày: bấm mở khung sắp xếp và lọc theo khoảng ngày. */
export function LocCot(props: {
  ten: string
  lop: string
  /** Chiều đang xếp theo cột này; undefined khi đang xếp theo cột khác. */
  sap: SapXep | undefined
  onSap: (moiTruoc: boolean) => void
  tu: string
  den: string
  onLoc: (tu: string, den: string) => void
}) {
  const [mo, setMo] = useState(false)
  const khung = useRef<HTMLDivElement>(null)
  const dangLoc = props.tu !== '' || props.den !== ''
  const sai = (chu: string) => chu.trim() !== '' && !docNgay(chu)

  useEffect(() => {
    if (!mo) return
    const ngoai = (e: PointerEvent) => {
      if (!khung.current?.contains(e.target as Node)) setMo(false)
    }
    document.addEventListener('pointerdown', ngoai)
    return () => document.removeEventListener('pointerdown', ngoai)
  }, [mo])

  const ten = props.ten.toLowerCase()
  return (
    <div className={`cot-loc ${props.lop}`} ref={khung} onKeyDown={mo ? escDong(() => setMo(false)) : undefined}>
      <button
        type="button"
        className="nut-cot"
        aria-expanded={mo}
        aria-pressed={props.sap !== undefined || dangLoc}
        title={`Sắp xếp và lọc ${ten}${dangLoc ? ' (đang lọc)' : ''}`}
        onClick={() => setMo(!mo)}
      >
        {props.ten}
        {dangLoc && (
          <svg viewBox="0 0 12 12" width="11" height="11" role="img" aria-label="đang lọc">
            <path d="M1 1h10L7.5 6v5l-3-1.5V6z" fill="currentColor" />
          </svg>
        )}
        <span aria-hidden="true">{props.sap ? (props.sap.moiTruoc ? '▼' : '▲') : '↕'}</span>
      </button>
      {mo && (
        <div className="bang-loc khung-dong" role="group" aria-label={`Lọc ${ten}`}>
          <strong>Lọc {ten}</strong>
          <NutDong nhan="Đóng khung lọc" onDong={() => setMo(false)} />
          <div className="bang-loc-hang">
            <button type="button" aria-pressed={props.sap?.moiTruoc === true} onClick={() => props.onSap(true)}>
              Mới trước
            </button>
            <button type="button" aria-pressed={props.sap?.moiTruoc === false} onClick={() => props.onSap(false)}>
              Cũ trước
            </button>
          </div>
          <label>
            Từ ngày
            <ONgay value={props.tu} onDoi={(v) => props.onLoc(v, props.den)} />
          </label>
          <label>
            Đến ngày
            <ONgay value={props.den} onDoi={(v) => props.onLoc(props.tu, v)} />
          </label>
          {(sai(props.tu) || sai(props.den)) && (
            <p role="alert" className="loi">
              Ngày cần theo dạng dd/mm/yyyy; ô sai bị bỏ qua.
            </p>
          )}
          <div className="bang-loc-hang">
            {khoangNhanh(homNayIso()).map(([nhan, tu, den]) => (
              <button
                key={nhan}
                type="button"
                aria-pressed={props.tu === hienNgay(tu) && props.den === hienNgay(den)}
                onClick={() => props.onLoc(hienNgay(tu), hienNgay(den))}
              >
                {nhan}
              </button>
            ))}
          </div>
          {dangLoc && (
            <button type="button" className="bo-loc" onClick={() => props.onLoc('', '')}>
              Bỏ lọc cột này
            </button>
          )}
        </div>
      )}
    </div>
  )
}
