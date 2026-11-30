import { CAC_CO_TRANG, type TrangHienTai } from './dung-trang.ts'
import './phan-trang.css'

/** Thanh cuối danh sách như KiotViet: chọn số dòng mỗi trang, đang xem dòng nào, và chuyển từng trang. */
export function PhanTrang(props: { t: TrangHienTai; tong: number; donVi: string }) {
  const { t, tong, donVi } = props
  if (tong === 0) return null

  /** Đổi trang thì đưa mắt về đầu danh sách. */
  function chuyen(moi: number, tu: HTMLElement) {
    t.veTrang(moi)
    const dau = tu.closest('section')
    if (dau && dau.getBoundingClientRect().top < 0) dau.scrollIntoView({ block: 'start' })
  }

  const nut = (nhan: string, chu: string, dich: number, tat: boolean) => (
    <button type="button" aria-label={nhan} title={nhan} disabled={tat} onClick={(e) => chuyen(dich, e.currentTarget)}>
      {chu}
    </button>
  )

  return (
    <nav className="phan-trang" aria-label={`Chia trang ${donVi}`}>
      <div className="pt-dong">
        <span>Hiển thị</span>
        <select aria-label={`Số ${donVi} mỗi trang`} value={t.moiTrang} onChange={(e) => t.doiCo(Number(e.target.value))}>
          {CAC_CO_TRANG.map((n) => (
            <option key={n} value={n}>
              {n}
            </option>
          ))}
        </select>
        <span>
          dòng · {t.tu + 1}–{t.den} / {tong} {donVi}
        </span>
      </div>
      <div className="pt-nut">
        {nut('Trang đầu', '«', 1, t.trang <= 1)}
        {nut('Trang trước', '‹', t.trang - 1, t.trang <= 1)}
        <span>
          Trang {t.trang}/{t.tongTrang}
        </span>
        {nut('Trang sau', '›', t.trang + 1, t.trang >= t.tongTrang)}
        {nut('Trang cuối', '»', t.tongTrang, t.trang >= t.tongTrang)}
      </div>
    </nav>
  )
}
