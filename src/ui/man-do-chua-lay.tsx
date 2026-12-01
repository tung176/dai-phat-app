import { useMemo, useState } from 'react'
import {
  CAC_LOC_CHUA_LAY,
  SAP_CHUA_LAY,
  bamCotSap,
  docNguong,
  xemDoChuaLay,
  type CotSap,
  type LocChuaLay,
  type NguongCanhBao,
  type SapXep,
} from '../core/danh-sach-phieu.ts'
import type { Phieu } from '../core/types.ts'
import { phieuSangCsv } from '../core/xuat-phieu.ts'
import { BaoCaoTonKho } from './bao-cao-ton.tsx'
import { DongPhieu, type HanhDongPhieu } from './dong-phieu-ui.tsx'
import { dieuKienTu, useBoLoc } from './dung-bo-loc.ts'
import { useTrang } from './dung-trang.ts'
import { KhungDinh } from './khung-dinh.tsx'
import { PhanTrang } from './phan-trang.tsx'
import { taiCsv } from './tai-file.ts'
import { ThanhTim } from './thanh-tim.tsx'
import { TieuDeCot } from './tieu-de-cot.tsx'
import './man-danh-sach.css'

const KHOA_NGUONG = 'giat-la.nguong-canh-bao'

function docNguongDaLuu(): NguongCanhBao {
  try {
    return docNguong(localStorage.getItem(KHOA_NGUONG))
  } catch {
    return docNguong(null)
  }
}

function luuNguong(n: NguongCanhBao): void {
  try {
    localStorage.setItem(KHOA_NGUONG, JSON.stringify(n))
  } catch {
    // không lưu được thì thôi, vẫn dùng trong phiên này
  }
}

/**
 * Đồ chưa lấy: phiếu còn đồ ở tiệm, cùng bố cục với màn Phiếu, thêm báo cáo tiền còn tồn.
 * `homNay` dạng ISO, truyền vào để dễ kiểm thử.
 */
export function ManDoChuaLay(props: { phieus: Phieu[]; homNay: string; hanhDong: HanhDongPhieu }) {
  const [nguong, setNguong] = useState<NguongCanhBao>(docNguongDaLuu)
  const [loc, setLoc] = useState<LocChuaLay>('Tất cả')
  const phanTrang = useTrang()
  const boLoc = useBoLoc(phanTrang.veDau)
  /** Mỗi nhãn lọc nhớ cách xếp riêng; rời màn thì về cũ nhất trước. */
  const [sapTheoLoc, setSapTheoLoc] = useState<Partial<Record<LocChuaLay, SapXep>>>({})
  const sap = sapTheoLoc[loc] ?? SAP_CHUA_LAY

  const { tuKhoa, tuNgay, denNgay } = dieuKienTu(boLoc)
  const soDong = phanTrang.trangMuon * phanTrang.moiTrang
  const kq = useMemo(
    () => xemDoChuaLay(props.phieus, { tuKhoa, tuNgay, denNgay, homNay: props.homNay, nguong, loc, sap, soDong }),
    [props.phieus, tuKhoa, tuNgay, denNgay, props.homNay, nguong, loc, sap, soDong],
  )
  const t = phanTrang.tinh(kq.tong)

  /** Xuất đúng những phiếu đang lọc, theo đúng thứ tự đang xem, gồm cả mọi trang. */
  function xuatExcel() {
    const het = xemDoChuaLay(props.phieus, {
      ...{ tuKhoa, tuNgay, denNgay, homNay: props.homNay, nguong, loc, sap },
      soDong: Number.MAX_SAFE_INTEGER,
    })
    const soNgay = new Map(het.hien.map((m) => [m.phieu.id, m.soNgay]))
    taiCsv(
      `do-chua-lay-${props.homNay}.csv`,
      phieuSangCsv(
        het.hien.map((m) => m.phieu),
        { ten: 'Số ngày tồn', gia: (p) => String(soNgay.get(p.id)) },
      ),
    )
  }

  function doiLoc(l: LocChuaLay) {
    setLoc(l)
    phanTrang.veDau()
  }

  function doiSap(cot: CotSap) {
    setSapTheoLoc((cu) => ({ ...cu, [loc]: bamCotSap(sap, cot) }))
    phanTrang.veDau()
  }

  function doiNguong(khoa: keyof NguongCanhBao, v: string) {
    const so = Number(v)
    if (v.trim() === '' || !Number.isInteger(so) || so < 0) return
    const moi = { ...nguong, [khoa]: so }
    setNguong(moi)
    luuNguong(moi)
    phanTrang.veDau()
  }

  const oNguong = (khoa: keyof NguongCanhBao, ten: string) => (
    <label>
      {ten}
      <input type="number" min={0} step={1} value={nguong[khoa]} onChange={(e) => doiNguong(khoa, e.target.value)} />
    </label>
  )

  return (
    <section className="mds mds-cot" aria-label="Đồ chưa lấy">
      <div className="mds-dau">
        <h2>Đồ chưa lấy</h2>
        <button type="button" className="phu-nut nut-xuat" disabled={kq.tong === 0} onClick={xuatExcel}>
          Xuất Excel ({kq.tong})
        </button>
      </div>
      <BaoCaoTonKho baoCao={kq.baoCao} />
      <div className="mds-nguong">
        <span>Cảnh báo quá:</span>
        {oNguong('chuaTinhTien', 'chưa tính tiền (ngày)')}
        {oNguong('chuaTraKhach', 'chưa trả khách (ngày)')}
      </div>
      <KhungDinh moc={[loc, sap.cot, sap.moiTruoc, boLoc.tuKhoa, boLoc.tuNgay, boLoc.denNgay].join('|')}>
        <ThanhTim boLoc={boLoc} />
        <nav className="loc" aria-label="Lọc đồ chưa lấy">
          {CAC_LOC_CHUA_LAY.map((l) => (
            <button key={l} type="button" aria-pressed={loc === l} onClick={() => doiLoc(l)}>
              {l} ({kq.dem[l]})
            </button>
          ))}
        </nav>
        {kq.tong > 0 && <TieuDeCot sap={sap} onBam={doiSap} chuaLay />}
      </KhungDinh>
      {kq.tong === 0 ? (
        <p>{props.phieus.length === 0 ? 'Chưa có phiếu nào.' : 'Không có phiếu nào khớp.'}</p>
      ) : (
        <ul className="ds">
          {kq.hien.slice(t.tu, t.den).map(({ phieu, soNgay, quaNguong }) => (
            <DongPhieu key={phieu.id} phieu={phieu} hanhDong={props.hanhDong} ton={{ soNgay, quaNguong }} />
          ))}
        </ul>
      )}
      <PhanTrang t={t} tong={kq.tong} donVi="phiếu" />
    </section>
  )
}
