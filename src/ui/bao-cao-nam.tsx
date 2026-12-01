import { useEffect, useMemo, useState } from 'react'
import { SO_NGAY_ROI_DI, khachTheoThang, thuTungThang, type KhachThang } from '../core/bao-cao-nam.ts'
import { layThoiTiet, thoiTietDaLuu, type ThoiTietTheoThang } from '../core/thoi-tiet.ts'
import type { Phieu } from '../core/types.ts'
import { hienTien } from './dinh-dang.ts'

const RONG = 960
const LE = 76
const BUOC = (RONG - LE) / 12
const COT = 40
const giua = (i: number) => LE + BUOC * i + BUOC / 2
const CAC_THANG = Array.from({ length: 12 }, (_, i) => i)

const so1 = (n: number) => n.toLocaleString('vi-VN', { minimumFractionDigits: 1, maximumFractionDigits: 1 })
/** Nhãn ngắn trên cột; số đầy đủ nằm trong chú thích khi rê chuột. */
const tienGon = (n: number) => (n >= 1_000_000 ? `${so1(n / 1_000_000)} tr` : `${Math.round(n / 1000)} k`)

function useThoiTiet(nam: number, homNay: string) {
  const [lanThu, setLanThu] = useState(0)
  const lan = `${nam}|${homNay}|${lanThu}`
  const [kq, setKq] = useState<{ lan: string; thang: ThoiTietTheoThang; loi: boolean }>()
  const daLuu = useMemo(() => thoiTietDaLuu(nam, localStorage), [nam])
  useEffect(() => {
    let conDung = true
    void layThoiTiet(nam, homNay, localStorage).then((r) => {
      if (conDung) setKq({ lan, ...r })
    })
    return () => {
      conDung = false
    }
  }, [nam, homNay, lan])
  // Kết quả của lần tải khác (năm khác, lần thử trước) không được hiện.
  const xong = kq?.lan === lan ? kq : undefined
  return {
    thang: xong?.thang ?? daLuu,
    loi: xong?.loi ?? false,
    dangTai: !xong,
    thuLai: () => setLanThu((n) => n + 1),
  }
}

/** Một dải đường nối các tháng; tháng không có số liệu thì để trống và ngắt đường. */
function DuongThoiTiet(props: {
  y: number
  ten: string
  lop: string
  donVi: string
  so: Array<{ gia: number; tron: boolean } | undefined>
}) {
  const co = props.so.flatMap((s) => (s ? [s.gia] : []))
  const thap = Math.min(...co)
  const cao = Math.max(...co)
  const yCua = (g: number) => props.y + 30 - (cao === thap ? 12 : ((g - thap) / (cao - thap)) * 24)
  return (
    <g className={props.lop}>
      <text x={0} y={props.y + 20} className="bc-ve-ten">
        {props.ten}
      </text>
      {props.so.map((s, i) => {
        const sau = props.so[i + 1]
        return (
          <g key={i}>
            {s && sau && <line x1={giua(i)} y1={yCua(s.gia)} x2={giua(i + 1)} y2={yCua(sau.gia)} strokeWidth={2} />}
            {s && <circle cx={giua(i)} cy={yCua(s.gia)} r={3.5} />}
            <text x={giua(i)} y={props.y + 50} textAnchor="middle" className="bc-ve-so">
              {s ? `${so1(s.gia)}${props.donVi}${s.tron ? '' : ' *'}` : '–'}
            </text>
          </g>
        )
      })}
    </g>
  )
}

function BieuDoDoanhThu(props: { phieus: Phieu[]; nam: number; homNay: string }) {
  const thu = useMemo(() => thuTungThang(props.phieus, props.nam), [props.phieus, props.nam])
  const tt = useThoiTiet(props.nam, props.homNay)
  const caoNhat = Math.max(1, ...thu.map((t) => t.tongTien))
  const so = (khoa: 'nhiet' | 'am') =>
    thu.map((t) => {
      const w = tt.thang[t.thang]
      return w ? { gia: w[khoa], tron: w.tron } : undefined
    })
  const chuaTron = thu.some((t) => tt.thang[t.thang]?.tron === false)
  return (
    <>
      <h3>Doanh thu và thời tiết từng tháng</h3>
      <div className="bc-cuon">
        <svg className="bc-ve" viewBox={`0 0 ${RONG} 340`} role="img" aria-label={`Doanh thu và thời tiết năm ${props.nam}`}>
          <line x1={LE} x2={RONG} y1={190} y2={190} className="bc-ve-truc" />
          {thu.map((t, i) => {
            const cao = (t.tongTien / caoNhat) * 160
            return (
              <g key={t.thang}>
                <title>{`Tháng ${i + 1}/${props.nam}: ${hienTien(t.tongTien)}, ${t.soPhieu} phiếu`}</title>
                <rect x={giua(i) - COT / 2} y={190 - cao} width={COT} height={cao} className="bc-ve-thu" />
                {t.tongTien > 0 && (
                  <text x={giua(i)} y={183 - cao} textAnchor="middle" className="bc-ve-so">
                    {tienGon(t.tongTien)}
                  </text>
                )}
                <text x={giua(i)} y={208} textAnchor="middle" className="bc-ve-ten">
                  T{i + 1}
                </text>
              </g>
            )
          })}
          <DuongThoiTiet y={220} ten="Nhiệt độ" lop="bc-ve-nhiet" donVi="°" so={so('nhiet')} />
          <DuongThoiTiet y={284} ten="Độ ẩm" lop="bc-ve-am" donVi="%" so={so('am')} />
        </svg>
      </div>
      <p className="bc-ghi-chu" role="status">
        Thời tiết: NASA POWER{chuaTron ? ' · * chưa trọn tháng' : ''}
        {tt.dangTai ? ' · Đang tải…' : ''}
        {tt.loi ? ' · Chưa tải được số mới ' : ''}
        {tt.loi && (
          <button type="button" onClick={tt.thuLai}>
            Thử lại
          </button>
        )}
      </p>
    </>
  )
}

const phanTram = (k: KhachThang) =>
  k.thangTruoc === 0 ? '–' : `${Math.round((k.giuLai / k.thangTruoc) * 100)}% (${k.giuLai}/${k.thangTruoc} khách)`

function BieuDoKhach(props: { phieus: Phieu[]; nam: number; homNay: string }) {
  const ds = useMemo(() => khachTheoThang(props.phieus, props.nam, props.homNay), [props.phieus, props.nam, props.homNay])
  const [chon, setChon] = useState<number>()
  const cuoi = ds.reduce((c, k, i) => (k.chuaToi ? c : i), 0)
  const dang = chon ?? cuoi
  const k = ds[dang]!
  const den = Math.max(1, ...ds.map((t) => t.moi + t.quayLai))
  const roi = Math.max(0, ...ds.map((t) => t.roiDi))
  const tiLe = 180 / (den + roi)
  const truc = 24 + den * tiLe
  const cot = (i: number, y: number, cao: number, lop: string, so: number) =>
    so > 0 && (
      <>
        <rect x={giua(i) - COT / 2} y={y} width={COT} height={cao} className={lop} />
        {cao >= 15 && (
          <text x={giua(i)} y={y + cao / 2 + 4} textAnchor="middle" className="bc-ve-trong">
            {so}
          </text>
        )}
      </>
    )
  return (
    <>
      <h3>Khách hàng từng tháng</h3>
      <ul className="bc-chu-giai">
        <li>
          <span className="bc-o bc-o-cu" />
          Khách cũ quay lại
        </li>
        <li>
          <span className="bc-o bc-o-moi" />
          Khách mới
        </li>
        <li>
          <span className="bc-o bc-o-roi" />
          Khách rời đi ({SO_NGAY_ROI_DI} ngày không quay lại)
        </li>
      </ul>
      <div className="bc-cuon">
        <svg className="bc-ve" viewBox={`0 0 ${RONG} 250`} role="group" aria-label={`Khách hàng năm ${props.nam}`}>
          <line x1={LE} x2={RONG} y1={truc} y2={truc} className="bc-ve-truc" />
          <text x={0} y={truc - 8} className="bc-ve-ten">
            Có đến
          </text>
          <text x={0} y={truc + 16} className="bc-ve-ten">
            Rời đi
          </text>
          {CAC_THANG.map((i) => {
            const t = ds[i]!
            const caoCu = t.quayLai * tiLe
            const caoMoi = t.moi * tiLe
            return (
              <g
                key={t.thang}
                className="bc-ve-thang"
                role="button"
                tabIndex={t.chuaToi ? -1 : 0}
                aria-pressed={!t.chuaToi && i === dang}
                aria-disabled={t.chuaToi}
                aria-label={`Tháng ${i + 1}`}
                onClick={() => !t.chuaToi && setChon(i)}
                onKeyDown={(e) => {
                  if (t.chuaToi || (e.key !== 'Enter' && e.key !== ' ')) return
                  e.preventDefault()
                  setChon(i)
                }}
              >
                <rect x={LE + BUOC * i + 3} y={4} width={BUOC - 6} height={242} rx={4} className="bc-ve-nen" />
                {cot(i, truc - caoCu, caoCu, 'bc-ve-cu', t.quayLai)}
                {cot(i, truc - caoCu - caoMoi, caoMoi, 'bc-ve-moi', t.moi)}
                {cot(i, truc + 1, t.roiDi * tiLe, 'bc-ve-roi', t.roiDi)}
                <text x={giua(i)} y={238} textAnchor="middle" className="bc-ve-ten">
                  T{i + 1}
                </text>
              </g>
            )
          })}
        </svg>
      </div>
      {!k.chuaToi && (
        <table className="bc-bang" aria-label="Khách của tháng đang chọn" aria-live="polite">
          <thead>
            <tr>
              <th>Tháng đang chọn</th>
              <th>Khách mới</th>
              <th>Cũ quay lại</th>
              <th>Rời đi</th>
              <th>Giữ từ tháng trước</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>
                {dang + 1}/{props.nam}
              </td>
              <td>{k.moi}</td>
              <td>{k.quayLai}</td>
              <td>{k.roiDi}</td>
              <td>{phanTram(k)}</td>
            </tr>
          </tbody>
        </table>
      )}
    </>
  )
}

export function BaoCaoTheoNam(props: { phieus: Phieu[]; nam: number; homNay: string }) {
  return (
    <>
      <BieuDoDoanhThu {...props} />
      {/* key: đổi năm thì bỏ tháng đang chọn */}
      <BieuDoKhach key={props.nam} {...props} />
    </>
  )
}
