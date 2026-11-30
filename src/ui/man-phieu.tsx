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
import { docNgay, homNayIso } from './dinh-dang.ts'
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
  const [tuKhoa, setTuKhoa] = useState('')
  const [tuNgay, setTuNgay] = useState('')
  const [denNgay, setDenNgay] = useState('')
  const khungForm = useRef<HTMLDivElement>(null)

  // Mở form thì đặt con trỏ vào ô đầu và cuộn lên để thấy form.
  useEffect(() => {
    if (!moForm) return
    khungForm.current?.querySelector('input')?.focus()
    window.scrollTo(0, 0)
  }, [moForm])

  const dangLoc = tuKhoa !== '' || tuNgay !== '' || denNgay !== ''

  function xoaLoc() {
    setTuKhoa('')
    setTuNgay('')
    setDenNgay('')
    phanTrang.veDau()
  }

  const tu = tuNgay.trim() ? docNgay(tuNgay) : undefined
  const den = denNgay.trim() ? docNgay(denNgay) : undefined
  const loiNgay = (tuNgay.trim() && !tu) || (denNgay.trim() && !den)

  // Lọc, đếm và cắt trong một lượt; chỉ vẽ các dòng của trang đang xem nên gõ tìm kiếm không phải dựng cả nghìn dòng.
  const kq = useMemo(
    () => xemDanhSachPhieu(props.phieus, { tuKhoa, tuNgay: tu, denNgay: den, loc, soDong, sap }),
    [props.phieus, tuKhoa, tu, den, loc, soDong, sap],
  )
  const t = phanTrang.tinh(kq.tong)
  const mucDung = useMemo(() => mucDungKhach(props.phieus), [props.phieus])

  /** Xuất đúng những phiếu đang lọc, gồm cả mọi trang. */
  function xuatExcel() {
    const het = xemDanhSachPhieu(props.phieus, { tuKhoa, tuNgay: tu, denNgay: den, loc, soDong: Number.MAX_SAFE_INTEGER, sap })
    taiCsv(`phieu-${homNayIso()}.csv`, phieuSangCsv(het.hien))
  }

  /** Đổi điều kiện tìm thì quay về trang đầu. */
  function doiTim(dat: (v: string) => void, v: string) {
    dat(v)
    phanTrang.veDau()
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
        onClick={() => {
          setMoForm(!moForm)
          window.scrollTo(0, 0)
        }}
      >
        {moForm ? '×' : '+'}
      </button>
      <section className="mds mds-cot" aria-label="Danh sách phiếu">
        <KhungDinh moc={[loc, sap.cot, sap.moiTruoc, tuKhoa, tuNgay, denNgay].join('|')}>
          <div className="mds-dau">
            <h2>Danh sách phiếu</h2>
            <button type="button" className="phu-nut nut-xuat" disabled={kq.tong === 0} onClick={xuatExcel}>
              Xuất Excel ({kq.tong})
            </button>
            <button type="button" className="nut-tao" aria-expanded={moForm} onClick={() => setMoForm(!moForm)}>
              {moForm ? 'Đóng form' : '+ Nhận đồ'}
            </button>
          </div>
          <div className="mds-tim">
            <label>
              Tìm tên, số điện thoại, vị trí, dịch vụ
              <input type="search" value={tuKhoa} onChange={(e) => doiTim(setTuKhoa, e.target.value)} />
            </label>
            <label>
              Nhận từ ngày (dd/mm/yyyy)
              <input value={tuNgay} onChange={(e) => doiTim(setTuNgay, e.target.value)} inputMode="numeric" />
            </label>
            <label>
              Đến ngày (dd/mm/yyyy)
              <input value={denNgay} onChange={(e) => doiTim(setDenNgay, e.target.value)} inputMode="numeric" />
            </label>
          </div>
          {dangLoc && (
            <button type="button" className="phu-nut xoa-loc" onClick={xoaLoc}>
              ✕ Xóa lọc
            </button>
          )}
          {loiNgay && (
            <p role="alert" className="loi">
              Ngày cần theo dạng dd/mm/yyyy; ô sai bị bỏ qua.
            </p>
          )}
          <nav className="loc" aria-label="Lọc phiếu">
            {CAC_LOC_PHIEU.map((l) => (
              <button key={l} type="button" aria-pressed={loc === l} onClick={() => doiLoc(l)}>
                {l} ({kq.dem[l]})
              </button>
            ))}
          </nav>
          {kq.tong > 0 && <TieuDeCot sap={sap} onBam={doiSap} />}
        </KhungDinh>
        {kq.tong === 0 ? (
          <p>{props.phieus.length === 0 ? 'Chưa có phiếu nào.' : 'Không có phiếu nào khớp.'}</p>
        ) : (
          <ul className="ds">
            {kq.hien.slice(t.tu, t.den).map((p) => (
              <DongPhieu key={p.id} phieu={p} hanhDong={props.hanhDong} theoCot />
            ))}
          </ul>
        )}
        <PhanTrang t={t} tong={kq.tong} donVi="phiếu" />
      </section>
    </div>
  )
}
