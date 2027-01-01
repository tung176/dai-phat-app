import { useMemo, useState } from 'react'
import { SO_TOP, dichVuTheoNam, thongKeDichVu, type DichVuKy } from '../core/bao-cao-dich-vu.ts'
import type { DichVu } from '../core/bang-gia.ts'
import { khoangCuaThang } from '../core/bao-cao.ts'
import type { Phieu } from '../core/types.ts'
import { hienTien } from './dinh-dang.ts'
import './bao-cao-dich-vu.css'

const so = (n: number) => n.toLocaleString('vi-VN', { maximumFractionDigits: 1 })
const tienGon = (n: number) => (n >= 1_000_000 ? `${so(n / 1_000_000)} tr` : `${Math.round(n / 1000)} k`)
const donVi = (d: DichVuKy) => (d.kieu === 'kg' ? 'kg' : 'cái')

const thangTruoc = (thang: string): string =>
  new Date(Date.UTC(Number(thang.slice(0, 4)), Number(thang.slice(5, 7)) - 2, 1)).toISOString().slice(0, 7)

function SoVoi({ nay, truoc }: { nay: number; truoc: number | undefined }) {
  if (!truoc) return <span>tháng trước chưa có</span>
  const pt = Math.round(((nay - truoc) / truoc) * 100)
  return (
    <span>
      so tháng trước <span className={pt < 0 ? 'dv-giam' : 'dv-tang'}>{pt < 0 ? `▼ ${-pt}%` : `▲ ${pt}%`}</span>
    </span>
  )
}

export function TopDichVuThang(props: { phieus: Phieu[]; bangGia: DichVu[]; thang: string; chuaHet: boolean }) {
  const kq = useMemo(
    () => thongKeDichVu(props.phieus, khoangCuaThang(props.thang), props.bangGia),
    [props.phieus, props.thang, props.bangGia],
  )
  const truoc = useMemo(
    () => thongKeDichVu(props.phieus, khoangCuaThang(thangTruoc(props.thang)), props.bangGia),
    [props.phieus, props.thang, props.bangGia],
  )
  const top = kq.dichVu.slice(0, SO_TOP)
  const con = kq.dichVu.slice(SO_TOP)
  const tong = kq.dichVu.reduce((s, d) => s + d.doanhThu, 0)
  const cao = Math.max(1, ...top.map((d) => d.doanhThu))
  return (
    <>
      <h3>Top 5 dịch vụ{props.chuaHet ? ' · tháng chưa hết' : ''}</h3>
      {top.length === 0 ? (
        <p>Chưa có phiếu nào có dòng dịch vụ trong kỳ này.</p>
      ) : (
        <ol className="dv-top">
          {top.map((d, i) => (
            <li key={d.ma}>
              <div className="dv-dau">
                <strong>
                  {i + 1}. {d.ten}
                </strong>
                <span>
                  <strong>{hienTien(d.doanhThu)}</strong> ·{' '}
                  <strong className="dv-so">
                    {so(d.soLuong)} {donVi(d)}
                  </strong>
                </span>
              </div>
              <div className={`dv-thanh dv-nen${i}`} style={{ width: `${(d.doanhThu / cao) * 100}%` }} />
              <div className="dv-phu">
                {d.soPhieu} phiếu · {Math.round((d.doanhThu / tong) * 100)}% ·{' '}
                <SoVoi nay={d.doanhThu} truoc={truoc.dichVu.find((x) => x.ma === d.ma)?.doanhThu} />
                {d.thieuSoLuong > 0 && ` · ${d.thieuSoLuong} dòng chưa ghi cân`}
              </div>
            </li>
          ))}
        </ol>
      )}
      <p className="bc-ghi-chu">
        {con.length > 0 && `${con.length} dịch vụ khác: ${hienTien(con.reduce((s, d) => s + d.doanhThu, 0))}. `}
        Chưa phân dịch vụ: {kq.chuaPhan.soPhieu} phiếu · {hienTien(kq.chuaPhan.tongTien)}.
      </p>
    </>
  )
}

const RONG = 960
const CAO = 420
const COT = 48
const DAY = 24
const DINH = 22
const BUOC = RONG / 12

export function DichVuTheoNam(props: { phieus: Phieu[]; bangGia: DichVu[]; nam: number; homNay: string }) {
  const kq = useMemo(
    () => dichVuTheoNam(props.phieus, props.nam, props.homNay, props.bangGia),
    [props.phieus, props.nam, props.homNay, props.bangGia],
  )
  const [chon, setChon] = useState<number>()
  const ten = [...kq.top.map((d) => d.ten), 'Khác']
  // Đổi năm có thể làm mất mục đang chọn.
  const dang = chon !== undefined && chon < ten.length ? chon : undefined
  const cot = kq.thang.map((t) => t.doanhThu.map((v, i) => (dang === undefined || dang === i ? v : 0)))
  const cao = Math.max(1, ...cot.map((c) => c.reduce((a, b) => a + b, 0)))
  /** Cùng đơn vị thì cùng thang đo. */
  const dinh = (kieu: DichVuKy['kieu']) =>
    Math.max(1, ...kq.top.flatMap((d, i) => (d.kieu === kieu ? kq.thang.map((t) => t.soLuong[i]!) : [])))

  if (kq.top.length === 0) return <p>Chưa có phiếu nào có dòng dịch vụ trong năm này.</p>
  return (
    <>
      <h3>Doanh thu theo dịch vụ</h3>
      <div className="dv-chon" role="group" aria-label="Xem riêng dịch vụ">
        <button type="button" aria-pressed={dang === undefined} onClick={() => setChon(undefined)}>
          Tất cả
        </button>
        {ten.map((n, i) => (
          <button key={i} type="button" aria-pressed={dang === i} onClick={() => setChon(i)}>
            <span className={`bc-o dv-nen${i === kq.top.length ? SO_TOP : i}`} />
            {n}
          </button>
        ))}
      </div>
      <div className="bc-cuon">
        <svg className="bc-ve" viewBox={`0 0 ${RONG} ${CAO}`} role="img" aria-label={`Doanh thu theo dịch vụ năm ${props.nam}`}>
          {cot.map((c, m) => {
            const x = m * BUOC + (BUOC - COT) / 2
            let y = CAO - DAY
            const tong = c.reduce((a, b) => a + b, 0)
            return (
              <g key={m}>
                {c.map((v, i) => {
                  if (v <= 0) return null
                  const h = (v / cao) * (CAO - DAY - DINH)
                  y -= h
                  return (
                    <g key={i}>
                      <title>{`${ten[i]}: ${hienTien(v)}`}</title>
                      <rect x={x} y={y} width={COT} height={Math.max(h - 1, 1)} className={`dv-to${i === kq.top.length ? SO_TOP : i}`} />
                      {dang === undefined && h >= 18 && (
                        <text x={x + COT / 2} y={y + h / 2 + 4} textAnchor="middle" className="dv-trong">
                          {tienGon(v)}
                        </text>
                      )}
                    </g>
                  )
                })}
                {tong > 0 && (
                  <text x={x + COT / 2} y={y - 6} textAnchor="middle" className="bc-ve-so">
                    {tienGon(tong)}
                  </text>
                )}
                <text x={x + COT / 2} y={CAO - 6} textAnchor="middle" className="bc-ve-ten">
                  T{m + 1}
                </text>
              </g>
            )
          })}
        </svg>
      </div>

      <h3>Số lượng từng dịch vụ</h3>
      <div className="dv-nho">
        {kq.top.map((d, i) => {
          const diem = kq.thang.map((t, m) =>
            t.chuaToi ? undefined : { x: 14 + m * 26, y: 98 - (t.soLuong[i]! / dinh(d.kieu)) * 76, gia: t.soLuong[i]! },
          )
          return (
            <figure key={d.ma}>
              <figcaption>
                <strong>{d.ten}</strong> ({donVi(d)}){d.thieuSoLuong > 0 && ` · ${d.thieuSoLuong} dòng chưa ghi cân`}
              </figcaption>
              <svg viewBox="0 0 314 116" role="img" aria-label={`Số ${donVi(d)} ${d.ten} từng tháng`}>
                {diem.map((p, m) => {
                  const sau = diem[m + 1]
                  return (
                    <g key={m}>
                      {p && sau && <line x1={p.x} y1={p.y} x2={sau.x} y2={sau.y} strokeWidth={2} className={`dv-net${i}`} />}
                      {p && <circle cx={p.x} cy={p.y} r={3} className={`dv-to${i}`} />}
                      {p && (
                        <text x={p.x} y={p.y - 6} textAnchor="middle" className="dv-gia">
                          {so(p.gia)}
                        </text>
                      )}
                      <text x={14 + m * 26} y={113} textAnchor="middle" className="dv-truc">
                        {m + 1}
                      </text>
                    </g>
                  )
                })}
              </svg>
            </figure>
          )
        })}
      </div>
    </>
  )
}
