import { useEffect, useMemo, useRef, useState } from 'react'
import {
  CAC_LOC_PHIEU,
  bamCotSap,
  sapMacDinh,
  xemDanhSachPhieu,
  type CotSap,
  type LocPhieu,
  type SapXep,
} from '../core/danh-sach-phieu.ts'
import { TieuDeCot } from './tieu-de-cot.tsx'
import { mucDungKhach } from '../core/muc-dung.ts'
import { phieuSangCsv } from '../core/xuat-phieu.ts'
import type { DichVuKhach } from '../core/khach-service.ts'
import type { DauVaoNhanDo } from '../core/phieu-service.ts'
import type { Phieu } from '../core/types.ts'
import { NutDong } from './co-ban.tsx'
import { escDong } from './dung-co-ban.ts'
import { homNayIso } from './dinh-dang.ts'
import { dieuKienTu, useBoLoc } from './dung-bo-loc.ts'
import { ThanhTim } from './thanh-tim.tsx'
import { taiCsv } from './tai-file.ts'
import { DongPhieu, type HanhDongPhieu } from './dong-phieu-ui.tsx'
import { FormNhanDo } from './form-nhan-do.tsx'
import { useTrang } from './dung-trang.ts'
import { PhanTrang } from './phan-trang.tsx'
import { KhungDinh } from './khung-dinh.tsx'
import './man-danh-sach.css'

/** Màn Phiếu: nhận đồ, và MỘT danh sách duy nhất vừa xem vừa thao tác (chốt tiền, trả khách, sửa sai, đóng phiếu). */
export function ManPhieu(props: {
  phieus: Phieu[]
  khach: DichVuKhach
  hanhDong: HanhDongPhieu
  onNhan: (taoDauVao: () => Promise<DauVaoNhanDo>) => Promise<boolean>
}) {
  const [moForm, setMoForm] = useState(false)
  const [loc, setLoc] = useState<LocPhieu>('Còn việc')
  const phanTrang = useTrang()
  /** Mỗi nhãn lọc nhớ cách xếp riêng; rời màn Phiếu thì về mặc định. */
  const [sapTheoLoc, setSapTheoLoc] = useState<Partial<Record<LocPhieu, SapXep>>>({})
  const sapDaChon = sapTheoLoc[loc]
  const sap = useMemo(() => sapDaChon ?? sapMacDinh(loc), [sapDaChon, loc])
  const soDong = phanTrang.trangMuon * phanTrang.moiTrang
  const boLoc = useBoLoc(phanTrang.veDau)
  const khungForm = useRef<HTMLDivElement>(null)

  // Mở form thì đặt con trỏ vào ô đầu. Máy tính: form đứng yên bên phải, danh sách giữ chỗ đang xem.
  // Điện thoại: form nằm đầu trang nên phải cuộn lên mới thấy.
  useEffect(() => {
    if (!moForm) return
    khungForm.current?.querySelector('input')?.focus({ preventScroll: true })
    if (window.matchMedia('(max-width: 760px)').matches) window.scrollTo(0, 0)
  }, [moForm])

  const { tuKhoa, tuNgay, denNgay, traTu, traDen } = dieuKienTu(boLoc)

  // Lọc, đếm và cắt trong một lượt; chỉ vẽ các dòng của trang đang xem nên gõ tìm kiếm không phải dựng cả nghìn dòng.
  const kq = useMemo(
    () => xemDanhSachPhieu(props.phieus, { tuKhoa, tuNgay, denNgay, traTu, traDen, loc, soDong, sap }),
    [props.phieus, tuKhoa, tuNgay, denNgay, traTu, traDen, loc, soDong, sap],
  )
  const t = phanTrang.tinh(kq.tong)
  const mucDung = useMemo(() => mucDungKhach(props.phieus), [props.phieus])

  /** Xuất đúng những phiếu đang lọc, gồm cả mọi trang. */
  function xuatExcel() {
    const het = xemDanhSachPhieu(props.phieus, { tuKhoa, tuNgay, denNgay, traTu, traDen, loc, soDong: Number.MAX_SAFE_INTEGER, sap })
    taiCsv(`phieu-${homNayIso()}.csv`, phieuSangCsv(het.hien))
  }

  function doiLoc(l: LocPhieu) {
    setLoc(l)
    phanTrang.veDau()
  }

  function doiSap(cot: CotSap) {
    setSapTheoLoc((cu) => ({ ...cu, [loc]: bamCotSap(sap, cot) }))
    phanTrang.veDau()
  }

  return (
    <div className="man-phieu">
      <div className="khung-form khung-dong" ref={khungForm} hidden={!moForm} onKeyDown={escDong(() => setMoForm(false))}>
        <NutDong nhan="Đóng nhận đồ" onDong={() => setMoForm(false)} />
        <FormNhanDo khach={props.khach} bangGia={props.hanhDong.bangGia} mucDung={mucDung} onNhan={props.onNhan} />
      </div>
      <button
        type="button"
        className="nut-noi"
        aria-label={moForm ? 'Đóng form nhận đồ' : 'Nhận đồ mới'}
        aria-expanded={moForm}
        onClick={() => setMoForm(!moForm)}
      >
        {moForm ? '×' : '+'}
      </button>
      <section className="mds mds-cot co-stt" aria-label="Danh sách phiếu">
        <KhungDinh moc={[loc, sap.cot, sap.moiTruoc, boLoc.tuKhoa, boLoc.tuNgay, boLoc.denNgay, boLoc.traTu, boLoc.traDen].join('|')}>
          <div className="mds-dau">
            <h2>Danh sách phiếu</h2>
            <button type="button" className="phu-nut nut-xuat" disabled={kq.tong === 0} onClick={xuatExcel}>
              Xuất Excel ({kq.tong})
            </button>
            <button type="button" className="nut-tao" aria-expanded={moForm} onClick={() => setMoForm(!moForm)}>
              {moForm ? 'Đóng form' : '+ Nhận đồ'}
            </button>
          </div>
          <ThanhTim boLoc={boLoc} anNgay />
          <nav className="loc" aria-label="Lọc phiếu">
            {CAC_LOC_PHIEU.map((l) => (
              <button key={l} type="button" aria-pressed={loc === l} onClick={() => doiLoc(l)}>
                {l} ({kq.dem[l]})
              </button>
            ))}
          </nav>
          {props.phieus.length > 0 && <TieuDeCot sap={sap} onBam={doiSap} boLoc={boLoc} tong={kq.tongTien} />}
        </KhungDinh>
        {kq.tong === 0 ? (
          <p>{props.phieus.length === 0 ? 'Chưa có phiếu nào.' : 'Không có phiếu nào khớp.'}</p>
        ) : (
          <ul className="ds">
            {kq.hien.slice(t.tu, t.den).map((p, i) => (
              <DongPhieu key={p.id} phieu={p} hanhDong={props.hanhDong} stt={t.tu + i + 1} />
            ))}
          </ul>
        )}
        <PhanTrang t={t} tong={kq.tong} donVi="phiếu" />
      </section>
    </div>
  )
}
