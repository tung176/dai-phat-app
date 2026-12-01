import { useEffect, useRef, useState } from 'react'
import { loiNgayTra, ngayHomTruoc } from '../core/ngay-tra.ts'
import type { NgayIso, PhuongThuc } from '../core/types.ts'
import { docNgay, hienNgay, hienTien, homNayIso } from './dinh-dang.ts'
import { useDangGhi } from './dung-co-ban.ts'
import './khung-tra-khach.css'

const CHO_BAM_MS = 400

/** Ngày trả vừa lưu, để nhập bù nhiều phiếu cùng ngày. Tải lại trang là mất. */
let ngayVuaDung: NgayIso | undefined

/**
 * Chọn ngày trả rồi bấm Tiền mặt hoặc Chuyển khoản: một lần bấm vừa chọn cách trả vừa lưu.
 * Ngày điền sẵn bằng ngày nhận, phần ngày được bôi để gõ đè; không chọn sẵn cách trả. Là div (không phải form) để nằm được trong khung chốt tiền.
 */
export function KhungTraKhach(props: {
  tien: number
  ngayNhan: NgayIso
  onTra: (ngay: NgayIso, pt: PhuongThuc) => Promise<boolean>
  onQuayLai: () => void
}) {
  const [chu, setChu] = useState(() => hienNgay(props.ngayNhan))
  const [dangGhi, ghi] = useDangGhi()
  const o = useRef<HTMLInputElement>(null)
  const moLuc = useRef(0)
  useEffect(() => {
    moLuc.current = performance.now()
    o.current?.focus({ preventScroll: true })
    o.current?.setSelectionRange(0, 2)
  }, [])

  const homNay = homNayIso()
  const homQua = ngayHomTruoc(homNay)
  const iso = docNgay(chu)
  // Đang gõ dở thì chưa báo lỗi; gõ đủ bốn số của năm mà vẫn sai mới báo.
  const loi = iso
    ? loiNgayTra(iso, props.ngayNhan, homNay)
    : /\/.*\/\s*\d{4}\s*$/.test(chu)
      ? 'Ngày trả cần theo dạng dd/mm/yyyy.'
      : undefined
  const dungDuoc = iso !== undefined && loi === undefined
  const vuaDung =
    ngayVuaDung && ngayVuaDung !== homNay && ngayVuaDung !== homQua && !loiNgayTra(ngayVuaDung, props.ngayNhan, homNay)
      ? ngayVuaDung
      : undefined

  const NHANH: Array<[string, NgayIso]> = [
    ['Hôm nay', homNay],
    ['Hôm qua', homQua],
    ...(vuaDung ? [[`Vừa dùng: ${hienNgay(vuaDung).slice(0, 5)}`, vuaDung] as [string, NgayIso]] : []),
  ]

  function tra(pt: PhuongThuc) {
    // Vừa mở đã có sẵn ngày: bỏ qua cú bấm đúp lỡ tay để không thu tiền ngoài ý muốn.
    if (!iso || loi || performance.now() - moLuc.current < CHO_BAM_MS) return
    void ghi(async () => {
      if (await props.onTra(iso, pt)) ngayVuaDung = iso
    })
  }

  return (
    <div
      className="khung-tra"
      role="group"
      aria-label="Trả khách"
      onKeyDown={(e) => {
        if (e.key !== 'Escape') return
        e.preventDefault()
        props.onQuayLai()
      }}
    >
      <div className="khung-tra-ngay">
        <label>
          {iso === props.ngayNhan ? 'Ngày trả (đang là ngày nhận)' : 'Ngày trả (bắt buộc)'}
          <input
            ref={o}
            value={chu}
            placeholder="dd/mm/yyyy"
            inputMode="numeric"
            autoComplete="off"
            onChange={(e) => setChu(e.target.value)}
            // Enter không được gửi khung chốt tiền bao ngoài.
            onKeyDown={(e) => e.key === 'Enter' && e.preventDefault()}
          />
        </label>
        {NHANH.map(([ten, ngay]) => (
          <button key={ten} type="button" className="phu-nut" aria-pressed={iso === ngay} onClick={() => setChu(hienNgay(ngay))}>
            {ten}
          </button>
        ))}
      </div>
      {loi && (
        <p role="alert" className="loi">
          {loi}
        </p>
      )}
      <div className="khung-tra-cach">
        <button type="button" className="nut-thu" disabled={!dungDuoc || dangGhi} onClick={() => tra('tien-mat')}>
          <span aria-hidden="true">💵 </span>Tiền mặt · {hienTien(props.tien)}
        </button>
        <button type="button" className="nut-thu" disabled={!dungDuoc || dangGhi} onClick={() => tra('chuyen-khoan')}>
          <span aria-hidden="true">🏦 </span>Chuyển khoản · {hienTien(props.tien)}
        </button>
        <button type="button" className="phu-nut" disabled={dangGhi} onClick={props.onQuayLai}>
          {dangGhi ? 'Đang lưu…' : 'Quay lại'}
        </button>
      </div>
    </div>
  )
}
