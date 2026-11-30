import { useEffect, useState } from 'react'
import { xepKhachGoiY } from '../core/goi-y-nhan-do.ts'
import { vietHoaDau, type Khach } from '../core/khach.ts'
import type { DichVuKhach } from '../core/khach-service.ts'
import type { MucDungKhach } from '../core/muc-dung.ts'
import { NutDong } from './co-ban.tsx'
import { escDong, useDangGhi } from './dung-co-ban.ts'

const TOI_DA = 8

/** Gộp tay hai khách bất kỳ: chọn người còn lại, chọn giữ tên nào, xem trước rồi mới xác nhận. */
export function GopKhachTay(props: {
  khach: DichVuKhach
  goc: Khach
  mucDung: Map<string, MucDungKhach>
  onGop: (giuLai: Khach, bo: Khach) => Promise<boolean>
  onDong: () => void
}) {
  const { khach, goc, mucDung } = props
  const [tim, setTim] = useState(vietHoaDau(goc.tenGoc))
  const [ds, setDs] = useState<Khach[]>([])
  const [kia, setKia] = useState<Khach>()
  const [giuId, setGiuId] = useState('')
  const [dangGhi, ghi] = useDangGhi()

  useEffect(() => {
    let huy = false
    void khach.tim(tim).then((a) => {
      if (!huy) setDs(a)
    })
    return () => {
      huy = true
    }
  }, [khach, tim])

  const soPhieu = (k: Khach) => mucDung.get(k.id)?.soLan ?? 0
  const moTa = (k: Khach) => `${k.tenHienThi} · ${k.soDienThoai ?? 'chưa có số'} · ${soPhieu(k)} phiếu`
  const khac = xepKhachGoiY(
    ds.filter((k) => k.id !== goc.id),
    tim,
    mucDung,
  )

  function chonKia(k: Khach) {
    setKia(k)
    // Mặc định giữ người có số dùng được, rồi người nhiều phiếu hơn.
    const diem = (x: Khach) => (x.dungDuocSo ? 1_000_000 : 0) + soPhieu(x)
    setGiuId(diem(k) > diem(goc) ? k.id : goc.id)
  }

  const giu = kia && (giuId === kia.id ? kia : goc)
  const bo = kia && (giuId === kia.id ? goc : kia)

  return (
    <div className="kh-gop khung-dong" onKeyDown={escDong(props.onDong)}>
      <NutDong nhan="Đóng gộp khách" onDong={props.onDong} />
      {!kia ? (
        <>
          <label className="o-tim">
            Gộp {goc.tenHienThi} với ai?
            <input type="search" value={tim} autoFocus autoComplete="off" onChange={(e) => setTim(e.target.value)} />
          </label>
          <ul className="kh-gop-ds">
            {khac.slice(0, TOI_DA).map((k) => (
              <li key={k.id}>
                <button type="button" className="phu-nut" onClick={() => chonKia(k)}>
                  {moTa(k)}
                </button>
              </li>
            ))}
            {khac.length === 0 && <li className="phu">Không có khách nào khớp.</li>}
            {khac.length > TOI_DA && <li className="phu">Còn {khac.length - TOI_DA} khách nữa, gõ thêm để lọc.</li>}
          </ul>
        </>
      ) : (
        <>
          <fieldset>
            <legend>Giữ khách nào?</legend>
            {[goc, kia].map((k) => (
              <label key={k.id} className="dong-chon">
                <input type="radio" name={`giu-${goc.id}`} checked={giuId === k.id} onChange={() => setGiuId(k.id)} />
                {moTa(k)}
              </label>
            ))}
          </fieldset>
          <p>
            Chuyển {soPhieu(bo!)} phiếu của <strong>{bo!.tenHienThi}</strong> sang <strong>{giu!.tenHienThi}</strong>.
            Hoàn tác được ở Nhật ký gộp.
          </p>
          {bo!.soDienThoai && bo!.soDienThoai !== giu!.soDienThoai && (
            <p className="loi">Số {bo!.soDienThoai} sẽ không còn hiện sau khi gộp.</p>
          )}
          <div className="hang">
            <button
              type="button"
              disabled={dangGhi}
              onClick={() =>
                void ghi(async () => {
                  if (await props.onGop(giu!, bo!)) props.onDong()
                })
              }
            >
              {dangGhi ? 'Đang gộp…' : 'Xác nhận gộp'}
            </button>
            <button type="button" className="phu-nut" onClick={() => setKia(undefined)}>
              Chọn người khác
            </button>
          </div>
        </>
      )}
    </div>
  )
}
